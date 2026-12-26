param([string]$Name = 'index.html', [string]$Pwa, [string]$Site, [switch]$Test, [string]$Pre, [string]$Inject)
<#
  Собирает страницу игры из исходников. Запускать в этой папке:
    powershell -ExecutionPolicy Bypass -File build.ps1                     ->  ..\game\index.html, общая для Windows, Android и iOS
    powershell -ExecutionPolicy Bypass -File build.ps1 -Pwa ..\..\iOS\PWA  ->  то же самое и версия для установки из браузера
  Рисунки лежат в ..\game\art и берутся как есть: сборка их не читает и не сжимает.
  -Site https://адрес/ вписывает в неё адрес сайта: по нему мессенджеры показывают картинку и название рядом со ссылкой.
  -Test добавляет проверки из папки tests, такая страница нужна только для испытаний.
#>
$ErrorActionPreference = 'Stop'; $d = Split-Path -Parent $MyInvocation.MyCommand.Path; $utf = New-Object Text.UTF8Encoding $false; $game = [IO.Path]::GetFullPath("$d\..\game")
function Read-Src([string]$n) { [IO.File]::ReadAllText("$d\$n", $utf).Replace("`r`n", "`n") }
$ver = (Read-Src 'version.txt').Trim(); $h = Read-Src 'shell.html'
$apps = (Read-Src 'apps.js').Replace('/*VERSION*/', $ver)
$art = (Read-Src 'pics.js').Replace('/*MANIFEST*/', (Read-Src 'sprites.txt').Trim())
$eng = (Read-Src 'engine.js').Replace('/*SOUND*/', (Read-Src 'sound.js').Trim() + "`n")
$ui = (Read-Src 'ui.js').Replace('/*ROAD*/', (Read-Src 'road.js').Trim() + "`n").Replace('/*MOVE*/', (Read-Src 'move.js').Trim() + "`n").Replace('/*OLD*/', (Read-Src 'old.txt').Trim())
$story = ('s1', 's2', 'sA', 'sB', 'sV', 'sG', 'sD', 'sE' | ForEach-Object { (Read-Src "story\$_.txt").Trim() }) -join "`n`n"
foreach ($l in (Read-Src 'paths.txt').Trim().Split("`n")) { $a, $b = $l.Trim().Split(' '); $ui = $ui.Replace('/*' + $a.ToUpper() + '*/', $b) }
$h = $h.Replace('/*LOGOA*/', (Read-Src 'logo_a.txt')).Replace('/*LOGOB*/', (Read-Src 'logo_b.txt'))
foreach ($p in @(@('/*STORY*/', $story), @('/*APPS*/', $apps.Trim()), @('/*ART*/', $art.Trim()), @('/*ENGINE*/', $eng.Trim()), @('/*UI*/', $ui.Trim()))) { $h = $h.Replace($p[0], $p[1]) }
# Короткую запись inset знают движки страниц с 2021 года. На телефоне, где движок старше, без неё пропадает весь экран, поэтому здесь она раскрывается в четыре свойства
$h = [regex]::Replace($h, '(?<=[{;\s`])inset:([^;}!`]+)', { param($m) $v = @($m.Groups[1].Value.Trim() -split '\s+'); $i = @(@(0, 0, 0, 0), @(0, 1, 0, 1), @(0, 1, 2, 1), @(0, 1, 2, 3))[$v.Count - 1]; "top:$($v[$i[0]]);right:$($v[$i[1]]);bottom:$($v[$i[2]]);left:$($v[$i[3]])" })
# Функции min, max и clamp знают движки с 2020 года. Для более старых за каждым таким правилом ставится его копия с простыми значениями, подходящими телефону.
# Записать простое значение перед основным мало: если внутри есть var(), старый движок принимает строку, а потом сбрасывает свойство
function Get-Plain([string]$v) {
  $m = [regex]::Match($v, '(?<![-\w])(min|max|clamp)\('); if (-not $m.Success) { return $v }
  $i = $m.Index + $m.Length; $deep = 1; $part = ''; $parts = @()
  while ($deep) { $c = $v[$i++]; if ($c -eq '(') { $deep++ } elseif ($c -eq ')') { $deep-- }; if ($deep -eq 0 -or ($deep -eq 1 -and $c -eq ',')) { $parts += $part.Trim(); $part = '' } else { $part += $c } }
  $x = switch ($m.Groups[1].Value) { 'max' { $parts[0] } 'clamp' { $parts[0] } 'min' { (@($parts -match '%') + @($parts -match 'vh') + @($parts -match 'vw') + $parts)[0] } }
  $x = Get-Plain $x; if ($x -match ' [-+*/] ' -and $x -notmatch '^calc\(') { $x = "calc($x)" }
  Get-Plain ($v.Substring(0, $m.Index) + $x + $v.Substring($i))
}
$a = $h.IndexOf('<style>'); $b = $h.IndexOf('</style>')
$h = $h.Substring(0, $a) + [regex]::Replace($h.Substring($a, $b - $a), '([^{}]+)\{([^{}]*)\}', {
  param($m); $plain = @([regex]::Matches($m.Groups[2].Value, '(?:^|;)\s*([-a-z]+):([^;]*(?<![-\w])(?:min|max|clamp)\([^;]*)') | ForEach-Object { "$($_.Groups[1].Value):$(Get-Plain $_.Groups[2].Value)" })
  if (-not $plain.Count) { return $m.Value }; $sel = ($m.Groups[1].Value -replace '(?s)/\*.*?\*/|^.*<style>', '').Trim()
  "$($m.Value)`n@supports not (width:min(1px,2px)){${sel}{$($plain -join ';')}}" }) + $h.Substring($b)
if ($Pre) { $h = $h.Replace("</title>`n", "</title>`n$Pre`n") }
if ($Test) { $h = $h.Replace('</body>', "<script>`n" + (Read-Src 'tests\testkit.js') + "</script>`n</body>") }
if ($Inject) { $h = $h.Replace('</body>', "$Inject`n</body>") }

# Список рисунков: сначала меню, потом персонажи, потом сцены в порядке истории
$rank = @{}; $r = 0
foreach ($m in [regex]::Matches($story, '(?m)^@bg (\S+)(?: (\S+))?|^@@cg (\w+)')) { $k = if ($m.Groups[3].Success) { 'cg_' + $m.Groups[3].Value } else { $m.Groups[1].Value + $(if ($m.Groups[2].Success) { '_' + $m.Groups[2].Value.Replace(',', '_') }) }; if (-not $rank.ContainsKey($k)) { $rank[$k] = $r++ } }
$place = { param($n) if ($n -like '?_menu*') { 0 } elseif ($n -notmatch '^[stm]_') { 1 } else { $k = $n.Substring(2) -replace '_tall$', ''; if ($rank.ContainsKey($k)) { 10 + $rank[$k] } else { 9000 } } }
$pics = @(Get-ChildItem -LiteralPath "$game\art" -File | Sort-Object @{ e = { & $place $_.BaseName } }, @{ e = { $_.BaseName -replace '^[stm]_', '' } }, @{ e = { $_.BaseName -notlike 't_*' } })
$dup = $pics | Group-Object BaseName | Where-Object Count -gt 1; if ($dup) { throw "Два рисунка с одним именем: $($dup.Name -join ' ')" }
function Write-Page([string]$to, [scriptblock]$path, [string]$head, [string]$tail) {
  $list = '<script>window.PICFILES={' + (($pics | ForEach-Object { "'$($_.BaseName)':'$(& $path $_)'" }) -join ',') + '};</script>'
  $t = $h.Replace("</title>`n", "</title>`n$head").Replace('<!--PICS-->', $list).Replace('<!--MORE-->', $tail); [IO.File]::WriteAllText($to, $t, $utf)
}
Write-Page "$game\$Name" { param($f) "art/$($f.Name)" } '' ''
"игра: рисунков $($pics.Count), $([Math]::Round(($pics | Measure-Object Length -Sum).Sum / 1MB, 1)) МБ, страница $Name $([Math]::Round((Get-Item "$game\$Name").Length / 1KB)) КБ, версия $ver"

if ($Pwa) {
  # Версия для установки из браузера: та же страница, но у каждого рисунка в адресе есть отпечаток содержимого. По нему видно, что скачано, а при обновлении докачивается только изменённое
  $Pwa = [IO.Path]::GetFullPath([IO.Path]::Combine((Get-Location).ProviderPath, $Pwa)); New-Item -ItemType Directory -Force "$Pwa\art", "$Pwa\icons" | Out-Null
  $sha = [Security.Cryptography.SHA256]::Create(); $mark = @{}; $sizes = @()
  function Get-Mark([byte[]]$b) { ([BitConverter]::ToString($sha.ComputeHash($b), 0, 4)).Replace('-', '').ToLower() }
  foreach ($f in $pics) {
    $s = [IO.File]::OpenRead($f.FullName); $mark[$f.Name] = ([BitConverter]::ToString($sha.ComputeHash($s), 0, 4)).Replace('-', '').ToLower(); $s.Dispose(); $sizes += "'art/$($f.Name)?$($mark[$f.Name])':$($f.Length)"
    $to = "$Pwa\art\$($f.Name)"; if (-not (Test-Path -LiteralPath $to) -or (Get-Item -LiteralPath $to).Length -ne $f.Length -or (Get-Item -LiteralPath $to).LastWriteTimeUtc -ne $f.LastWriteTimeUtc) { Copy-Item -LiteralPath $f.FullName $to }
  }
  $names = @($pics | ForEach-Object Name); Get-ChildItem -LiteralPath "$Pwa\art" -File | Where-Object { $names -notcontains $_.Name } | Remove-Item
  Get-ChildItem -LiteralPath "$d\pwa\icons" -File | ForEach-Object { Copy-Item -LiteralPath $_.FullName "$Pwa\icons\$($_.Name)" }
  $files = '{' + ($sizes -join ',') + '}'; Write-Page "$Pwa\index.html" { param($f) "art/$($f.Name)?$($mark[$f.Name])" } ((Read-Src 'pwa\head.html').Replace("<!--SITE-->`n", $(if ($Site) { "<meta property=`"og:url`" content=`"$Site`">`n<meta property=`"og:image`" content=`"${Site}icons/shot_wide.jpg`">`n" } else { '' }))) "<script>`n$((Read-Src 'pwa\pwa.js').Replace('/*FILES*/{}', $files).Trim())`n</script>"
  Copy-Item -LiteralPath "$d\pwa\manifest.webmanifest" "$Pwa\manifest.webmanifest"
  # Страница и значки: их список с отпечатками лежит в sw.js, поэтому любое изменение браузер замечает сам
  $shell = @('index.html', 'manifest.webmanifest') + @(Get-ChildItem -LiteralPath "$Pwa\icons" -File | Where-Object { $_.Name -notlike 'start_*' -and $_.Name -notlike 'shot_*' } | ForEach-Object { "icons/$($_.Name)" })
  $id = Get-Mark ($utf.GetBytes((($shell | ForEach-Object { $_ + (Get-Mark ([IO.File]::ReadAllBytes("$Pwa\$($_.Replace('/', '\'))"))) }) -join ' ')))
  [IO.File]::WriteAllText("$Pwa\sw.js", (Read-Src 'pwa\sw.js').Replace('/*ID*/', $id).Replace('/*SHELL*/', (($shell | ForEach-Object { "'$_'" }) -join ', ')).Replace('/*FILES*/{}', $files), $utf); [IO.File]::WriteAllText("$Pwa\.nojekyll", '', $utf)
  "для браузера: $Pwa, отпечаток $id"
}
