<#
  Собирает Android-версию: ..\OppositeHearts.apk для установки вручную и ..\OppositeHearts.aab для Google Play.
    powershell -ExecutionPolicy Bypass -File build.ps1
  Нужны JDK 17 или новее и Android SDK (их ставит Android Studio). Если они лежат в необычном месте, задайте переменные JAVA_HOME и ANDROID_HOME.
  Рисунки и страница игры берутся из Shared\game как есть, номер версии из Shared\source\version.txt.
  -Debug собирает проверочную версию, она ставится рядом с настоящей.
#>
param([switch]$Debug, [switch]$NoApk, [switch]$NoAab, [string]$Out = '..')
$d = Split-Path -Parent $MyInvocation.MyCommand.Path; $Out = [IO.Path]::GetFullPath([IO.Path]::Combine($d, $Out)); $game = [IO.Path]::GetFullPath("$d\..\..\Shared\game"); Push-Location $d
try {
  if (-not $env:JAVA_HOME) { $j = "$env:ProgramFiles\Android\Android Studio\jbr"; if (Test-Path "$j\bin\java.exe") { $env:JAVA_HOME = $j } }
  if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
  if (-not (Test-Path "$env:JAVA_HOME\bin\java.exe")) { throw 'Не найдена Java. Установите Android Studio или задайте JAVA_HOME' }
  if (-not (Test-Path $env:ANDROID_HOME)) { throw 'Не найден Android SDK. Установите Android Studio или задайте ANDROID_HOME' }
  if (-not (Test-Path "$game\index.html")) { throw 'Нет папки Shared\game с игрой: она должна лежать рядом с папкой Android' }
  if (-not (Test-Path "$d\keystore\keystore.properties")) { Write-Warning 'Нет папки keystore с ключом: файлы получатся неподписанными, установить их не выйдет' }
  $tasks = @(); if ($Debug) { $tasks += ':app:assembleDirectDebug' } else { if (-not $NoApk) { $tasks += ':app:assembleDirectRelease' }; if (-not $NoAab) { $tasks += ':app:bundleStoreRelease' } }
  & "$d\gradlew.bat" @tasks --max-workers 2 --console plain; if ($LASTEXITCODE) { throw "Gradle закончил с ошибкой $LASTEXITCODE" }
  $o = "$d\app\build\outputs"
  if ($Debug) { Get-Item "$o\apk\direct\debug\app-direct-debug.apk"; return }
  if (-not $NoApk) { Copy-Item "$o\apk\direct\release\app-direct-release.apk" "$Out\OppositeHearts.apk"; Get-Item "$Out\OppositeHearts.apk" }
  if (-not $NoAab) { Copy-Item "$o\bundle\storeRelease\app-store-release.aab" "$Out\OppositeHearts.aab"; Get-Item "$Out\OppositeHearts.aab" }
} finally { Pop-Location }
