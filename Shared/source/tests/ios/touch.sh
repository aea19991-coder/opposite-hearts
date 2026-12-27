# Общее для phone_ios.sh и phone_ios_pwa.sh: сборка и запуск TouchTests.swift. Нужны переменные T, OUT, LOG, DEV, HERE и функция note.
# Настоящими касаниями в симуляторе управляет только XCTest, а на медленном компьютере он часто не успевает ответить сам себе.
# Поэтому перед каждой проверкой сценарий ждёт, пока компьютер успокоится, и при неудаче запускает её заново, до трёх раз
# Запись экрана в схеме Touch отключена: без видеокарты Xcode сжимает видео процессором, и касания опаздывают на минуты
calm() { local i; for i in $(seq 36); do [ "$(sysctl -n vm.loadavg | awk '{print int($2)}')" -lt 5 ] && return; sleep 10; done; }
touch_build() { xcodebuild build-for-testing -project "$HERE/ios/Touch.xcodeproj" -scheme Touch -destination "id=$DEV" -derivedDataPath "$T/dd" > "$T/build.log" 2>&1 || { grep -E 'error' "$T/build.log" | head -10 | tee -a "$LOG"; return 1; }; }
# touch_run название_проверки [ПЕРЕМЕННАЯ=значение]
touch_run() {
  local name=$1 i code=1; shift
  for i in 1 2 3; do
    type lim > /dev/null 2>&1 && lim 60 xcrun simctl terminate "$DEV" com.oppositehearts.game > /dev/null 2>&1 # открытая игра рисует без остановки, и компьютер не успокоится
    calm; note "-- $name, попытка $i, загрузка компьютера $(sysctl -n vm.loadavg | awk '{print $2}')"
    env TEST_RUNNER_OH_TESTS="$T" TEST_RUNNER_OH_OUT="$OUT" ${1+"$@"} xcodebuild test-without-building -project "$HERE/ios/Touch.xcodeproj" -scheme Touch -only-testing:"Touch/TouchTests/$name" -destination "id=$DEV" -derivedDataPath "$T/dd" > "$T/$name.log" 2>&1; code=$?
    grep -E 'error:|Test Case.*(passed|failed)|encountered an error' "$T/$name.log" | sed 's|/Users/[^ ]*/||' | cut -c1-300 | head -12 | tee -a "$LOG"
    [ $code -eq 0 ] && { note "ХОРОШО: $name"; return 0; }
  done
  note "НЕ ВЫШЛО: $name, код $code"; return 1
}
