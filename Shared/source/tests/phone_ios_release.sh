#!/bin/bash
# Проверка выпускной iOS-версии в симуляторе, на компьютере Mac с Xcode:
#   bash phone_ios_release.sh путь/OppositeHearts.app папка_для_результатов "iPhone SE (3rd generation)"
# Приложение должно быть собрано для симулятора в конфигурации Release: проверочного кода внутри нет, как и в готовом IPA. Играет testRelease из ios/TouchTests.swift
set -u
lim() { perl -e 'alarm shift; exec @ARGV' "$@"; } # команда, которой нельзя работать дольше стольких секунд
ID=com.oppositehearts.game; APP=$1; OUT=$2; KIND=$3; HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd); T=$(mktemp -d); LOG=$OUT/log.txt; HOST=$OUT/host.txt; trap 'touch "$T/stop"' EXIT
note() { echo "$*" | tee -a "$LOG"; }
DEV=$(xcrun simctl create "OH release" "$KIND") || exit 1
for i in 1 2; do xcrun simctl boot "$DEV"; lim 2700 xcrun simctl bootstatus "$DEV" -b > /dev/null && break; note 'симулятор не загрузился за 45 минут'; lim 120 xcrun simctl shutdown "$DEV"; done
note "$KIND, $(xcrun simctl list devices | grep -B40 "$DEV" | grep -- '--' | tail -1)"
xcrun simctl install "$DEV" "$APP" && note "установлено, рисунков в приложении: $(ls "$APP/game/art" | wc -l | tr -d ' '), версия $(plutil -extract CFBundleShortVersionString raw "$APP/Info.plist"), проверочного кода: $(nm "$APP/OppositeHearts" 2>/dev/null | grep -c SelfTest)"
SAVES="$(xcrun simctl get_app_container "$DEV" $ID data)/Library/Application Support/saves"
# Запускает и закрывает игру сценарий, проверка просит об этом файлом
( while [ ! -e "$T/stop" ]; do
    [ -e "$T/wipe_app" ] && { lim 55 xcrun simctl terminate "$DEV" $ID >> "$HOST" 2>&1; rm -rf "$SAVES"; rm "$T/wipe_app"; }
    [ -e "$T/close_app" ] && { lim 55 xcrun simctl terminate "$DEV" $ID >> "$HOST" 2>&1; rm "$T/close_app"; }
    [ -e "$T/start_app" ] && { lim 120 xcrun simctl launch --terminate-running-process "$DEV" $ID >> "$HOST" 2>&1; rm "$T/start_app"; }
    sleep 0.2
  done ) &
: > "$T/begin"; . "$HERE/ios/touch.sh"; touch_build && touch_run testRelease TEST_RUNNER_OH_SAVES="$SAVES"; CODE=$?
note "файлы: $(ls -l "$SAVES" | awk 'NF > 6 { print $NF, $5 }' | tr '\n' ' ')"; [ -n "${OH_QUIET:-}" ] && note 'отчёты о падениях на этой машине отключены' || note "отчётов о падении: $(find ~/Library/Logs/DiagnosticReports -name 'OppositeHearts*' -newer "$T/begin" 2>/dev/null | wc -l | tr -d ' ')"
note '== конец'; lim 120 xcrun simctl shutdown "$DEV"; lim 60 xcrun simctl delete "$DEV"; exit $CODE
