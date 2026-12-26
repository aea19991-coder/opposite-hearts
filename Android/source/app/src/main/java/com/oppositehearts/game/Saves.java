package com.oppositehearts.game;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Сохранения. Каждый ключ игры лежит отдельным файлом в папке приложения: oh22_auto.json, oh22_s1.json и так далее.
 * Новый файл сначала записывается целиком и только потом встаёт на место старого, а старый остаётся рядом с окончанием .bak.
 * Поэтому севшая посреди записи батарея прохождение не испортит. Обновление приложения эти файлы не трогает.
 */
final class Saves {
    interface Trouble {
        void say(String message);
    }

    private static final Pattern KEY = Pattern.compile("oh22_\\w{1,40}");
    private final File dir;
    private final Trouble trouble;
    private final Map<String, String> now = new HashMap<>();
    private final Map<String, String> todo = new LinkedHashMap<>();
    private boolean writing, closed;

    Saves(File dir, Trouble trouble) {
        this.dir = dir;
        this.trouble = trouble;
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
        String[] files = dir.list();
        if (files != null) for (String f : files) {
            int i = f.indexOf(".json");
            String key = i < 0 ? "" : f.substring(0, i);
            if (!KEY.matcher(key).matches() || now.containsKey(key)) continue;
            String t = read(new File(dir, key + ".json"));
            if (t == null) t = read(new File(dir, key + ".json.bak"));
            if (t != null) now.put(key, t);
        }
        Thread t = new Thread(this::work, "Saves");
        t.setDaemon(true);
        t.start();
    }

    private static String read(File f) {
        if (!f.isFile()) return null;
        try (FileInputStream in = new FileInputStream(f)) {
            String t = new String(MainActivity.bytes(in), StandardCharsets.UTF_8);
            return whole(t) ? t : null;
        } catch (IOException e) {
            return null;
        }
    }

    /** Целый ли это JSON: закрыты все скобки и кавычки, нет пустот после внезапного выключения */
    static boolean whole(String t) {
        int deep = 0;
        boolean text = false;
        for (int i = 0; i < t.length(); i++) {
            char c = t.charAt(i);
            if (c == 0) return false;
            if (text) {
                if (c == '\\') i++;
                else if (c == '"') text = false;
            } else if (c == '"') text = true;
            else if (c == '{' || c == '[') deep++;
            else if (c == '}' || c == ']') deep--;
        }
        return !t.isEmpty() && deep == 0 && !text;
    }

    synchronized String json() {
        JSONObject o = new JSONObject();
        try {
            for (Map.Entry<String, String> e : now.entrySet()) o.put(e.getKey(), e.getValue());
        } catch (JSONException e) {
            return "{}";
        }
        return o.toString();
    }

    /** text == null убирает ключ. Запись идёт в стороне от игры; если ключ меняется часто, пишется последнее */
    synchronized void put(String key, String text) {
        if (!KEY.matcher(key).matches()) return;
        if (text == null) now.remove(key);
        else now.put(key, text);
        todo.remove(key);
        todo.put(key, text);
        notifyAll();
    }

    private void work() {
        for (int bad = 0; ; ) {
            Map<String, String> part;
            synchronized (this) {
                writing = false;
                notifyAll();
                while (todo.isEmpty()) {
                    if (closed) return;
                    try {
                        wait();
                    } catch (InterruptedException e) {
                        return;
                    }
                }
                part = new LinkedHashMap<>(todo);
                todo.clear();
                writing = true;
            }
            for (Map.Entry<String, String> e : part.entrySet())
                try {
                    write(new File(dir, e.getKey() + ".json"), e.getValue());
                    bad = 0;
                } catch (IOException x) {
                    synchronized (this) {
                        if (!todo.containsKey(e.getKey())) todo.put(e.getKey(), e.getValue());
                        if (closed) return;
                    }
                    if (++bad == 20) trouble.say(String.valueOf(x.getMessage()));
                    try {
                        Thread.sleep(Math.min(2000, 100 * bad));
                    } catch (InterruptedException y) {
                        return;
                    }
                }
        }
    }

    @SuppressWarnings("ResultOfMethodCallIgnored")
    private static void write(File f, String text) throws IOException {
        File tmp = new File(f.getPath() + ".tmp"), bak = new File(f.getPath() + ".bak");
        if (text == null) {
            f.delete();
            bak.delete();
            return;
        }
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(text.getBytes(StandardCharsets.UTF_8));
            out.getFD().sync();
        }
        if (f.exists()) f.renameTo(bak);
        if (!tmp.renameTo(f)) throw new IOException("rename " + f.getName());
    }

    /** Дождаться, пока всё записано: перед тем как игра уйдёт с экрана */
    synchronized void flush(long ms) {
        long end = System.currentTimeMillis() + ms;
        notifyAll();
        try {
            for (long left; (writing || !todo.isEmpty()) && (left = end - System.currentTimeMillis()) > 0; ) wait(left);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    synchronized void close() {
        closed = true;
        notifyAll();
    }
}
