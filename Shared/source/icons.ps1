param([string]$Preview)
<#
  Делает значки всех размеров для Windows, Android, iOS и веб-версии. Запускать в этой папке, если рисунки в Shared\assets\icon поменялись:
    powershell -ExecutionPolicy Bypass -File icons.ps1
  Исходные рисунки (2048 x 2048):
    icon_big.jpg    сердце во весь квадрат: iPhone, Windows, веб-версия
    icon_wide.jpg   то же с широкими полями: Android обрезает значок по кругу или другой форме
    icon_heart.jpg  одно сердце на зелёном фоне: из него получается прозрачное, для самых мелких значков и для Android
    icon_sky.jpg    одно небо: нижний слой значка Android
  Скрипт только уменьшает, вырезает и складывает эти рисунки, сам ничего не рисует.
#>
$ErrorActionPreference = 'Stop'; $d = Split-Path -Parent $MyInvocation.MyCommand.Path; $root = [IO.Path]::GetFullPath([IO.Path]::Combine($d, '..', '..')); $src = "$root\Shared\assets\icon"
Add-Type -AssemblyName System.Drawing
if (-not ('OhIcon' -as [type])) { Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Drawing2D; using System.Drawing.Imaging; using System.IO; using System.Runtime.InteropServices;
public static class OhIcon {
  static byte C(double v) { return (byte)Math.Max(0, Math.Min(255, Math.Round(v))); }
  static byte[] Get(Bitmap b) { var d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb); var p = new byte[d.Stride * b.Height]; Marshal.Copy(d.Scan0, p, 0, p.Length); b.UnlockBits(d); return p; }
  static void Put(Bitmap b, byte[] p) { var d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb); Marshal.Copy(p, 0, d.Scan0, p.Length); b.UnlockBits(d); }
  /* Убирает зелёный фон: чем зеленее точка, тем она прозрачнее, у края с цвета снимается зелёный отсвет. Возвращает сердце без пустых полей */
  public static Bitmap Cut(string file) {
    using (var o = new Bitmap(file)) { int w = o.Width, h = o.Height, x0 = w, y0 = h, x1 = 0, y1 = 0; var b = new Bitmap(w, h, PixelFormat.Format32bppArgb); using (var g = Graphics.FromImage(b)) g.DrawImage(o, new Rectangle(0, 0, w, h)); var p = Get(b);
      for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int i = (y * w + x) * 4; int bl = p[i], gr = p[i + 1], rd = p[i + 2], m = Math.Max(rd, bl), over = gr - m; double a = over <= 12 ? 1 : over >= 150 ? 0 : 1 - (over - 12) / 138.0;
        if (a <= 0.02) { p[i] = p[i + 1] = p[i + 2] = p[i + 3] = 0; continue; }
        if (a < 1) { double R = rd / a, G = (gr - 255 * (1 - a)) / a, B = bl / a; p[i] = C(B); p[i + 2] = C(R); p[i + 1] = C(Math.Min(G, Math.Max(R, B))); } else if (gr > m) p[i + 1] = (byte)m;
        p[i + 3] = C(a * 255); if (a > .3) { x0 = Math.Min(x0, x); x1 = Math.Max(x1, x); y0 = Math.Min(y0, y); y1 = Math.Max(y1, y); } }
      Put(b, p); var r = b.Clone(Rectangle.FromLTRB(x0, y0, x1 + 1, y1 + 1), PixelFormat.Format32bppArgb); b.Dispose(); return r; } }
  /* Одноцветный силуэт для значков в цвет обоев (Android 13 и новее): белая половина плотнее, синяя светлее */
  public static Bitmap Mono(Bitmap heart) { var r = new Bitmap(heart); var p = Get(r); int w = r.Width; for (int i = 0; i < p.Length; i += 4) { bool blue = p[i] > p[i + 2] + 24 || (i / 4) % w > w / 2; p[i + 3] = C(p[i + 3] * (blue ? .62 : 1)); p[i] = p[i + 1] = p[i + 2] = 255; } Put(r, p); return r; }
  /* Рисунок в квадрате size: cut сколько срезать с каждого края исходника, round радиус углов в долях стороны */
  public static Bitmap Tile(Bitmap pic, int size, double cut, double round) {
    var r = new Bitmap(size, size, PixelFormat.Format32bppArgb); float c = (float)(pic.Width * cut), s = pic.Width - 2 * c;
    using (var full = new Bitmap(size, size, PixelFormat.Format32bppArgb)) { using (var g = Fine(full)) using (var a = new ImageAttributes()) { a.SetWrapMode(WrapMode.TileFlipXY); g.DrawImage(pic, new Rectangle(0, 0, size, size), c, c, s, s, GraphicsUnit.Pixel, a); }
      using (var g = Fine(r)) { if (round <= 0) { g.DrawImage(full, new Rectangle(0, 0, size, size), 0, 0, size, size, GraphicsUnit.Pixel); return r; } float q = (float)(size * round * 2); using (var path = new GraphicsPath()) using (var t = new TextureBrush(full)) { path.AddArc(0, 0, q, q, 180, 90); path.AddArc(size - q, 0, q, q, 270, 90); path.AddArc(size - q, size - q, q, q, 0, 90); path.AddArc(0, size - q, q, q, 90, 90); path.CloseFigure(); g.PixelOffsetMode = PixelOffsetMode.Half; g.FillPath(t, path); } } }
    return r; }
  /* Одно сердце по центру прозрачного квадрата, wide ширина в долях стороны */
  public static Bitmap Alone(Bitmap heart, int size, double wide) { var r = new Bitmap(size, size, PixelFormat.Format32bppArgb); float w = (float)(size * wide), h = w * heart.Height / heart.Width; using (var g = Fine(r)) using (var a = new ImageAttributes()) { a.SetWrapMode(WrapMode.TileFlipXY); g.DrawImage(heart, new[] { new PointF((size - w) / 2, (size - h) / 2), new PointF((size + w) / 2, (size - h) / 2), new PointF((size - w) / 2, (size + h) / 2) }, new RectangleF(0, 0, heart.Width, heart.Height), GraphicsUnit.Pixel, a); } return r; }
  static Graphics Fine(Bitmap b) { var g = Graphics.FromImage(b); g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.PixelOffsetMode = PixelOffsetMode.HighQuality; g.SmoothingMode = SmoothingMode.HighQuality; g.CompositingQuality = CompositingQuality.HighQuality; return g; }
  /* solid: без прозрачности, как просят App Store и Google Play */
  public static void Save(Bitmap b, string file, bool solid) { Directory.CreateDirectory(Path.GetDirectoryName(file)); if (!solid) { b.Save(file, ImageFormat.Png); return; } using (var s = new Bitmap(b.Width, b.Height, PixelFormat.Format24bppRgb)) { using (var g = Graphics.FromImage(s)) g.DrawImage(b, new Rectangle(0, 0, b.Width, b.Height)); s.Save(file, ImageFormat.Png); } }
  /* Все размеры в одном файле .ico: до 128 точек обычным рисунком, 256 в PNG */
  public static void Ico(Bitmap[] all, string file) {
    var data = new byte[all.Length][]; for (int k = 0; k < all.Length; k++) { var b = all[k]; int n = b.Width; using (var m = new MemoryStream()) { if (n > 128) b.Save(m, ImageFormat.Png); else { var w = new BinaryWriter(m); var p = Get(b); int mask = ((n + 31) / 32) * 4; w.Write(40); w.Write(n); w.Write(n * 2); w.Write((short)1); w.Write((short)32); w.Write(0); w.Write(n * n * 4 + mask * n); w.Write(0); w.Write(0); w.Write(0); w.Write(0); for (int y = n - 1; y >= 0; y--) w.Write(p, y * n * 4, n * 4); for (int y = n - 1; y >= 0; y--) { var row = new byte[mask]; for (int x = 0; x < n; x++) if (p[(y * n + x) * 4 + 3] < 8) row[x / 8] |= (byte)(128 >> (x % 8)); w.Write(row); } w.Flush(); } data[k] = m.ToArray(); } }
    using (var f = File.Create(file)) { var w = new BinaryWriter(f); w.Write((short)0); w.Write((short)1); w.Write((short)all.Length); int at = 6 + 16 * all.Length; for (int k = 0; k < all.Length; k++) { int n = all[k].Width; w.Write((byte)(n > 255 ? 0 : n)); w.Write((byte)(n > 255 ? 0 : n)); w.Write((short)0); w.Write((short)1); w.Write((short)32); w.Write(data[k].Length); w.Write(at); at += data[k].Length; } foreach (var x in data) w.Write(x); } }
}
'@ }
$big = New-Object Drawing.Bitmap "$src\icon_big.jpg"; $wide = New-Object Drawing.Bitmap "$src\icon_wide.jpg"; $sky = New-Object Drawing.Bitmap "$src\icon_sky.jpg"; $heart = [OhIcon]::Cut("$src\icon_heart.jpg"); $mono = [OhIcon]::Mono($heart); $corner = .21
function Save-Tile($pic, [int]$size, [double]$cut, [double]$round, [string]$file, [bool]$solid = $false) { $b = [OhIcon]::Tile($pic, $size, $cut, $round); [OhIcon]::Save($b, $file, $solid); $b.Dispose() }
function Save-Heart($pic, [int]$size, [double]$w, [string]$file) { $b = [OhIcon]::Alone($pic, $size, $w); [OhIcon]::Save($b, $file, $false); $b.Dispose() }

# Общие: квадрат для магазинов и прозрачное сердце
Save-Tile $big 512 0 0 "$src\icon_512.png" $true; Save-Heart $heart 1024 .96 "$src\heart.png"
# Windows: от 40 точек сердце на фоне заката, мельче одно сердце, чтобы его было видно на панели задач
$ico = foreach ($n in 256, 128, 96, 72, 64, 48, 40) { [OhIcon]::Tile($big, $n, .045, $corner) }; $ico += foreach ($n in 36, 32, 30, 24, 20, 16) { [OhIcon]::Alone($heart, $n, 1) }
[OhIcon]::Ico([Drawing.Bitmap[]]$ico, "$root\Windows\source\icon.ico"); $ico | ForEach-Object { $_.Dispose() }; Save-Tile $big 232 .045 $corner "$root\Windows\source\wizard_small.png"
# iOS: один квадрат 1024 без прозрачности, углы скругляет сама система
Save-Tile $big 1024 0 0 "$root\iOS\OppositeHearts\Assets.xcassets\AppIcon.appiconset\icon_1024.png" $true
# Веб-версия
$w = "$d\pwa\icons"; Save-Heart $heart 32 1 "$w\icon_32.png"; Save-Tile $big 192 .045 $corner "$w\icon_192.png"; Save-Tile $big 512 .045 $corner "$w\icon_512.png"; Save-Tile $wide 512 0 0 "$w\mask_512.png" $true; Save-Tile $big 180 0 0 "$w\apple_180.png" $true
# Android: слои по 108 dp (небо, сердце и силуэт внутри безопасного круга) и готовый значок 48 dp для старых версий
foreach ($m in @(@('mdpi', 1), @('hdpi', 1.5), @('xhdpi', 2), @('xxhdpi', 3), @('xxxhdpi', 4))) {
  $r = "$root\Android\source\app\src\main\res\mipmap-$($m[0])"; $l = [int](108 * $m[1]); Save-Tile $sky $l 0 0 "$r\ic_launcher_back.png" $true; Save-Heart $heart $l .48 "$r\ic_launcher_front.png"; Save-Heart $mono $l .48 "$r\ic_launcher_mono.png"; Save-Tile $big ([int](48 * $m[1])) .045 $corner "$r\ic_launcher.png"
}
# Для проверки глазами: всё на одном листе
if ($Preview) {
  $c = New-Object Drawing.Bitmap 1500, 760; $g = [Drawing.Graphics]::FromImage($c); $g.Clear([Drawing.Color]::FromArgb(236, 238, 242)); $g.FillRectangle([Drawing.Brushes]::Black, 0, 380, 1500, 380); $g.InterpolationMode = 'NearestNeighbor'; $g.PixelOffsetMode = 'Half'
  foreach ($y in 10, 390) { $x = 10; foreach ($n in 256, 128, 96, 64, 48, 32, 24, 16) { $i = New-Object Drawing.Icon "$root\Windows\source\icon.ico", $n, $n; $b = $i.ToBitmap(); $g.DrawImage($b, $x, $y, $b.Width, $b.Height); $x += $b.Width + 14; $b.Dispose(); $i.Dispose() }
    $x = 10; foreach ($n in 32, 24, 16) { $i = New-Object Drawing.Icon "$root\Windows\source\icon.ico", $n, $n; $b = $i.ToBitmap(); $g.DrawImage($b, (New-Object Drawing.Rectangle $x, ($y + 266), 96, 96)); $x += 106; $b.Dispose(); $i.Dispose() }
    $r = "$root\Android\source\app\src\main\res\mipmap-xxhdpi"; $k = 0; $g.SmoothingMode = 'HighQuality'; foreach ($shape in 'circle', 'squircle') { $b = New-Object Drawing.Bitmap 324, 324; $q = [Drawing.Graphics]::FromImage($b); foreach ($f in 'back', 'front') { $p = [Drawing.Image]::FromFile("$r\ic_launcher_$f.png"); $q.DrawImage($p, 0, 0, 324, 324); $p.Dispose() }; $q.Dispose(); $t = New-Object Drawing.TextureBrush $b; $t.TranslateTransform((820 + $k * 230 - 54), ($y - 54)); $path = New-Object Drawing.Drawing2D.GraphicsPath; if ($shape -eq 'circle') { $path.AddEllipse(820, $y, 216, 216) } else { $z = 110; $X0 = 1050; $path.AddArc($X0, $y, $z, $z, 180, 90); $path.AddArc($X0 + 216 - $z, $y, $z, $z, 270, 90); $path.AddArc($X0 + 216 - $z, $y + 216 - $z, $z, $z, 0, 90); $path.AddArc($X0, $y + 216 - $z, $z, $z, 90, 90); $path.CloseFigure() }; $g.FillPath($t, $path); $t.Dispose(); $b.Dispose(); $k++ }
    $p = [Drawing.Image]::FromFile("$r\ic_launcher_mono.png"); $g.FillEllipse([Drawing.Brushes]::SteelBlue, 1280, $y, 200, 200); $g.DrawImage($p, (New-Object Drawing.Rectangle 1230, ($y - 50), 300, 300)); $p.Dispose(); $p = [Drawing.Image]::FromFile("$w\apple_180.png"); $g.DrawImage($p, 640, ($y + 180), 150, 150); $p.Dispose(); $p = [Drawing.Image]::FromFile("$w\mask_512.png"); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($p, 480, ($y + 180), 150, 150); $p.Dispose(); $g.InterpolationMode = 'NearestNeighbor' }
  $g.Dispose(); $c.Save($Preview); $c.Dispose()
}
$big, $wide, $sky, $heart, $mono | ForEach-Object { $_.Dispose() }; 'значки готовы'
