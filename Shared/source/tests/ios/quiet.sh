#!/bin/bash
# Только для разовых виртуальных машин, например GitHub: bash quiet.sh & перед проверкой, а перед ней OH_QUIET=1. На своём Mac не нужен.
# Памяти там впритык, а новая iOS сразу после загрузки запускает десятки виджетов и живых обоев, и симулятор встаёт на полчаса.
# Сценарий отключает на компьютере журналы и поиск, а в загруженном симуляторе замораживает виджеты, обои и разбор фотографий.
# Игре, Safari, «Файлам» и «Поделиться» они не нужны. До конца загрузки трогать ничего нельзя: система ждёт виджеты и не запустится
sudo mdutil -a -i off > /dev/null 2>&1
launchctl unload -w /System/Library/LaunchAgents/com.apple.ReportCrash.plist 2> /dev/null
sudo launchctl unload -w /System/Library/LaunchDaemons/com.apple.ReportCrash.Root.plist 2> /dev/null
sudo launchctl unload -w /System/Library/LaunchDaemons/com.apple.diagnosticd.plist 2> /dev/null
while :; do D=$(xcrun simctl list devices | grep -oE '[0-9A-F-]{36}\) \(Booted' | head -1 | cut -c1-36); [ -n "$D" ] && break; sleep 3; done
xcrun simctl bootstatus "$D" > /dev/null; echo "== симулятор загрузился за $SECONDS с, виджеты и обои замораживаются"; sleep 5
WHO='\.appex/[^/]*(Widget|NewsToday|NewsTag|SelectPerson|Relive|Poster)[^/]*$|/(BackgroundShortcutRunner|STExtractionService|intelligenceplatformd|mediaanalysisd|photoanalysisd|triald|TrialArchivingService|FitnessIntelligenceSnapshotService|managedappdistributiond|amsengagementd|sirittsd|assistant_cdmd|com\.apple\.siri\.embeddedspeech)$'
while :; do
  ps -Ao pid=,state=,comm= | grep RuntimeRoot | awk '$2 !~ /T/' | grep -E "$WHO" | awk '{print $1}' | xargs kill -STOP 2> /dev/null
  sleep 2
done
