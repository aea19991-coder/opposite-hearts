#!/bin/bash
# Проверка выпускной Android-версии в эмуляторе:  bash phone_android_release.sh приложение.apk папка_для_результатов
# Проверочного кода внутри такой сборки нет, поэтому игра идёт настоящими касаниями, а результат виден по файлам сохранений и снимкам экрана.
# На своём телефоне запускать не нужно: приложение ставится на место настоящей игры, а в конце удаляется вместе с сохранениями.
set -u
APK=$1; OUT=$2; P=com.oppositehearts.game; SAVES=/data/data/$P/files/saves; mkdir -p "$OUT"; LOG=$OUT/log.txt; : > "$LOG"
note() { echo "$*" | tee -a "$LOG"; }
check() { if [ "$2" = "$3" ]; then note "ХОРОШО: $1"; else note "ПЛОХО: $1: «$2» вместо «$3»"; fi; }
shot() { adb exec-out screencap -p > "$OUT/$1.png"; note "снимок $1"; }
front() { adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity' | grep -q $P && echo yes || echo no; }
open() { adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; }
install() { adb install --no-incremental -r "$APK" 2>&1 | tr -d '\r' | grep -m1 -E 'Success|Failure|error'; }
# Касание в долях экрана
tap() { adb shell input tap $(awk -v w=$W -v h=$H -v x=$1 -v y=$2 'BEGIN { printf "%d %d", w * x, h * y }'); }
# Место в истории, записанное на диск самой игрой: сцена и номер реплики
place() { adb shell "cat $SAVES/oh22_auto.json" 2>/dev/null | tr -d '\r' | grep -aoE '"n":"[^"]*"|"i":[0-9]+' | head -2 | tr '\n' ' '; }
# Если игры на экране нет, система помнит, почему закрылся её процесс
why() { [ "$(front)" = yes ] || note "причина: $(adb shell dumpsys activity exit-info $P 2>/dev/null | tr -d '\r' | grep -E 'reason=|description=' | grep -v isolated | head -2 | tr -s ' ' | tr '\n' ' ')"; }
sound() { local u; u=$(adb shell dumpsys package $P | grep -m1 -oE '(userId|appId)=[0-9]+' | grep -oE '[0-9]+'); adb shell dumpsys audio | tr -d '\r' | grep -E "AudioPlaybackConfiguration .*u/pid:$u/" | grep -oE 'state:[a-z]+' | sort | uniq -c | tr '\n' ' '; }

adb wait-for-device; adb root >/dev/null; sleep 4; adb wait-for-device
adb shell settings put secure immersive_mode_confirmations confirmed; adb shell settings put system screen_off_timeout 1800000; adb logcat -b crash -c
S=$(adb shell wm size | tail -1 | grep -oE '[0-9]+x[0-9]+'); W=${S%x*}; H=${S#*x}
note "Android $(adb shell getprop ro.build.version.release | tr -d '\r'), экран $S, движок $(adb shell dumpsys webviewupdate | grep -m1 'Current WebView package' | grep -oE '[0-9]+(\.[0-9]+){3}')"
check 'установка' "$(install)" Success
note "$(adb shell dumpsys package $P | grep -E 'versionName|versionCode|requested permissions' | tr -d '\r' | tr -s ' ' | tr '\n' ' ')"
check 'отладка выключена' "$(adb shell dumpsys package $P | grep -m1 -oE ' DEBUGGABLE')" ''

# Сразу после первой загрузки телефона сервисы Google обновляются и перезапускаются. Движок страниц 113 (Android 14 в эмуляторе) первые полминуты просит у них шрифты,
# и система закрывает игру вместе с ними: в журнале это DEPENDENCY DIED. Движки от 124 от этого уже избавлены. Поэтому сначала ждём, пока сервисы минуту проработают без перезапуска
G=-; K=0; for _ in $(seq 30); do N=$(adb shell pidof com.google.android.gms.persistent | tr -d '\r'); [ "$N" = "$G" ] && K=$((K + 1)) || K=0; G=$N; [ $K -ge 6 ] && break; sleep 10; done

# Список приложений: видна ли подпись под значком целиком
adb shell input keyevent 3; sleep 6; for i in 1 2; do adb shell input swipe $((W / 2)) $((H * 11 / 20)) $((W / 2)) $((H / 10)) 400; sleep 5; shot icon$i; done; adb shell input keyevent 3; sleep 2
note '-- первый запуск значком'; open; sleep 30; check 'игра на экране' "$(front)" yes; why; shot menu; ID=$(adb shell pidof $P | tr -d '\r')
note '-- новая игра'; tap .5 .629; sleep 10; shot chapter; for _ in $(seq 70); do tap .5 .8; sleep 1; done; sleep 8; shot choice; A=$(place); note "до ответа: $A"
tap .5 .51; sleep 5; for _ in 1 2 3 4; do tap .5 .8; sleep 4; done; sleep 6; shot story; B=$(place); note "после ответа: $B"; [ -n "$B" ] && [ "$A" != "$B" ] && note 'ХОРОШО: ответ принят, история идёт дальше' || note 'ПЛОХО: история стоит'
note "звук: $(sound)"; note "файлы: $(adb shell ls -l $SAVES | tr -d '\r' | awk 'NF > 6 { print $NF, $5 }' | tr '\n' ' ')"

note '-- кнопка «Назад»'; adb shell input keyevent 4; sleep 5; shot back; check 'открылось меню, игра на экране' "$(front)" yes; adb shell input keyevent 4; sleep 4; check 'второй раз: игра на экране' "$(front)" yes
note '-- свернуть и вернуться'; adb shell input keyevent 3; sleep 6; check 'свернулась' "$(front)" no; note "звук в фоне: $(sound)"; open; sleep 6; check 'вернулась' "$(front)" yes; check 'процесс тот же' "$(adb shell pidof $P | tr -d '\r')" "$ID"; check 'место то же' "$(place)" "$B"
note '-- закрыть и открыть'; adb shell am force-stop $P; sleep 2; open; sleep 25; shot menu_again; tap .5 .613; sleep 12; shot continued; check 'продолжается с той же реплики' "$(place)" "$B"
note '-- обновление поверх'; check 'установка поверх' "$(install)" Success; check 'сохранение на месте' "$(place)" "$B"; open; sleep 25; tap .5 .613; sleep 12; shot updated; check 'после обновления продолжается там же' "$(place)" "$B"
for _ in 1 2 3; do tap .5 .8; sleep 4; done; C=$(place); note "дальше: $C"; [ "$C" != "$B" ] && note 'ХОРОШО: история идёт дальше' || note 'ПЛОХО: история стоит'
note "память: $(adb shell dumpsys meminfo $P | grep -m1 'TOTAL' | tr -d '\r' | tr -s ' ')"; note "падения: $(adb logcat -d -b crash | grep -c "$P")"; adb logcat -d -b crash | head -40 >> "$LOG"
check 'удаление' "$(adb uninstall $P | tail -1 | tr -d '\r')" Success; note '== конец'
