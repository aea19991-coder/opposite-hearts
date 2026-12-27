#!/bin/bash
# Проверка iOS-версии в симуляторе, на компьютере Mac с Xcode:
#   bash phone_ios.sh путь/OppositeHearts.app папка_для_результатов "iPhone 17" [quick|play|touch]
# Приложение должно быть собрано для симулятора в конфигурации Debug. quick: без прохождения всех концовок, play: только оно, touch: только касания и системные окна.
# Почти всё сценарий делает сам: запускает игру, снимает экран, сворачивает её и закрывает. Настоящие касания и системные окна проверяет ios/TouchTests.swift
set -u
lim() { perl -e 'alarm shift; exec @ARGV' "$@"; } # команда, которой нельзя работать дольше стольких секунд
ID=com.oppositehearts.game; APP=$1; OUT=$2; KIND=$3; QUICK=${4:-}; HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd); T=$(mktemp -d); LOG=$OUT/log.txt; HOST=$OUT/host.txt; BAD=0; SEEN=0; LAST=; PRE=; trap 'touch "$T/stop"' EXIT
note() { echo "$*" | tee -a "$LOG"; }
sim() { local sec=$1 what=$2; shift 2; lim "$sec" xcrun simctl "$what" "$DEV" "$@" >> "$HOST" 2>&1; }
size() { sips -g "$1" "$2" 2>/dev/null | awk -v k="$1:" '$1 == k {print $2}'; }
# Экран в лежачем положении симулятор отдаёт боком, такой снимок поворачивается
shot() { local f=$OUT/$1.png i; rm -f "$f"; for i in 1 2 3; do sim 90 io screenshot "$f"; [ -s "$f" ] && break; sleep 3; done; [ -s "$f" ] || { note "  снимок $1 не получился"; return; }; case "$1" in *wide*) [ "$(size pixelWidth "$f")" -lt "$(size pixelHeight "$f")" ] && sips -r 270 "$f" >/dev/null 2>&1 ;; esac; }
run() { local i; for i in 1 2 3; do SIMCTL_CHILD_OH_TESTS=$T lim 120 xcrun simctl launch ${1+"$@"} "$DEV" $ID >> "$HOST" 2>&1 && return 0; note "запуск: попытка $i не удалась"; sleep 5; done; BAD=$((BAD + 1)); return 1; }
clean() { : > "$T/log.txt"; rm -f "$T"/shot_*; SEEN=0; }
# Медленный компьютер иногда не успевает закрыть игру, и вместо нового запуска на экран возвращается старая. Поэтому сценарий ждёт, пока страница отзовётся
up() { local end=$((SECONDS + ${OH_WAIT:-120})); while [ $SECONDS -lt $end ]; do grep -q '## PAGE' "$T/log.txt" && return 0; sleep 1; done; return 1; }
start() { local i; echo "__phone($1);" > "$T/z_run.js"; note "== этап $1"; for i in 1 2 3; do sim 60 terminate $ID; clean; run --terminate-running-process; up && return 0; note "страница не отозвалась, попытка $i"; shot "silent_$1_$i"; done; BAD=$((BAD + 1)); return 1; }
# Читает журнал игры и выполняет просьбы страницы, пока не встретится строка $1 или не выйдет время $2 (секунды)
follow() {
  local end=$((SECONDS + $2)) line
  while [ $SECONDS -lt $end ]; do
    while IFS= read -r line; do
      SEEN=$((SEEN + 1))
      case "$line" in *'## '*) line=${line#*## } ;; error*|warn*) note "  $line"; continue ;; *) continue ;; esac
      case "$line" in NOW*) echo "$line" >> "$LOG" ;; *) note "$line" ;; esac
      case "$line" in 'SHOT '*) shot "$PRE${line#SHOT }"; : > "$T/shot_${line#SHOT }" ;; 'NOT TURNED'*) case "$KIND" in iPad*) note "  на iPad приложению поворачивать экран нельзя, лёжа он проверяется вместе с касаниями" ;; *) BAD=$((BAD + 1)) ;; esac ;; esac
      case "$line" in "$1"*) LAST=$line; return 0 ;; esac
    done < <(tail -n +$((SEEN + 1)) "$T/log.txt" 2>/dev/null)
    sleep 0.3
  done
  LAST=; BAD=$((BAD + 1)); note "НЕ ДОЖДАЛСЯ «$1» за $2 с"; return 1
}
check() { if [ -n "$3" ] && [ "$2" = "$3" ]; then note "ХОРОШО: $1"; else BAD=$((BAD + 1)); note "ПЛОХО: $1: «$2» вместо «$3»"; fi; }
spot() { sed -E 's/.* at (.*) sound.*/\1/'; }

cp "$HERE/testkit.js" "$HERE/tests.js" "$HERE/tests_apps.js" "$HERE/phone.js" "$T"
# Версию системы можно выбрать: OH_IOS=18.6 bash phone_ios.sh … Без неё берётся самая новая
RT=; [ -n "${OH_IOS:-}" ] && RT=$(xcrun simctl list runtimes | awk -v v="iOS $OH_IOS " 'index($0, v) == 1 { print $NF }' | tail -1)
DEV=$(xcrun simctl create "OH test" "$KIND" ${RT:+"$RT"}) || exit 1
for i in 1 2; do xcrun simctl boot "$DEV"; lim 2700 xcrun simctl bootstatus "$DEV" -b > /dev/null && break; note 'симулятор не загрузился за 45 минут'; lim 120 xcrun simctl shutdown "$DEV"; done
note "$KIND, $(xcrun simctl list devices | grep -B40 "$DEV" | grep -- '--' | tail -1)"
xcrun simctl install "$DEV" "$APP" && note "установлено, рисунков в приложении: $(ls "$APP/game/art" | wc -l | tr -d ' ')"

# Сразу после загрузки симулятор ещё занят своими делами, и медленный компьютер не успевает отвечать
. "$HERE/ios/touch.sh"; calm; note "загрузка компьютера перед началом: $(sysctl -n vm.loadavg | awk '{print $2}')"
over() { [ -n "${OH_QUIET:-}" ] && note 'отчёты о падениях на этой машине отключены' || note "отчётов о падении: $(find ~/Library/Logs/DiagnosticReports -name 'OppositeHearts*' -newer "$T/testkit.js" 2>/dev/null | wc -l | tr -d ' ')"; note "== конец. $1"; lim 120 xcrun simctl shutdown "$DEV"; lim 60 xcrun simctl delete "$DEV"; [ $BAD -eq 0 ]; exit; }

stages() {
if [ "$QUICK" != play ]; then start 1; follow 'DONE 1' 2700; fi
if [ "$QUICK" != quick ]; then start 2; follow 'DONE 2' 1200; start 3; follow 'DONE 3' 3000; fi
if [ "$QUICK" = play ]; then over "Плохого: $BAD"; fi
start 4; follow 'LEFT at' 240; LEFT=${LAST#LEFT at }; follow 'DONE 4' 60
start 5; follow 'CONTINUED at' 120; check 'после закрытия игра продолжается с того же места' "${LAST#CONTINUED at }" "$LEFT"; follow 'DONE 5' 600

note '-- система закрывает движок страниц посреди истории'
start 6; follow 'WAITING at' 120; LEFT=${LAST#WAITING at }; PRE=engine_; pkill -9 -f 'WebKit.WebContent'; follow 'RESUMED at' 120; R=${LAST#RESUMED at }; check 'история открылась на той же реплике' "${R%% menu*}" "$LEFT"; follow 'DONE 6' 300; PRE=

note '-- свернуть и вернуться'
start 6; follow 'WAITING at' 120; LEFT=${LAST#WAITING at }; sim 90 launch com.apple.Preferences; sleep 8; shot home
# Свёрнутую страницу iOS может заморозить раньше, чем она успеет написать о себе
P=$(grep '## page hidden' "$T/log.txt" | tail -1); if [ -n "$P" ]; then note "${P#*## }"; check 'звук остановился' "$(echo "$P" | grep -oE 'suspended|interrupted' | sed 's/interrupted/suspended/')" suspended; else note 'страница не успела сообщить, что её скрыли'; fi
SEEN=$(wc -l < "$T/log.txt" | tr -d ' '); run; follow 'NOW' 60; sleep 3; SEEN=$(wc -l < "$T/log.txt" | tr -d ' '); follow 'NOW' 30; check 'вернулась на то же место' "$(echo "$LAST" | spot)" "$LEFT"; note "$LAST"

note '-- система выгружает свёрнутую игру из памяти'
sim 90 launch com.apple.Preferences; sleep 8; pkill -9 -f 'OppositeHearts.app/OppositeHearts'; sleep 3; check 'процесса больше нет' "$(pgrep -f 'OppositeHearts.app/OppositeHearts' >/dev/null && echo есть || echo нет)" нет
clean; PRE=killed_; run; follow 'RESUMED at' 120; R=${LAST#RESUMED at }; check 'открылась на той же реплике' "${R%% menu*}" "$LEFT"; follow 'DONE 6' 300; PRE=
}
[ "$QUICK" = touch ] || stages

# Касаться экрана и нажимать кнопки системных окон умеет только XCTest. Запускает и закрывает игру и здесь сценарий, проверка просит об этом файлом
( while [ ! -e "$T/stop" ]; do
    [ -e "$T/close_app" ] && { sim 55 terminate $ID; rm "$T/close_app"; }
    [ -e "$T/start_app" ] && { SIMCTL_CHILD_OH_TESTS=$T lim 120 xcrun simctl launch --terminate-running-process "$DEV" $ID >> "$HOST" 2>&1; rm "$T/start_app"; }
    sleep 0.2
  done ) &
sim 60 terminate $ID; touch_build; touch_run testTaps; TAPS=$?; touch_run testFiles; FILES=$?
yes_() { [ $1 -eq 0 ] && echo хорошо || echo "не вышло"; }; A="Без касаний плохого: $BAD, касания: $(yes_ $TAPS), перенос файла через системные окна: $(yes_ $FILES)"; BAD=$((BAD + TAPS + FILES)); over "$A"
