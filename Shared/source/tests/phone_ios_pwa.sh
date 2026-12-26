#!/bin/bash
# Проверка веб-версии (PWA) в симуляторе iPhone, на компьютере Mac с Xcode:
#   bash phone_ios_pwa.sh папка_PWA папка_для_результатов "iPhone 17"
# Открывает страницу в Safari, добавляет её на главный экран, ждёт, пока игра скачается, потом «выключает интернет» и запускает её значком.
set -u
SITE=$1; OUT=$2; KIND=$3; HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd); T=$(mktemp -d); PORT=8741; URL=http://localhost:$PORT/opposite-hearts/
mkdir "$T/site"; cp -R "$SITE"/. "$T/site"; [ -d "$T/site/art" ] || cp -R "$HERE/../../game/art" "$T/site/art"
python3 - "$T/site/index.html" "$HERE/phone_pwa.js" <<'E'
import sys
page, js = (open(p, encoding='utf-8').read() for p in sys.argv[1:3])
i = page.rindex('</body>')
open(sys.argv[1], 'w', encoding='utf-8').write(page[:i] + '<script>\n' + js + '</script>\n' + page[i:])
E
python3 "$HERE/site_server.py" "$T/site" $PORT /opposite-hearts "$T" & SRV=$!
trap 'touch "$T/stop"; kill $SRV 2>/dev/null' EXIT
sleep 1; curl -s -o /dev/null -w "страница отвечает: %{http_code}, %{size_download} байт\n" "$URL" | tee "$OUT/log.txt"

DEV=$(xcrun simctl create "OH pwa" "$KIND") || exit 1
xcrun simctl boot "$DEV"; xcrun simctl bootstatus "$DEV" -b > /dev/null
echo "$KIND, $(xcrun simctl list devices | grep -B40 "$DEV" | grep -- '--' | tail -1)" | tee -a "$OUT/log.txt"
# Просьбы проверок к компьютеру: открыть адрес в Safari и закрыть игру, запущенную значком
( while [ ! -e "$T/stop" ]; do
    [ -e "$T/open_url" ] && { xcrun simctl openurl "$DEV" "$URL"; rm "$T/open_url"; }
    [ -e "$T/kill_web" ] && { pkill -9 -f 'Web.app/Web'; pkill -9 -f 'WebKit.WebContent'; rm "$T/kill_web"; }
    sleep 0.2
  done ) &
TEST_RUNNER_OH_TESTS=$T TEST_RUNNER_OH_OUT=$OUT TEST_RUNNER_OH_SITE=$URL xcodebuild test -project "$HERE/ios/Touch.xcodeproj" -scheme Touch -only-testing:Touch/TouchTests/testHomeScreen -retry-tests-on-failure -test-iterations 2 -destination "id=$DEV" -derivedDataPath "$T/dd" > "$T/xcode.log" 2>&1; CODE=$?
[ $CODE -ne 0 ] && grep -E 'error|failed|Assertion' "$T/xcode.log" | head -30 | tee -a "$OUT/log.txt"
xcrun simctl shutdown "$DEV"; xcrun simctl delete "$DEV"; exit $CODE
