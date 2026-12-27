#!/bin/bash
# Проверка Android-версии в эмуляторе или на подключённом телефоне:  bash phone_android.sh app-direct-debug.apk папка_для_результатов [quick|files|taps]
# Ставится отдельное проверочное приложение (com.oppositehearts.game.test), настоящую игру и её сохранения оно не затрагивает.
# quick: только экраны, сохранения и сбои, без прохождения всех концовок. files: только перенос сохранений файлом. taps: только игра настоящими касаниями.
set -u
APK=$1; OUT=$2; QUICK=${3:-}; P=com.oppositehearts.game.test; A=$P/com.oppositehearts.game.MainActivity; PRE=; AT='0 0'; mkdir -p "$OUT"; LOG=$OUT/log.txt; : > "$LOG"
note() { echo "$*" | tee -a "$LOG"; }
# Очистка журнала срабатывает не на всяком Android, поэтому запоминается, сколько строк в нём уже есть
skip() { adb logcat -c; SEEN=$(adb logcat -d -v raw -s OH:I 2>/dev/null | tr -d '\r' | grep -c '^## '); }
start() { adb shell am force-stop $P; skip; note "== этап $1: $(adb shell am start -W -n $A --es run "$(printf '__phone(%s)' "$1" | base64 -w0)" | grep -E 'Status|TotalTime|Error' | tr -d '\r' | tr '\n' ' ')"; old; }
# Движок страниц старше 88: игра при каждом запуске предупреждает об этом. Проверка, как и игрок, нажимает «Продолжить так»
old() { [ "$ENGINE" -lt 88 ] || return 0; sleep 3; [ -s "$OUT/old_engine.png" ] || adb exec-out screencap -p > "$OUT/old_engine.png"; press 'продолжить так'; sleep 4; }
front() { adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | grep -q $P && echo yes || echo no; }
# Ждёт, пока поверх игры откроется системное окно
away() { for _ in $(seq ${1:-40}); do if [ "$(front)" = no ]; then sleep 3; return 0; fi; sleep 1; done; note 'системное окно не открылось'; return 1; }
# Медленный эмулятор мог потерять касание, пока закрывалось предыдущее окно: коснуться того же места ещё раз
again() { note "повторное касание $TAPPED"; adb shell input tap $TAPPED; away; }
# Android 14 иногда сам возвращает прежние настройки поворота. Тогда экран поворачивает другая команда, она есть не во всех версиях
val() { adb shell settings get system "$1" | tr -d '\r'; }
turn() { adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation "$1"; sleep 1; [ "$(val accelerometer_rotation) $(val user_rotation)" = "0 $1" ] || adb shell wm user-rotation lock "$1" >/dev/null 2>&1; }
# Читает журнал и выполняет просьбы страницы, пока не встретится строка $1 или не выйдет время $2 (секунды)
follow() {
  local end=$((SECONDS + $2)) line all
  while [ $SECONDS -lt $end ]; do
    mapfile -t all < <(adb logcat -d -v raw -s OH:I 2>/dev/null | tr -d '\r' | grep '^## ')
    while [ "$SEEN" -lt ${#all[@]} ]; do
      line=${all[$SEEN]#\#\# }; SEEN=$((SEEN + 1)); case "$line" in NOW*) echo "$line" >> "$LOG" ;; *) note "$line" ;; esac
      case "$line" in
        'SHOT '*) adb exec-out screencap -p > "$OUT/$PRE${line#SHOT }.png" ;;
        'TURN wide') turn 1 ;;
        'TURN tall') turn 0 ;;
        'TAP '*) TAPPED=${line#TAP }; adb shell input tap $TAPPED ;;
      esac
      case "$line" in "$1"*) LAST=$line; return 0 ;; esac
    done
    sleep 0.4
  done
  LAST=; note "НЕ ДОЖДАЛСЯ «$1» за $2 с"; return 1
}
check() { if [ "$2" = "$3" ]; then note "ХОРОШО: $1"; else note "ПЛОХО: $1: «$2» вместо «$3»"; fi; }
# Нажать на кнопку системного окна по её надписи, $2 точек ниже её середины. Палец держится 90 мс: слишком короткое касание некоторые окна не замечают
press() { local xml b dy=${2:-0}; for _ in 1 2 3 4 5 6 7 8; do adb shell uiautomator dump /sdcard/w.xml >/dev/null 2>&1; xml=$(adb shell cat /sdcard/w.xml 2>/dev/null | tr '>' '\n'); b=$(echo "$xml" | grep -iE "(text|content-desc)=\"($1)" | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | tail -1 | grep -oE '[0-9]+' | tr '\n' ' '); if [ -n "$b" ]; then set -- "$1" $b; set -- "$1" $((($2 + $4) / 2)) $((($3 + $5) / 2 + dy)); note "нажатие «$1» в точке $2 $3"; AT="$2 $3"; adb shell input swipe $2 $3 $2 $3 90; return 0; fi; sleep 1; done; note "НЕТ КНОПКИ «$1»"; return 1; }
# Нажать и дождаться, пока системное окно закроется. Медленный эмулятор принимает касание в 90 мс за удержание, поэтому повторные касания короткие; $2: на сколько точек выше каждое из них
pick() { local up; press "$1" || return 1; for up in $2; do sleep 5; [ "$(front)" = yes ] && return 0; note "повторное касание, выше на $up"; adb shell input tap ${AT% *} $((${AT#* } - up)); done; sleep 5; [ "$(front)" = yes ]; }
# Списку файлов на Android 11 нажатия из adb не подходят: он принимает только палец и клавиатуру
keys() { local k; note 'выбираю клавишами'; for k in 61 20 66; do adb shell input keyevent $k; sleep 2; done; sleep 4; [ "$(front)" = yes ] || { adb shell input keyevent 66; sleep 5; }; [ "$(front)" = yes ] || note 'системное окно не закрылось'; }
# Android 7 открывает системное окно на «Недавних», где сохранить нельзя: сначала слева выбирается папка «Загрузки»
where() { [ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" -lt 26 ] || return 0; press 'show roots' && sleep 2 && press 'downloads|загрузки'; sleep 3; adb exec-out screencap -p > "$OUT/$1.png"; }
now() { adb logcat -d -v raw -s OH:I | tr -d '\r' | grep '^## NOW' | tail -1; }

# Подсказку Android «Полноэкранный режим» система показывает один раз на телефоне и закрывает её сам игрок: здесь она считается уже закрытой
adb wait-for-device; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 0; adb shell settings put system screen_off_timeout 1800000; adb logcat -G 4M
note "Android $(adb shell getprop ro.build.version.release | tr -d '\r') (API $(adb shell getprop ro.build.version.sdk | tr -d '\r')), $(adb shell wm size | tr -d '\r'), $(adb shell wm density | tr -d '\r'), движок $(adb shell dumpsys webviewupdate | grep -m1 'Current WebView package' | tr -d '\r')"
ENGINE=$(adb shell dumpsys webviewupdate | grep -m1 'Current WebView package' | grep -oE ', [0-9]+' | grep -oE '[0-9]+' | tail -1); ENGINE=${ENGINE:-999}
T0=$SECONDS; note "установка: $(adb install -r "$APK" 2>&1 | tail -1), $((SECONDS - T0)) с"; note "разрешения: $(adb shell dumpsys package $P | grep -A3 'requested permissions:' | tr -d '\r' | tr '\n' ' ')"

if [ "$QUICK" = taps ]; then start 9; follow 'REAL TAPS' 900; check 'каждое касание сработало' "${LAST#REAL TAPS }" '24 of 24, lost []'; follow 'DONE 9' 20; note '== конец'; exit; fi
if [ "$QUICK" != files ]; then
start 1; follow 'DONE 1' 2700
if [ -z "$QUICK" ]; then start 2; follow 'DONE 2' 900; start 3; follow 'DONE 3' 2700; fi
start 4; follow 'LEFT at' 180; LEFT=${LAST#LEFT at }; follow 'DONE 4' 10; start 5; follow 'CONTINUED at' 90; check 'после закрытия игра продолжается с того же места' "${LAST#CONTINUED at }" "$LEFT"; follow 'DONE 5' 240

note '-- игра настоящими касаниями'; start 9; follow 'REAL TAPS' 900; check 'каждое касание сработало' "${LAST#REAL TAPS }" '24 of 24, lost []'; follow 'DONE 9' 20
note '-- система закрывает движок страниц посреди истории'; start 6; follow 'WAITING at' 90; LEFT=${LAST#WAITING at }; adb root >/dev/null; sleep 3; adb wait-for-device; K=$(adb shell ps -A -o PID,NAME | tr -d '\r' | grep -i 'sandboxed_process' | awk '{print $1}' | tr '\n' ' '); note "процессы движка: $K"; [ -n "$K" ] && adb shell kill -9 $K; PRE=engine_; follow 'RESUMED at' 60; R=${LAST#RESUMED at }; check 'история открылась на той же реплике' "${R%% menu*}" "$LEFT"; follow 'DONE 6' 20; PRE=
note '-- кнопка «Назад» посреди истории'; start 6; follow 'WAITING at' 90; adb shell input keyevent 4; sleep 3; N=$(now); check '«Назад» открыл меню, а не закрыл игру' "$(echo "$N" | grep -o 'sys [a-z]*') $(front)" 'sys true yes'; adb shell input keyevent 4; sleep 3; N=$(now); check 'второй раз: вернулся к истории' "$(echo "$N" | grep -o 'sys [a-z]*') $(front)" 'sys false yes'
note '-- свернуть и вернуться'; adb shell input keyevent 3; sleep 4; check 'свернулась' "$(front)" no; note "$(adb logcat -d -v raw -s OH:I | tr -d '\r' | grep '^## page' | tail -1)"; adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n $A >/dev/null; sleep 4; N=$(now); check 'вернулась на то же место' "$(echo "$N" | sed -E 's/.* at (.*) sound.*/\1/') $(front)" "$(echo "$N" | sed -E 's/.* at (.*) sound.*/\1/') yes"; note "$N"
note '-- система выгружает свёрнутую игру из памяти'; LEFT=$(echo "$N" | sed -E 's/.* at (.*) sound.*/\1/'); adb shell input keyevent 3; sleep 5; adb shell am kill $P; sleep 2; check 'процесса больше нет' "$(adb shell pidof $P | tr -d '\r')" ''; skip; adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n $A >/dev/null; old; PRE=killed_; follow 'RESUMED at' 60; R=${LAST#RESUMED at }; check 'открылась на той же реплике' "${R%% menu*}" "$LEFT"; follow 'DONE 6' 20; PRE=
note '-- «Назад» в главном меню'; start 7; follow 'WAITING in' 60; sleep 6; adb shell input keyevent 4; sleep 1.5; adb exec-out screencap -p > "$OUT/back_hint.png"; check 'от одного нажатия не закрылась' "$(front)" yes; sleep 4; adb shell input keyevent 4; sleep 0.5; adb shell input keyevent 4; sleep 2; check 'от двух подряд ушла в фон' "$(front)" no
fi
note '-- перенос сохранений через системные окна'; start 4; follow 'DONE 4' 180; [ "$QUICK" = files ] && { start 5; follow 'DONE 5' 240; }; start 8; follow 'ASKED to save' 60; away 20 || again; adb exec-out screencap -p > "$OUT/system_save.png"; where system_save_in; pick 'save"|сохранить"' '0 0 0' || note 'системное окно не закрылось'; follow 'ASKED to open' 150; away 20 || again; adb exec-out screencap -p > "$OUT/system_open.png"; where system_open_in; pick 'OppositeHearts_' '0 130' || keys; follow 'DONE 8' 150
note '-- значок и название'; adb shell am force-stop $P; adb shell input keyevent 3; sleep 2; adb exec-out screencap -p > "$OUT/home.png"; S=$(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+'); W=${S%x*}; H=${S#*x}; adb shell input swipe $((W / 2)) $((H * 3 / 4)) $((W / 2)) $((H / 5)) 250; sleep 3; adb exec-out screencap -p > "$OUT/drawer.png"
adb shell am start -a android.intent.action.DELETE -d package:$P >/dev/null; sleep 3; adb exec-out screencap -p > "$OUT/uninstall.png"; adb shell input keyevent 4
note "падения приложения: $(adb logcat -d -b crash | grep -c "$P")"; adb logcat -d -b crash | grep -A12 "$P" | head -40 >> "$LOG"; note '== конец'
