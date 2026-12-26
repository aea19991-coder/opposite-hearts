param([string]$Inno, [switch]$NoSetup, [switch]$NoPortable, [string]$Out)
<#
  Собирает игру для Windows. Запускать в этой папке:
    powershell -ExecutionPolicy Bypass -File build.ps1
  Что получается (в папке Windows, на уровень выше):
    OppositeHearts_Portable.exe  один файл, работает без установки
    OppositeHearts_Setup.exe     установщик, для него нужен бесплатный Inno Setup 6 (https://jrsoftware.org/isinfo.php)
  Сама игра берётся из ..\..\Shared\game. Рисунки кладутся как есть, без повторного сжатия. Компилятор C# уже есть в Windows.
  Параметры: -Inno путь к ISCC.exe, если Inno Setup стоит не на обычном месте; -NoSetup и -NoPortable пропускают одну из сборок; -Out другая папка для готовых файлов.
#>
$ErrorActionPreference = 'Stop'; $d = Split-Path -Parent $MyInvocation.MyCommand.Path; $utf = New-Object Text.UTF8Encoding $false
$shared = [IO.Path]::GetFullPath("$d\..\..\Shared"); $game = "$shared\game"; $bin = "$d\bin"; if (-not $Out) { $Out = [IO.Path]::GetFullPath("$d\..") }
if (-not (Test-Path -LiteralPath "$game\index.html")) { throw "Нет страницы игры: $game\index.html. Сначала соберите её: Shared\source\build.ps1" }
$ver = [IO.File]::ReadAllText("$shared\source\version.txt").Trim(); New-Item -ItemType Directory -Force $bin | Out-Null
if (-not [IO.File]::ReadAllText("$game\index.html", $utf).Contains("VERSION = '$ver'")) { throw "Страница игры собрана не из версии $ver. Запустите ещё раз Shared\source\build.ps1" }

# Программа: окно игры. Номер версии один на все платформы и берётся из version.txt
$cs = [IO.File]::ReadAllText("$d\host.cs", $utf).Replace('"0.0.0.0"', "`"$ver.0`""); [IO.File]::WriteAllText("$bin\host.cs", $cs, $utf)
[IO.File]::WriteAllText("$bin\app.manifest", [IO.File]::ReadAllText("$d\app.manifest", $utf).Replace('version="0.0.0.0"', "version=`"$ver.0`""), $utf)
$exe = "$bin\OppositeHearts.exe"; $csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc /nologo /target:winexe /platform:anycpu /optimize+ /codepage:65001 /win32icon:"$d\icon.ico" /win32manifest:"$bin\app.manifest" /resource:"$d\splash.jpg,splash.jpg" /resource:"$d\logo.png,logo.png" /reference:System.dll /reference:System.Core.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll /out:"$exe" "$bin\host.cs"
if ($LASTEXITCODE -ne 0) { throw "Компилятор C# сообщил об ошибке ($LASTEXITCODE)" }
"программа: $exe, $([Math]::Round((Get-Item -LiteralPath $exe).Length / 1KB)) КБ, версия $((Get-Item -LiteralPath $exe).VersionInfo.FileVersion)"

# Переносная версия: к концу программы приклеены страница и рисунки. Файлы идут подряд, за ними список «имя|длина|место», место списка и метка
if (-not $NoPortable) {
  $one = "$Out\OppositeHearts_Portable.exe"; Copy-Item -LiteralPath $exe $one -Force; $o = New-Object IO.FileStream $one, 'Append', 'Write', 'None', 1048576; $rows = @()
  try {
    foreach ($f in @(Get-ChildItem -LiteralPath "$game\art" -File | Sort-Object Name) + (Get-Item -LiteralPath "$game\index.html")) { $as = if ($f.Name -eq 'index.html') { 'index.html' } else { "art/$($f.Name)" }; $rows += "$as|$($f.Length)|$($o.Position)"; $i = [IO.File]::OpenRead($f.FullName); $i.CopyTo($o, 1048576); $i.Dispose() }
    $list = [long]$o.Position; foreach ($b in $utf.GetBytes($rows -join "`n"), [BitConverter]::GetBytes($list), [Text.Encoding]::ASCII.GetBytes('OPHEARTS')) { $o.Write($b, 0, $b.Length) }
  } finally { $o.Dispose() }
  "переносная версия: $one, файлов внутри $($rows.Count), $([Math]::Round((Get-Item -LiteralPath $one).Length / 1MB, 1)) МБ"
}

# Установщик
if (-not $NoSetup) {
  if (-not $Inno) { $Inno = @("${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe", "$env:ProgramFiles\Inno Setup 6\ISCC.exe", "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1 }
  if (-not $Inno -or -not (Test-Path -LiteralPath $Inno)) { Write-Warning 'Inno Setup 6 не найден, установщик не собран. Поставьте его с https://jrsoftware.org/isinfo.php или укажите путь: -Inno "C:\...\ISCC.exe"'; return }
  & $Inno /Q "/DGameVer=$ver" "/DGame=$game" "/O$Out" "$d\setup.iss"; if ($LASTEXITCODE -ne 0) { throw "Inno Setup сообщил об ошибке ($LASTEXITCODE)" }
  $one = "$Out\OppositeHearts_Setup.exe"; "установщик: $one, $([Math]::Round((Get-Item -LiteralPath $one).Length / 1MB, 1)) МБ, версия $((Get-Item -LiteralPath $one).VersionInfo.FileVersion.Trim())"
}
