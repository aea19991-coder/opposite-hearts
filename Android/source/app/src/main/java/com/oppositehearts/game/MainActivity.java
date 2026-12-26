package com.oppositehearts.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.graphics.Insets;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.util.Log;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;

/**
 * OPPOSITE HEARTS для Android. Приложение показывает общую для всех платформ страницу игры и даёт ей то, чего нет у обычной страницы:
 * сохранения в файлах, полный экран, системную кнопку «Назад», «Поделиться». Разговор страницы с приложением описан в Shared/source/apps.js.
 * Игра целиком лежит внутри APK. Разрешения на интернет у приложения нет, поэтому в сеть оно выйти не может.
 */
public final class MainActivity extends Activity {
    /** Внутренний адрес: Google отводит его как раз для таких случаев, настоящего сайта за ним нет */
    private static final String HOME = "https://appassets.androidplatform.net/";
    private static final int ASK_SAVE = 1, ASK_OPEN = 2, OLD_WEBVIEW = 88;

    private final Handler main = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private WebView web;
    private SplashView splash;
    private Saves saves;
    private boolean ready, playing, started, sound = true, resume, test, silent;
    private int[] safe = {0, 0, 0, 0};
    private long backAt, goneAt;
    private int goneTimes;
    private Toast hint;
    private String fileText;
    private ValueCallback<Uri[]> chooser;
    private Object focusRequest;
    private final AudioManager.OnAudioFocusChangeListener focusChange = change -> {
        if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
            silent = true;
            js("OHPAUSE(1)");
        } else if (change == AudioManager.AUDIOFOCUS_GAIN && started) {
            silent = false;
            js("OHPAUSE(0)");
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        test = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        /* Система убрала игру из памяти, пока она была свёрнута: возвращаемся на ту же реплику, а не в меню */
        resume = state != null && state.getBoolean("playing");
        saves = new Saves(new File(getFilesDir(), "saves"), message -> main.post(() -> alert(getString(R.string.no_space), message)));
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.night));
        root.setOnApplyWindowInsetsListener((v, in) -> insets(in));
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = w.getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(p);
        }
        setContentView(root);
        fullScreen();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        splash = new SplashView(this);
        open();
        root.addView(splash);
        main.postDelayed(this::showGame, 25000);
        checkEngine();
    }

    // ---------- Страница игры ----------

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    private void open() {
        try {
            web = new WebView(this);
        } catch (RuntimeException e) { // движок выключен или как раз обновляется
            alert(getString(R.string.no_webview), String.valueOf(e.getMessage()));
            return;
        }
        ready = false;
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100); // размер текста настраивает сама вёрстка, крупный системный шрифт её бы сломал
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setBackgroundColor(getColor(R.color.night));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        /* Долгое нажатие разбирает страница. Системное меню нужно только в поле для вставки текста */
        web.setOnLongClickListener(v -> web.getHitTestResult().getType() != WebView.HitTestResult.EDIT_TEXT_TYPE);
        if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);
        if (Build.VERSION.SDK_INT >= 29) web.setForceDarkAllowed(false);
        if (test) WebView.setWebContentsDebuggingEnabled(true);
        web.addJavascriptInterface(new Bridge(), "OHNative");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        root.addView(web, 0, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(HOME + "index.html");
    }

    private void js(String code) {
        if (web != null) web.evaluateJavascript("try{" + code + "}catch(e){}", null);
    }

    /** Файлы игры отдаются прямо из APK, как есть */
    private final class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String path = u.getPath();
            if (path == null || !HOME.startsWith(u.getScheme() + "://" + u.getHost() + "/")) return empty(403);
            path = path.equals("/") ? "index.html" : path.substring(1);
            try {
                InputStream in = getAssets().open(path, android.content.res.AssetManager.ACCESS_STREAMING);
                boolean text = path.endsWith(".html") || path.endsWith(".js");
                WebResourceResponse a = new WebResourceResponse(type(path), text ? "utf-8" : null, in);
                a.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-store"));
                return a;
            } catch (IOException e) {
                return empty(404);
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !r.getUrl().toString().startsWith(HOME);
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            sendSafe();
            if (test) runTest();
        }

        /** Телефону не хватило памяти, и система закрыла движок: открываем игру заново на той же реплике */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            long now = System.currentTimeMillis();
            goneTimes = now - goneAt < 60000 ? goneTimes + 1 : 1;
            goneAt = now;
            root.removeView(v);
            v.destroy();
            if (v != web) return true;
            web = null;
            if (splash == null) root.addView(splash = new SplashView(MainActivity.this));
            if (goneTimes > 3) {
                alert(getString(R.string.no_memory), "");
                return true;
            }
            resume = playing;
            if (started) open();
            return true;
        }
    }

    private static WebResourceResponse empty(int code) {
        WebResourceResponse a = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        a.setStatusCodeAndReasonPhrase(code, code == 404 ? "Not Found" : "Forbidden");
        return a;
    }

    private static String type(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        return p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".png") ? "image/png" : p.endsWith(".webp") ? "image/webp" : "image/jpeg";
    }

    private final class Chrome extends WebChromeClient {
        /** «Открыть файл» в разделе переноса сохранений */
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (chooser != null) chooser.onReceiveValue(null);
            chooser = callback;
            try {
                startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), ASK_OPEN);
            } catch (ActivityNotFoundException e) {
                chooser = null;
                return false;
            }
            return true;
        }

        @Override
        public boolean onConsoleMessage(ConsoleMessage m) {
            if (test) Log.i("OH", m.message());
            return !test;
        }
    }

    // ---------- Команды страницы ----------

    private final class Bridge {
        /** Все сохранения: страница забирает их до того, как начнёт рисовать меню */
        @JavascriptInterface
        public String load() {
            return saves.json();
        }

        @JavascriptInterface
        public String more() {
            return resume ? "{\"resume\":1}" : "{}";
        }

        @JavascriptInterface
        public void send(String m) {
            String[] p = m.split("\n", 3);
            if (p[0].equals("put")) {
                if (p.length == 3) saves.put(p[1], p[2]);
            } else if (p[0].equals("del")) {
                if (p.length > 1) saves.put(p[1], null);
            } else main.post(() -> command(p));
        }
    }

    private void command(String[] p) {
        boolean on = p.length > 1 && p[1].equals("1");
        switch (p[0]) {
            case "ready":
                ready = true;
                resume = false;
                sendSafe();
                if (!started) js("OHPAUSE(1)");
                showGame();
                break;
            case "play":
                playing = on;
                break;
            case "awake":
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                break;
            case "sound":
                sound = on;
                audioFocus(started && sound);
                break;
            case "file":
                if (p.length == 3) saveFile(p[1], p[2]);
                break;
            case "share":
                if (p.length == 3) share(p[1], p[2]);
                break;
            case "quit":
                saves.flush(1500);
                finishAndRemoveTask();
                break;
            default:
        }
    }

    private void showGame() {
        if (splash == null || web == null) return;
        SplashView s = splash;
        splash = null;
        s.animate().alpha(0).setDuration(260).withEndAction(() -> root.removeView(s)).start();
    }

    /** Игрок сам выбирает, куда положить файл с прохождением: память телефона, Google Диск, карта памяти */
    private void saveFile(String name, String text) {
        fileText = text;
        try {
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("text/plain").putExtra(Intent.EXTRA_TITLE, name), ASK_SAVE);
        } catch (ActivityNotFoundException e) {
            share(name, text);
        }
    }

    private void share(String name, String text) {
        try {
            File dir = new File(getCacheDir(), "share");
            if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException(dir.getPath());
            File f = new File(dir, name.replaceAll("[^\\w.-]", "_"));
            try (FileOutputStream out = new FileOutputStream(f)) {
                out.write(text.getBytes(StandardCharsets.UTF_8));
            }
            Uri u = Uri.parse("content://" + getPackageName() + ".share/" + f.getName());
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_SUBJECT, name).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(ClipData.newRawUri(name, u));
            startActivity(Intent.createChooser(i, getString(R.string.share_title)));
        } catch (IOException | ActivityNotFoundException e) {
            fileSaid(false, name);
        }
    }

    private void fileSaid(boolean ok, String name) {
        js("OHFILE(" + (ok ? 1 : 0) + "," + JSONObject.quote(name) + ")");
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == ASK_OPEN && chooser != null) {
            chooser.onReceiveValue(u == null ? null : new Uri[]{u});
            chooser = null;
        }
        if (code == ASK_SAVE && fileText != null) {
            String text = fileText;
            fileText = null;
            if (u == null) return;
            boolean ok = false;
            try (OutputStream out = getContentResolver().openOutputStream(u, "wt")) {
                if (out != null) {
                    out.write(text.getBytes(StandardCharsets.UTF_8));
                    ok = true;
                }
            } catch (IOException | RuntimeException e) {
                Log.w("OH", "file", e);
            }
            fileSaid(ok, ShareProvider.nameOf(this, u));
        }
    }

    // ---------- Кнопка «Назад» ----------

    /** Сначала закрывается то, что открыто поверх игры. Из главного меню выйти можно только двумя нажатиями подряд */
    private void back() {
        if (web == null || !ready) {
            leave();
            return;
        }
        web.evaluateJavascript("window.OHBACK?OHBACK():0", r -> {
            if (!"1".equals(r)) leave();
        });
    }

    private void leave() {
        long now = System.currentTimeMillis();
        if (now - backAt < 2500) {
            if (hint != null) hint.cancel();
            backAt = 0;
            moveTaskToBack(true);
            return;
        }
        backAt = now;
        hint = Toast.makeText(this, R.string.back_again, Toast.LENGTH_SHORT);
        hint.show();
    }

    @SuppressWarnings("deprecation")
    @SuppressLint("GestureBackNavigation")
    @Override
    public void onBackPressed() { // до Android 13
        back();
    }

    // ---------- Экран ----------

    @SuppressWarnings("deprecation")
    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    /** Вырез камеры: рисунок заходит под него, а текст и кнопки отступают */
    @SuppressWarnings("deprecation")
    private WindowInsets insets(WindowInsets in) {
        int keyboard = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets s = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            keyboard = in.getInsets(WindowInsets.Type.ime()).bottom;
            safe = new int[]{s.top, s.right, keyboard > 0 ? 0 : s.bottom, s.left};
        } else if (Build.VERSION.SDK_INT >= 28) {
            DisplayCutout c = in.getDisplayCutout();
            safe = c == null ? new int[]{0, 0, 0, 0} : new int[]{c.getSafeInsetTop(), c.getSafeInsetRight(), c.getSafeInsetBottom(), c.getSafeInsetLeft()};
        }
        root.setPadding(0, 0, 0, keyboard);
        if (splash != null) splash.setSafeTop(safe[0]);
        sendSafe();
        return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : in.consumeSystemWindowInsets();
    }

    private void sendSafe() {
        float d = getResources().getDisplayMetrics().density;
        js(String.format(Locale.ROOT, "OHSAFE(%.1f,%.1f,%.1f,%.1f)", safe[0] / d, safe[1] / d, safe[2] / d, safe[3] / d));
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (!has) return;
        fullScreen();
        if (silent && started) { // другое приложение забирало звук себе, а игрок вернулся к игре
            silent = false;
            audioFocus(sound);
            js("OHPAUSE(0)");
        }
    }

    // ---------- Сон и пробуждение ----------

    @Override
    protected void onStart() {
        super.onStart();
        started = true;
        if (web == null && splash != null && goneTimes > 0 && goneTimes < 4) open(); // движок закрыли, пока игра была свёрнута
        if (web != null) web.onResume();
        js("OHPAUSE(0)");
        audioFocus(sound);
    }

    @Override
    protected void onPause() {
        super.onPause();
        saves.flush(1000);
    }

    @Override
    protected void onStop() {
        started = false;
        js("OHPAUSE(1)");
        if (web != null) web.onPause();
        audioFocus(false);
        saves.flush(1500);
        super.onStop();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        state.putBoolean("playing", playing);
    }

    @Override
    protected void onDestroy() {
        main.removeCallbacksAndMessages(null);
        saves.close();
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** Чужая музыка замолкает, только если в игре включён звук */
    @SuppressWarnings("deprecation")
    private void audioFocus(boolean on) {
        AudioManager a = getSystemService(AudioManager.class);
        if (a == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            if (focusRequest == null) focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()).setOnAudioFocusChangeListener(focusChange, main).build();
            if (on) a.requestAudioFocus((AudioFocusRequest) focusRequest);
            else a.abandonAudioFocusRequest((AudioFocusRequest) focusRequest);
        } else if (on) a.requestAudioFocus(focusChange, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        else a.abandonAudioFocus(focusChange);
    }

    // ---------- Сообщения ----------

    /** Очень старый движок страниц: честно предупреждаем, что его надо обновить */
    private void checkEngine() {
        if (Build.VERSION.SDK_INT < 26) return;
        PackageInfo p = WebView.getCurrentWebViewPackage();
        int version;
        try {
            version = p == null || p.versionName == null ? 999 : Integer.parseInt(p.versionName.split("\\.")[0]);
        } catch (NumberFormatException e) {
            return;
        }
        if (version >= OLD_WEBVIEW) return;
        new AlertDialog.Builder(this).setTitle(R.string.app_name).setMessage(getString(R.string.old_webview, p.applicationInfo == null ? "Android System WebView" : getPackageManager().getApplicationLabel(p.applicationInfo), version)).setNegativeButton(R.string.go_on, null).setPositiveButton(R.string.update, (d, i) -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + p.packageName)));
            } catch (ActivityNotFoundException e) {
                Log.w("OH", "no store");
            }
        }).show();
    }

    private void alert(String text, String more) {
        if (isFinishing()) return;
        new AlertDialog.Builder(this).setTitle(R.string.app_name).setMessage(more.isEmpty() ? text : text + "\n\n" + more).setPositiveButton(android.R.string.ok, null).show();
    }

    // ---------- Проверки: только в отладочной сборке ----------

    /** adb shell am start -n ... --es run <код в base64>: выполнить проверку в самой игре, ответы идут в logcat с меткой OH */
    private void runTest() {
        String run = getIntent().getStringExtra("run");
        if (run == null || web == null) return;
        StringBuilder b = new StringBuilder();
        for (String f : new String[]{"testkit.js", "tests.js", "tests_apps.js", "phone.js"})
            try (InputStream in = getAssets().open(f)) {
                b.append(new String(bytes(in), StandardCharsets.UTF_8)).append('\n');
            } catch (IOException e) {
                Log.i("OH", "no " + f);
            }
        web.evaluateJavascript(b + "\n" + new String(Base64.decode(run, Base64.DEFAULT), StandardCharsets.UTF_8), null);
    }

    static byte[] bytes(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] part = new byte[1 << 16];
        for (int n; (n = in.read(part)) > 0; ) o.write(part, 0, n);
        return o.toByteArray();
    }
}
