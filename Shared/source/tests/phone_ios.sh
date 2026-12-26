#!/bin/bash
# Проверка iOS-версии в симуляторе, на компьютере Mac с Xcode:
#   bash phone_ios.sh путь/OppositeHearts.app папка_для_результатов "iPhone 17" [quick]
# Приложение должно быть собрано для симулятора в конфигурации Debug. quick: без прохождения всех концовок.
set -u
lim() { perl -e 'alarm shift; exec @ARGV' "$@"; } # команда, которой нельзя работать дольше стольких секунд
ID=com.oppositehearts.game; APP=$1; OUT=$2; KIND=$3; QUICK=${4:-}; HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd); T=$(mktemp -d); trap 'touch "$T/stop"' EXIT
cp "$HERE/testkit.js" "$HERE/tests.js" "$HERE/tests_apps.js" "$HERE/phone.js" "$T"
DEV=$(xcrun simctl create "OH test" "$KIND") || exit 1
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b > /dev/null
echo "$KIND, $(xcrun simctl list devices | grep -B40 "$DEV" | grep -- '--' | tail -1)" | tee "$OUT/log.txt"
xcrun simctl install "$DEV" "$APP" && echo "установлено, рисунков в приложении: $(ls "$APP/game/art" | wc -l | tr -d ' ')" | tee -a "$OUT/log.txt"
# Запустить игру, закрыть её или движок страниц можно только снаружи: проверки просят об этом файлом
( while [ ! -e "$T/stop" ]; do
    [ -e "$T/close_app" ] && { lim 40 xcrun simctl terminate "$DEV" $ID; rm "$T/close_app"; }
    [ -e "$T/start_app" ] && { SIMCTL_CHILD_OH_TESTS=$T lim 80 xcrun simctl launch "$DEV" $ID; rm "$T/start_app"; }
    [ -e "$T/kill_engine" ] && { pkill -9 -f 'WebKit.WebContent'; rm "$T/kill_engine"; }
    [ -e "$T/kill_app" ] && { pkill -9 -f 'OppositeHearts.app/OppositeHearts'; rm "$T/kill_app"; }
    sleep 0.2
  done ) > "$OUT/host.txt" 2>&1 &
[ -n "$QUICK" ] && export TEST_RUNNER_OH_QUICK=1
TEST_RUNNER_OH_TESTS=$T TEST_RUNNER_OH_OUT=$OUT xcodebuild test -project "$HERE/ios/Touch.xcodeproj" -scheme Touch -only-testing:Touch/TouchTests/testGame -destination "id=$DEV" -derivedDataPath "$T/dd" > "$T/xcode.log" 2>&1; CODE=$?
[ $CODE -ne 0 ] && grep -E 'error|failed|Assertion' "$T/xcode.log" | head -30 | tee -a "$OUT/log.txt"
CRASH=$(find ~/Library/Logs/DiagnosticReports -name 'OppositeHearts*' -newer "$T/testkit.js" 2>/dev/null | wc -l | tr -d ' '); echo "отчётов о падении: $CRASH" | tee -a "$OUT/log.txt"
xcrun simctl shutdown "$DEV"; xcrun simctl delete "$DEV"; exit $CODE
