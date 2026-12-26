// OPPOSITE HEARTS: окно игры для Windows.
// Показывает общую для всех платформ страницу игры (index.html и папку art). Рисует её движок Microsoft Edge WebView2, который уже есть в Windows 10 и 11.
// Установленная игра берёт страницу из папки game рядом с программой. В переносной версии страница и рисунки приклеены к концу exe и раскладываются при первом запуске.
// Дополнительных библиотек нет: движок вызывается напрямую через COM. Интернет не нужен.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("OPPOSITE HEARTS")]
[assembly: AssemblyProduct("OPPOSITE HEARTS")]
[assembly: AssemblyDescription("Оппозитные чувства. Визуальная новелла")]
[assembly: AssemblyVersion("0.0.0.0")] // номер подставляет build.ps1 из Shared\source\version.txt
[assembly: AssemblyFileVersion("0.0.0.0")]

namespace OppositeHearts
{
    // ---------- Описание движка WebView2. Порядок методов важен: он повторяет порядок в самом движке ----------
    [StructLayout(LayoutKind.Sequential)]
    struct RECT { public int L, T, R, B; }

    [ComImport, Guid("b96d755e-0319-4e92-a296-23436f46a1fc"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IEnvironment { void CreateController(IntPtr window, IControllerHandler done); }

    [ComImport, Guid("4e8a3389-c9d8-4bd2-b6b5-124fee6cc14d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IEnvironmentHandler { [PreserveSig] int Invoke(int error, IEnvironment environment); }

    [ComImport, Guid("6c4819f3-c9b7-4260-8127-c9f5bde7f68c"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IControllerHandler { [PreserveSig] int Invoke(int error, IController controller); }

    [ComImport, Guid("4d00c0d1-9434-4eb6-8078-8697a560334f"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IController
    {
        [return: MarshalAs(UnmanagedType.Bool)] bool GetIsVisible();
        void SetIsVisible([MarshalAs(UnmanagedType.Bool)] bool v);
        RECT GetBounds();
        void SetBounds(RECT r);
        double GetZoom();
        void SetZoom(double z);
        void AddZoomChanged(IntPtr h, out long token);
        void RemoveZoomChanged(long token);
        void SetBoundsAndZoom(RECT r, double z);
        void MoveFocus(int reason);
        void AddMoveFocusRequested(IntPtr h, out long token);
        void RemoveMoveFocusRequested(long token);
        void AddGotFocus(IntPtr h, out long token);
        void RemoveGotFocus(long token);
        void AddLostFocus(IntPtr h, out long token);
        void RemoveLostFocus(long token);
        void AddAcceleratorKey(IntPtr h, out long token);
        void RemoveAcceleratorKey(long token);
        IntPtr GetParentWindow();
        void SetParentWindow(IntPtr w);
        void NotifyParentWindowPositionChanged();
        void Close();
        IWebView GetWebView();
    }

    [ComImport, Guid("76eceacb-0462-4d94-ac83-423a6793775e"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IWebView
    {
        ISettings GetSettings();
        [return: MarshalAs(UnmanagedType.LPWStr)] string GetSource();
        void Navigate([MarshalAs(UnmanagedType.LPWStr)] string uri);
        void NavigateToString([MarshalAs(UnmanagedType.LPWStr)] string html);
        void AddNavigationStarting(IntPtr h, out long token);
        void RemoveNavigationStarting(long token);
        void AddContentLoading(IntPtr h, out long token);
        void RemoveContentLoading(long token);
        void AddSourceChanged(IntPtr h, out long token);
        void RemoveSourceChanged(long token);
        void AddHistoryChanged(IntPtr h, out long token);
        void RemoveHistoryChanged(long token);
        void AddNavigationCompleted(IntPtr h, out long token);
        void RemoveNavigationCompleted(long token);
        void AddFrameNavigationStarting(IntPtr h, out long token);
        void RemoveFrameNavigationStarting(long token);
        void AddFrameNavigationCompleted(IntPtr h, out long token);
        void RemoveFrameNavigationCompleted(long token);
        void AddScriptDialogOpening(IntPtr h, out long token);
        void RemoveScriptDialogOpening(long token);
        void AddPermissionRequested(IntPtr h, out long token);
        void RemovePermissionRequested(long token);
        void AddProcessFailed(IProcessFailedHandler h, out long token);
        void RemoveProcessFailed(long token);
        void AddStartupScript([MarshalAs(UnmanagedType.LPWStr)] string js, IScriptHandler h);
        void RemoveStartupScript([MarshalAs(UnmanagedType.LPWStr)] string id);
        void ExecuteScript([MarshalAs(UnmanagedType.LPWStr)] string js, IntPtr h);
        void CapturePreview(int format, IntPtr stream, IntPtr h);
        void Reload();
        void PostJson([MarshalAs(UnmanagedType.LPWStr)] string json);
        void PostString([MarshalAs(UnmanagedType.LPWStr)] string s);
        void AddWebMessageReceived(IMessageHandler h, out long token);
        void RemoveWebMessageReceived(long token);
    }

    [ComImport, Guid("57213f19-00e6-49fa-8e07-898ea01ecbd2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMessageHandler { [PreserveSig] int Invoke(IntPtr sender, IMessage message); }

    [ComImport, Guid("0f99a40c-e962-4207-9e92-e3d542eff849"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMessage
    {
        [return: MarshalAs(UnmanagedType.LPWStr)] string GetSource();
        [return: MarshalAs(UnmanagedType.LPWStr)] string GetJson();
        [return: MarshalAs(UnmanagedType.LPWStr)] string GetText();
    }

    [ComImport, Guid("b99369f3-9b11-47b5-bc6f-8e7895fcea17"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IScriptHandler { [PreserveSig] int Invoke(int error, [MarshalAs(UnmanagedType.LPWStr)] string id); }

    [ComImport, Guid("79e0aea4-990b-42d9-aa1d-0fcc2e5bc7f1"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IProcessFailedHandler { [PreserveSig] int Invoke(IntPtr sender, IntPtr args); }

    [ComImport, Guid("e562e4f0-d7fa-43ac-8d71-c05150499f00"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface ISettings
    {
        int GetScripts(); void SetScripts(int v);
        int GetMessages(); void SetMessages(int v);
        int GetDialogs(); void SetDialogs(int v);
        int GetStatusBar(); void SetStatusBar(int v);
        int GetDevTools(); void SetDevTools(int v);
        int GetContextMenus(); void SetContextMenus(int v);
        int GetHostObjects(); void SetHostObjects(int v);
        int GetZoomControl(); void SetZoomControl(int v);
        int GetErrorPage(); void SetErrorPage(int v);
    }

    // Те же настройки новой версии: отсюда нужны только клавиши браузера (F5, Ctrl+P и другие)
    [ComImport, Guid("fdb5ab74-af33-4854-84f0-0a631deb5eba"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface ISettings3
    {
        int S1(); void S2(int v); int S3(); void S4(int v); int S5(); void S6(int v); int S7(); void S8(int v); int S9(); void S10(int v);
        int S11(); void S12(int v); int S13(); void S14(int v); int S15(); void S16(int v); int S17(); void S18(int v);
        [return: MarshalAs(UnmanagedType.LPWStr)] string GetUserAgent(); void SetUserAgent([MarshalAs(UnmanagedType.LPWStr)] string v);
        int GetBrowserKeys(); void SetBrowserKeys(int v);
    }

    sealed class EnvironmentHandler : IEnvironmentHandler
    {
        readonly Action<int, IEnvironment> act; public EnvironmentHandler(Action<int, IEnvironment> a) { act = a; }
        public int Invoke(int error, IEnvironment e) { act(error, e); return 0; }
    }
    sealed class ControllerHandler : IControllerHandler
    {
        readonly Action<int, IController> act; public ControllerHandler(Action<int, IController> a) { act = a; }
        public int Invoke(int error, IController c) { act(error, c); return 0; }
    }
    sealed class MessageHandler : IMessageHandler
    {
        readonly Action<string> act; public MessageHandler(Action<string> a) { act = a; }
        public int Invoke(IntPtr sender, IMessage m) { string s = null; try { s = m.GetText(); } catch (Exception) { } if (s != null) act(s); return 0; }
    }
    sealed class ScriptHandler : IScriptHandler
    {
        readonly Action<string> act; public ScriptHandler(Action<string> a) { act = a; }
        public int Invoke(int error, string id) { act(error < 0 ? null : id); return 0; }
    }
    sealed class ProcessFailedHandler : IProcessFailedHandler
    {
        [UnmanagedFunctionPointer(CallingConvention.StdCall)] delegate int GetKind(IntPtr self, out int kind);
        readonly Action<int> act; public ProcessFailedHandler(Action<int> a) { act = a; }
        public int Invoke(IntPtr sender, IntPtr args)
        {
            int kind = -1; try { var f = (GetKind)Marshal.GetDelegateForFunctionPointer(Marshal.ReadIntPtr(Marshal.ReadIntPtr(args), 3 * IntPtr.Size), typeof(GetKind)); f(args, out kind); } catch (Exception) { }
            act(kind); return 0;
        }
    }

    static class Native
    {
        [DllImport("kernel32", CharSet = CharSet.Unicode, SetLastError = true)] public static extern IntPtr LoadLibraryEx(string file, IntPtr zero, uint flags);
        [DllImport("kernel32", CharSet = CharSet.Ansi, BestFitMapping = false)] public static extern IntPtr GetProcAddress(IntPtr module, string name);
        [DllImport("user32", CharSet = CharSet.Unicode)] public static extern int RegisterWindowMessage(string name);
        [DllImport("user32")] public static extern bool PostMessage(IntPtr window, int msg, IntPtr w, IntPtr l);
        [DllImport("kernel32")] public static extern bool TerminateProcess(IntPtr process, uint code);
        [DllImport("kernel32")] public static extern uint SetThreadExecutionState(uint flags);
        [DllImport("user32")] public static extern bool AllowSetForegroundWindow(int process);
        [DllImport("user32")] public static extern bool SetForegroundWindow(IntPtr window);
        [DllImport("dwmapi")] public static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);
        [DllImport("shell32", CharSet = CharSet.Unicode)] public static extern int SetCurrentProcessExplicitAppUserModelID(string id);
        [UnmanagedFunctionPointer(CallingConvention.StdCall)]
        public delegate int CreateEnvironment([MarshalAs(UnmanagedType.I1)] bool reuse, int runtimeType, [MarshalAs(UnmanagedType.LPWStr)] string dataFolder, IntPtr options, IEnvironmentHandler done);
    }

    // ---------- Поиск движка ----------
    static class Engine
    {
        const string Id = @"SOFTWARE\Microsoft\EdgeUpdate\ClientState\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
        public static string Find()
        {
            string cpu = Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE") ?? "", arch = cpu == "ARM64" ? "arm64" : Environment.Is64BitProcess ? "x64" : "x86";
            var folders = new List<string>();
            foreach (RegistryHive hive in new[] { RegistryHive.LocalMachine, RegistryHive.CurrentUser })
                try { using (RegistryKey root = RegistryKey.OpenBaseKey(hive, RegistryView.Registry32)) using (RegistryKey k = root.OpenSubKey(Id)) { string p = k == null ? null : k.GetValue("EBWebView") as string; if (!string.IsNullOrEmpty(p)) folders.Add(p); } } catch (Exception) { }
            foreach (Environment.SpecialFolder f in new[] { Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.LocalApplicationData })
                try
                {
                    string app = Path.Combine(Environment.GetFolderPath(f), @"Microsoft\EdgeWebView\Application"); if (!Directory.Exists(app)) continue;
                    var found = new List<KeyValuePair<Version, string>>(); foreach (string d in Directory.GetDirectories(app)) { Version v; if (Version.TryParse(Path.GetFileName(d), out v)) found.Add(new KeyValuePair<Version, string>(v, d)); }
                    found.Sort((a, b) => b.Key.CompareTo(a.Key)); foreach (var p in found) folders.Add(p.Value);
                }
                catch (Exception) { }
            foreach (string f in folders) { string dll = Path.Combine(f, "EBWebView", arch, "EmbeddedBrowserWebView.dll"); if (File.Exists(dll)) return dll; }
            return null;
        }
        public static bool Start(string dll, string dataFolder, Action<int, IEnvironment> done)
        {
            IntPtr m = Native.LoadLibraryEx(dll, IntPtr.Zero, 8); if (m == IntPtr.Zero) return false;
            IntPtr p = Native.GetProcAddress(m, "CreateWebViewEnvironmentWithOptionsInternal"); if (p == IntPtr.Zero) return false;
            var create = (Native.CreateEnvironment)Marshal.GetDelegateForFunctionPointer(p, typeof(Native.CreateEnvironment));
            keep = new EnvironmentHandler(done); return create(true, 0, dataFolder, IntPtr.Zero, keep) >= 0;
        }
        static EnvironmentHandler keep;
    }

    // ---------- Сохранения ----------
    // Каждый ключ игры лежит отдельным файлом: oh22_auto.json, oh22_s1.json и так далее. Пишутся они в стороне от окна. Новый файл сначала записывается целиком и только потом встаёт на место старого,
    // а старый остаётся рядом с окончанием .bak. Поэтому выключенный посреди записи компьютер прохождение не испортит
    static class Saves
    {
        static readonly Regex Key = new Regex(@"^oh22_\w{1,40}$"); static readonly UTF8Encoding Utf = new UTF8Encoding(false);
        static readonly Dictionary<string, string> now = new Dictionary<string, string>(), todo = new Dictionary<string, string>(); static readonly AutoResetEvent bell = new AutoResetEvent(false), rest = new AutoResetEvent(false);
        static string folder; static bool writing; public static event Action<string> Trouble;

        public static void Open(string to)
        {
            folder = to; Directory.CreateDirectory(folder); var keys = new HashSet<string>();
            foreach (string f in Directory.GetFiles(folder, "oh22_*.json*")) { string k = Path.GetFileName(f); k = k.Substring(0, k.IndexOf(".json", StringComparison.Ordinal)); if (Key.IsMatch(k) && !f.EndsWith(".tmp", StringComparison.OrdinalIgnoreCase)) keys.Add(k); }
            foreach (string k in keys) { string t = Read(Name(k)) ?? Read(Name(k) + ".bak"); if (t != null) now[k] = t; }
            new Thread(Work) { IsBackground = true, Name = "Saves" }.Start();
        }
        static string Name(string key) { return Path.Combine(folder, key + ".json"); }
        static string Read(string file) { try { if (!File.Exists(file)) return null; string t = File.ReadAllText(file, Utf); return Whole(t) ? t : null; } catch (Exception) { return null; } }
        /* Целый ли это JSON: закрыты все скобки и кавычки, нет пустот после внезапного выключения */
        static bool Whole(string t)
        {
            int deep = 0; bool text = false; if (t.Length == 0) return false;
            for (int i = 0; i < t.Length; i++) { char c = t[i]; if (c == 0) return false; if (text) { if (c == '\\') i++; else if (c == '"') text = false; } else if (c == '"') text = true; else if (c == '{' || c == '[') deep++; else if (c == '}' || c == ']') deep--; }
            return deep == 0 && !text;
        }
        public static void Put(string key, string text) { if (!Key.IsMatch(key)) return; lock (todo) { if (text == null) now.Remove(key); else now[key] = text; todo[key] = text; } bell.Set(); }
        public static int Count { get { lock (todo) return now.Count; } }
        static void Work()
        {
            for (int bad = 0; ; )
            {
                var l = new List<KeyValuePair<string, string>>(); lock (todo) { l.AddRange(todo); todo.Clear(); writing = l.Count > 0; } if (l.Count == 0) { rest.Set(); bell.WaitOne(); continue; }
                foreach (var p in l)
                    try { Write(Name(p.Key), p.Value); bad = 0; }
                    catch (Exception e) { lock (todo) if (!todo.ContainsKey(p.Key)) todo[p.Key] = p.Value; if (++bad == 20 && Trouble != null) Trouble(e.Message); Thread.Sleep(Math.Min(2000, 100 * bad)); }
            }
        }
        static void Write(string file, string text)
        {
            string tmp = file + ".tmp", bak = file + ".bak"; if (text == null) { File.Delete(file); File.Delete(bak); return; }
            using (var o = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None, 1 << 16)) { byte[] b = Utf.GetBytes(text); o.Write(b, 0, b.Length); o.Flush(true); }
            if (!File.Exists(file)) { File.Move(tmp, file); return; } try { File.Replace(tmp, file, bak, true); } catch (IOException) { File.Copy(file, bak, true); File.Delete(file); File.Move(tmp, file); } /* на флешке с FAT замена в одно действие не всегда работает */
        }
        /* Дождаться, пока всё записано */
        public static void Flush(int ms) { for (var t = Stopwatch.StartNew(); t.ElapsedMilliseconds < ms; ) { lock (todo) if (todo.Count == 0 && !writing) return; bell.Set(); rest.WaitOne(50); } }
        /* То, что страница получает перед запуском: все сохранения и пометка, что надо продолжить с того же места */
        public static string Script(bool resume)
        {
            var b = new StringBuilder("window.OHDATA={"); lock (todo) foreach (var p in now) { if (b[b.Length - 1] != '{') b.Append(','); Quote(b, p.Key); b.Append(':'); Quote(b, p.Value); }
            return b.Append("};window.OHMORE={").Append(resume ? "resume:1" : "").Append("};").ToString();
        }
        public static StringBuilder Quote(StringBuilder b, string s)
        {
            b.Append('"'); foreach (char c in s) if (c == '"' || c == '\\') b.Append('\\').Append(c); else if (c < 32 || c == '<' || c == '\u2028' || c == '\u2029') b.Append("\\u").Append(((int)c).ToString("x4")); else b.Append(c); return b.Append('"');
        }
    }

    // ---------- Заставка: название игры, пока движок загружается ----------
    sealed class Splash : Control
    {
        const string Usual = "Загрузка…"; readonly Image pic, logo; Bitmap ready; string text = Usual; readonly System.Windows.Forms.Timer tick = new System.Windows.Forms.Timer { Interval = 120 };
        public Splash(Image p, Image l)
        {
            pic = p; logo = l; SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw | ControlStyles.Opaque, true);
            tick.Tick += delegate { int n = Program.Percent; string s = n < 0 || n > 99 ? Usual : "Первый запуск, раскладываю рисунки: " + n + "%"; if (s != text) { text = s; Invalidate(); } }; tick.Start();
        }
        protected override void OnVisibleChanged(EventArgs e) { base.OnVisibleChanged(e); if (Visible) tick.Start(); else tick.Stop(); }
        /* Картинка с названием растягивается под окно один раз, дальше меняется только строчка */
        void Stretch(int w, int h)
        {
            if (ready != null) ready.Dispose(); ready = new Bitmap(w, h, System.Drawing.Imaging.PixelFormat.Format32bppPArgb); float k = Math.Max((float)w / pic.Width, (float)h / pic.Height), pw = pic.Width * k, ph = pic.Height * k;
            using (Graphics g = Graphics.FromImage(ready))
            {
                g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.PixelOffsetMode = PixelOffsetMode.HighQuality; g.DrawImage(pic, (w - pw) / 2, (h - ph) / 2, pw, ph); if (logo == null) return;
                float dpi = 1; using (Graphics own = CreateGraphics()) dpi = own.DpiX / 96;
                /* Там же и такой же, как в меню игры, поэтому меню продолжает заставку без скачка. У logo.png поля по 80 точек, само название 1520 */
                float size = Math.Min(820 * dpi, Math.Min(w * .8f, h * .76f)) / 1520; g.DrawImage(logo, (w - logo.Width * size) / 2, h * .036f - 80 * size, logo.Width * size, logo.Height * size);
            }
        }
        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics; int w = ClientSize.Width, h = ClientSize.Height; g.Clear(GameWindow.Night); if (pic == null || w < 1 || h < 1) return;
            if (ready == null || ready.Width != w || ready.Height != h) Stretch(w, h); g.DrawImage(ready, new Rectangle(0, 0, w, h), 0, 0, w, h, GraphicsUnit.Pixel);
            using (var font = new Font("Segoe UI", Math.Max(13, h * .024f), GraphicsUnit.Pixel)) using (var mid = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center }) using (var light = new SolidBrush(Color.FromArgb(214, 216, 240)))
            { g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.AntiAliasGridFit; g.DrawString(text, font, light, new RectangleF(0, h * .86f, w, h * .08f), mid); }
        }
    }

    // ---------- Окно игры ----------
    sealed class GameWindow : Form
    {
        public static readonly Color Night = Color.FromArgb(10, 11, 28);
        readonly string profile, state; readonly Splash splash; readonly System.Windows.Forms.Timer limit = new System.Windows.Forms.Timer();
        IController controller; IWebView view; ControllerHandler onController; MessageHandler onMessage; ProcessFailedHandler onFailed; ScriptHandler onScript;
        bool full, turning, closing, again; Rectangle normal; bool maximized; string page, script; readonly List<DateTime> falls = new List<DateTime>();

        public GameWindow(string profileFolder, string stateFile, bool forceWindow)
        {
            profile = profileFolder; state = stateFile;
            Text = Program.Title; BackColor = Night; AutoScaleMode = AutoScaleMode.None; KeyPreview = true; MinimumSize = new Size(480, 360); StartPosition = FormStartPosition.Manual;
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch (Exception) { }
            splash = new Splash(Program.Picture("splash.jpg"), Program.Picture("logo.png")) { Dock = DockStyle.Fill }; Controls.Add(splash);
            Rectangle area = Screen.FromPoint(Cursor.Position).WorkingArea; int w = Math.Min(area.Width * 8 / 10, area.Height * 8 / 10 * 16 / 9), h = w * 9 / 16;
            normal = new Rectangle(area.X + (area.Width - w) / 2, area.Y + (area.Height - h) / 2, w, h); bool startFull = true; ReadState(ref startFull);
            Bounds = normal; if (startFull && !forceWindow) SetFull(true); else if (maximized) WindowState = FormWindowState.Maximized;
            limit.Interval = 40000; limit.Tick += delegate { limit.Stop(); ShowPage(); };
            Saves.Trouble += m => Later(() => MessageBox.Show(this, "Игра не может записать сохранение. Проверьте, есть ли место на диске и не защищена ли папка от записи:\n" + Program.SavesFolder + "\n\n" + m, Text, MessageBoxButtons.OK, MessageBoxIcon.Warning));
        }
        void Later(Action a) { try { BeginInvoke(a); } catch (InvalidOperationException) { } }

        /* Состояние окна: во весь экран или нет, место и размер */
        void ReadState(ref bool startFull)
        {
            try
            {
                string[] p = File.ReadAllText(state).Split(' '); startFull = p[0] == "1"; maximized = p[1] == "1";
                var r = new Rectangle(int.Parse(p[2]), int.Parse(p[3]), int.Parse(p[4]), int.Parse(p[5])); foreach (Screen s in Screen.AllScreens) if (s.WorkingArea.IntersectsWith(r) && r.Width >= 480 && r.Height >= 360) { normal = r; break; }
            }
            catch (Exception) { }
        }
        void SaveState()
        {
            Remember(); try { File.WriteAllText(state, string.Format(CultureInfo.InvariantCulture, "{0} {1} {2} {3} {4} {5}", full ? 1 : 0, maximized ? 1 : 0, normal.X, normal.Y, normal.Width, normal.Height)); } catch (Exception) { }
        }
        void Remember()
        {
            if (full) return; if (WindowState == FormWindowState.Normal) { normal = Bounds; maximized = false; } else { normal = RestoreBounds; if (WindowState == FormWindowState.Maximized) maximized = true; }
        }
        void SetFull(bool on)
        {
            if (on == full) return; turning = true; // размер страницы меняется один раз, в конце
            if (on) { Remember(); full = true; Rectangle r = (IsHandleCreated ? Screen.FromHandle(Handle) : Screen.FromRectangle(normal)).Bounds; if (WindowState != FormWindowState.Normal) WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.None; Bounds = r; }
            else { full = false; FormBorderStyle = FormBorderStyle.Sizable; Bounds = normal; if (maximized) WindowState = FormWindowState.Maximized; }
            turning = false; Place(); FocusPage();
        }

        protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); int dark = 1; try { if (Native.DwmSetWindowAttribute(Handle, 20, ref dark, 4) != 0) Native.DwmSetWindowAttribute(Handle, 19, ref dark, 4); } catch (Exception) { } }
        protected override void OnShown(EventArgs e) { base.OnShown(e); Program.Shown.Set(); Update(); StartEngine(); }
        void StartEngine()
        {
            string dll = Engine.Find(); if (dll == null) { Fallback(false); return; }
            try { if (!Engine.Start(dll, profile, EnvironmentReady)) Fallback(true); } catch (Exception) { Fallback(true); }
        }
        void EnvironmentReady(int error, IEnvironment env)
        {
            if (closing) return; if (error < 0 || env == null) { Fallback(true); return; }
            try { onController = new ControllerHandler(ControllerReady); env.CreateController(Handle, onController); } catch (Exception) { Fallback(true); }
        }
        void ControllerReady(int error, IController c)
        {
            if (closing) return; if (error < 0 || c == null) { Fallback(true); return; }
            try
            {
                controller = c; view = c.GetWebView(); script = null; Place(); splash.BringToFront(); ISettings s = view.GetSettings();
                s.SetStatusBar(0); s.SetDevTools(0); s.SetContextMenus(0); s.SetHostObjects(0); s.SetZoomControl(0); try { ((ISettings3)s).SetBrowserKeys(0); } catch (InvalidCastException) { }
                long token; onMessage = new MessageHandler(Message); view.AddWebMessageReceived(onMessage, out token); onFailed = new ProcessFailedHandler(k => Later(() => Failed(k))); view.AddProcessFailed(onFailed, out token);
            }
            catch (Exception) { Fallback(true); return; }
            WhenUnpacked(p => { page = p; Open(again); again = false; });
        }
        /* Открыть страницу. Сохранения кладутся в неё до запуска, каждый раз заново: после сбоя страница должна получить то, что уже успела записать */
        void Open(bool resume)
        {
            limit.Stop(); limit.Start();
            try
            {
                if (script != null) { view.RemoveStartupScript(script); script = null; }
                onScript = new ScriptHandler(id => { script = id; try { view.Navigate(new Uri(page).AbsoluteUri); } catch (Exception) { Fallback(true); } }); view.AddStartupScript(Program.Extra + Saves.Script(resume), onScript);
            }
            catch (Exception) { Fallback(true); }
        }
        /* Движок упал (кончилась память, обновился драйвер): игра открывается заново на той же реплике. Если это случилось четвёртый раз за пять минут, лучше сказать прямо */
        void Failed(int kind)
        {
            if (closing || kind != 0 && kind != 1) return; falls.RemoveAll(t => (DateTime.UtcNow - t).TotalMinutes > 5); falls.Add(DateTime.UtcNow);
            if (falls.Count > 3) { limit.Stop(); MessageBox.Show(this, "Движок Microsoft Edge WebView2 несколько раз подряд закрылся с ошибкой. Прохождение сохранено. Закройте лишние программы и запустите игру ещё раз.", Text, MessageBoxButtons.OK, MessageBoxIcon.Warning); Close(); return; }
            splash.Visible = true; splash.BringToFront(); again = true; IController old = controller; controller = null; view = null; script = null; if (kind == 1) try { old.Close(); } catch (Exception) { } StartEngine(); // страницу без её процесса не перезагрузить, поэтому она создаётся заново
        }
        /* Файлы игры раскладываются в фоне, окно в это время живое и показывает проценты */
        void WhenUnpacked(Action<string> next) { Program.Page.ContinueWith(t => Later(() => { if (closing) return; if (t.IsFaulted) Fail(t.Exception.InnerException); else next(t.Result); })); }
        void Fail(Exception e)
        {
            limit.Stop(); MessageBox.Show(this, e is FileNotFoundException ? "Рядом с программой нет папки game с самой игрой. Установите игру ещё раз." : e is InvalidDataException || e is EndOfStreamException ? "Файл игры скачан не до конца или повреждён. Скачайте его ещё раз." : "Не получилось разложить файлы игры. Проверьте, есть ли на диске C свободное место: игре нужно около " + Math.Max(1, Program.Size >> 20) + " МБ.\n\n" + e.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error); Close();
        }
        /* Команды страницы описаны в Shared\source\apps.js */
        void Message(string m)
        {
            string[] p = m.Split(new[] { '\n' }, 3); if (closing && p[0] != "put" && p[0] != "del") return;
            switch (p[0])
            {
                case "put": if (p.Length == 3) Saves.Put(p[1], p[2]); break;
                case "del": if (p.Length > 1) Saves.Put(p[1], null); break;
                case "ready": ShowPage(); break;
                case "quit": Later(Close); break;
                case "full": SetFull(true); break;
                case "window": SetFull(false); break;
                case "awake": Native.SetThreadExecutionState(p[1] == "1" ? 0x80000003u : 0x80000000u); break;
                case "file": if (p.Length == 3) Later(() => SaveFile(p[1], p[2])); break;
#if TEST
                case "log": Program.Log(m.Substring(4)); break;
#endif
            }
        }
        /* Файл с переносом сохранений игрок кладёт сам, куда хочет */
        void SaveFile(string name, string text)
        {
            foreach (char c in Path.GetInvalidFileNameChars()) name = name.Replace(c, '_'); bool ok = false; string to = null;
            using (var d = new SaveFileDialog { FileName = name, DefaultExt = "txt", Filter = "Сохранения OPPOSITE HEARTS (*.txt)|*.txt", Title = "Куда сохранить прохождение", InitialDirectory = Program.Home, RestoreDirectory = true })
            {
                if (d.ShowDialog(this) != DialogResult.OK) { FocusPage(); return; } to = d.FileName; try { File.WriteAllText(to, text.Replace("\r", "").Replace("\n", "\r\n"), new UTF8Encoding(true)); ok = true; } catch (Exception) { }
            }
            Run("OHFILE(" + (ok ? "1," : "0,") + Saves.Quote(new StringBuilder(), Path.GetFileName(to)) + ")"); FocusPage();
        }
        void Run(string js) { if (view != null) try { view.ExecuteScript(js, IntPtr.Zero); } catch (Exception) { } }
        void ShowPage() { limit.Stop(); if (splash.Visible) { splash.Visible = false; FocusPage(); } }
        void Place() { if (controller == null) return; try { Size s = ClientSize; if (s.Width > 0 && s.Height > 0) controller.SetBounds(new RECT { R = s.Width, B = s.Height }); } catch (Exception) { } }
        void FocusPage() { if (controller == null || splash.Visible) return; try { controller.MoveFocus(0); } catch (Exception) { } }

        /* Движка нет или он не запустился: открываем ту же игру в обычном браузере */
        void Fallback(bool broken)
        {
            if (closing) return; limit.Stop();
            MessageBox.Show(this, (broken ? "Не получилось запустить Microsoft Edge WebView2." : "На этом компьютере нет Microsoft Edge WebView2, а без него отдельное окно игры не работает.") + "\n\nИгра откроется в браузере.", Text, MessageBoxButtons.OK, MessageBoxIcon.Information);
            WhenUnpacked(p => { try { Process.Start(p); } catch (Exception e) { MessageBox.Show(this, "Игра не запустилась.\n\n" + e.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error); } Close(); });
        }

        protected override void OnResize(EventArgs e)
        {
            base.OnResize(e); if (controller == null) return;
            /* В свёрнутом окне игра засыпает вместе с музыкой */
            try { bool on = WindowState != FormWindowState.Minimized; if (controller.GetIsVisible() != on) controller.SetIsVisible(on); } catch (Exception) { }
            if (!turning) Place();
        }
        protected override void OnMove(EventArgs e) { base.OnMove(e); if (controller != null) try { controller.NotifyParentWindowPositionChanged(); } catch (Exception) { } }
        protected override void OnActivated(EventArgs e) { base.OnActivated(e); FocusPage(); }
        protected override void OnKeyDown(KeyEventArgs e) { base.OnKeyDown(e); if (e.KeyCode == Keys.F11 || e.Alt && e.KeyCode == Keys.Enter) { e.Handled = true; SetFull(!full); } }
        /* Выход: окно исчезает сразу, сохранения дописываются, движок закрывается следом. Иногда он ждёт очередного сообщения окну, поэтому такие сообщения идут по кругу. Дольше 5 секунд выход не длится */
        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (e.CloseReason == CloseReason.WindowsShutDown) { SaveState(); Saves.Flush(3000); }
            else
            {
                closing = true; limit.Stop(); Program.Shown.Reset(); IntPtr w = Handle;
                new Thread(delegate() { for (var t = Stopwatch.StartNew(); t.ElapsedMilliseconds < 5000; Thread.Sleep(50)) Native.PostMessage(w, 0, IntPtr.Zero, IntPtr.Zero); Saves.Flush(3000); Native.TerminateProcess((IntPtr)(-1), 0); }) { IsBackground = true }.Start();
                SaveState(); Hide();
            }
            base.OnFormClosing(e);
        }
        protected override void OnFormClosed(FormClosedEventArgs e) { closing = true; if (controller != null) try { controller.Close(); } catch (Exception) { } base.OnFormClosed(e); }
        protected override void WndProc(ref Message m)
        {
            if (m.Msg == Program.ShowMessage && Program.ShowMessage != 0) { if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Native.SetForegroundWindow(Handle); Activate(); return; }
            if (m.Msg == 0x02E0 && !full) { var r = (RECT)Marshal.PtrToStructure(m.LParam, typeof(RECT)); Bounds = Rectangle.FromLTRB(r.L, r.T, r.R, r.B); return; } // WM_DPICHANGED
            base.WndProc(ref m);
        }
    }

    static class Program
    {
        public const string Title = "OPPOSITE HEARTS"; public static int ShowMessage; public static EventWaitHandle Shown; public static string SavesFolder, Extra = "", Home = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
        public static Stream Resource(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(name); }
        public static Image Picture(string name) { try { return Image.FromStream(Resource(name)); } catch (Exception) { return null; } }

        /* Первый запуск: копия прохождения из версии 2.2, а если её на компьютере не было, то из 2.1, 2.0 или первой. Папки прошлых версий только читаются */
        static void CopyOldSaves(string profile, params string[] olds)
        {
            const string place = @"EBWebView\Default\Local Storage\leveldb"; string from = null, to = Path.Combine(profile, place); foreach (string old in olds) if (from == null && Directory.Exists(Path.Combine(old, "WebView2", place))) from = Path.Combine(old, "WebView2", place);
            try
            {
                if (from == null || Directory.Exists(profile)) return; Directory.CreateDirectory(to);
                foreach (string f in Directory.GetFiles(from)) if (Path.GetFileName(f) != "LOCK") using (var i = new FileStream(f, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete)) using (FileStream o = File.Create(Path.Combine(to, Path.GetFileName(f)))) i.CopyTo(o);
            }
            catch (Exception) { try { Directory.Delete(to, true); } catch (Exception) { } }
        }

        /* Переносная версия: страница игры и рисунки приклеены к концу программы. Файлы идут подряд, за ними список «имя|длина|место», в самом конце место списка и метка.
           При первом запуске они как есть раскладываются в папку данных. Та же сборка второй раз не раскладывается, пропавший файл кладётся заново */
        static Task<string> unpack; public static Task<string> Page { get { return unpack; } }
        public static volatile int Percent = -1; public static long Size;
        static bool Packed() { using (var s = new FileStream(Application.ExecutablePath, FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete)) { var b = new byte[8]; if (s.Length < 16) return false; s.Seek(-8, SeekOrigin.End); return s.Read(b, 0, 8) == 8 && Encoding.ASCII.GetString(b) == "OPHEARTS"; } }
        static string Unpack(string folder)
        {
            string game = Path.Combine(folder, "game"), mark = Path.Combine(folder, "game.txt");
            using (var s = new FileStream(Application.ExecutablePath, FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete, 1 << 16)) using (var r = new BinaryReader(s))
            {
                s.Seek(-16, SeekOrigin.End); long list = r.ReadInt64(); if (Encoding.ASCII.GetString(r.ReadBytes(8)) != "OPHEARTS" || list < 0 || list > s.Length) throw new InvalidDataException("Файл программы скачан не до конца или повреждён.");
                Size = s.Length; s.Position = list; string[] rows = Encoding.UTF8.GetString(r.ReadBytes((int)(s.Length - 16 - list))).Split('\n');
                string id = typeof(Program).Module.ModuleVersionId + " " + s.Length + " " + list; bool same = false; try { same = File.Exists(mark) && File.ReadAllText(mark) == id; } catch (IOException) { }
                var need = new List<string[]>(); long total = 0, done = 0;
                foreach (string row in rows) { string[] p = row.Split('|'); if (p[0].Contains("..") || Path.IsPathRooted(p[0])) continue; var f = new FileInfo(Path.Combine(game, p[0])); if (same && f.Exists && f.Length == long.Parse(p[1])) continue; need.Add(p); total += long.Parse(p[1]); }
                if (need.Count > 0)
                {
                    Percent = 0; File.Delete(mark); var part = new byte[1 << 20];
                    foreach (string[] p in need)
                    {
                        string to = Path.Combine(game, p[0]); Directory.CreateDirectory(Path.GetDirectoryName(to)); s.Position = long.Parse(p[2]); long left = long.Parse(p[1]);
                        using (FileStream o = File.Create(to)) while (left > 0) { int n = s.Read(part, 0, (int)Math.Min(part.Length, left)); if (n <= 0) throw new EndOfStreamException(); o.Write(part, 0, n); left -= n; done += n; Percent = (int)(done * 100 / total); }
                    }
                    File.WriteAllText(mark, id);
                }
            }
            return Path.Combine(game, "index.html");
        }
#if TEST
        static readonly string log = Environment.GetEnvironmentVariable("OH_LOG"); public static void Log(string t) { if (log != null) lock (Title) File.AppendAllText(log, t + "\n", Encoding.UTF8); }
#endif
        [STAThread]
        static void Main(string[] args)
        {
            ShowMessage = Native.RegisterWindowMessage("OppositeHearts.Show"); bool first; try { Native.SetCurrentProcessExplicitAppUserModelID("OppositeHearts.Game"); } catch (Exception) { }
            using (var one = new Mutex(true, "OppositeHearts.Game", out first)) using (Shown = new EventWaitHandle(false, EventResetMode.ManualReset, "OppositeHearts.Shown"))
            {
                /* Игра уже открыта: показываем её окно. Если прошлая ещё закрывается, ждём её и запускаемся */
                for (int i = 0; !first; i++)
                {
                    if (Shown.WaitOne(0)) { Native.AllowSetForegroundWindow(-1); Native.PostMessage((IntPtr)0xffff, ShowMessage, IntPtr.Zero, IntPtr.Zero); return; }
                    if (i == 40) return; try { first = one.WaitOne(250); } catch (AbandonedMutexException) { first = true; }
                }
                Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
                try
                {
                    string data = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), here = Path.GetDirectoryName(Application.ExecutablePath), folder = Path.Combine(data, "OppositeHearts"), profile = Path.Combine(folder, "WebView2"), state = Path.Combine(folder, "window.txt"), beside = Path.Combine(here, "game"), own = Path.Combine(here, "OppositeHearts_Saves");
#if TEST
                    data = Environment.GetEnvironmentVariable("OH_DATA") ?? data; folder = Path.Combine(data, "OppositeHearts"); profile = Path.Combine(folder, "WebView2"); state = Path.Combine(folder, "window.txt"); Home = data; if (log != null) Extra = File.ReadAllText(Environment.GetEnvironmentVariable("OH_JS") ?? "", Encoding.UTF8);
#endif
                    bool packed = Packed(); SavesFolder = Path.Combine(folder, "saves");
                    /* Переносная версия на флешке, или рядом с ней лежит папка OppositeHearts_Saves: сохранения ездят вместе с игрой и с установленной версией не смешиваются */
                    if (packed && (Directory.Exists(own) || OnStick(here))) { try { Directory.CreateDirectory(own); SavesFolder = own; profile = Path.Combine(folder, "WebView2 portable"); } catch (Exception) { } }
                    Directory.CreateDirectory(folder); if (SavesFolder != own) CopyOldSaves(profile, Path.Combine(data, "Opposite Hearts 2.2"), Path.Combine(data, "Opposite Hearts 2.1"), Path.Combine(data, "Opposite Hearts 2"), Path.Combine(data, "Opposite Hearts")); Saves.Open(SavesFolder);
                    unpack = Task.Factory.StartNew(() => { if (packed) return Unpack(folder); string p = Path.Combine(beside, "index.html"); if (!File.Exists(p)) throw new FileNotFoundException(p); return p; });
                    const string A = "WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"; Environment.SetEnvironmentVariable(A, ((Environment.GetEnvironmentVariable(A) ?? "") + " --autoplay-policy=no-user-gesture-required").Trim());
                    Environment.SetEnvironmentVariable("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "0xFF0A0B1C");
                    Application.Run(new GameWindow(profile, state, Array.IndexOf(args, "/window") >= 0));
                }
                catch (Exception e) { MessageBox.Show("Игра не запустилась.\n\n" + e.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error); }
                Saves.Flush(3000); GC.KeepAlive(one);
            }
            Native.TerminateProcess((IntPtr)(-1), 0); // всё уже сохранено, ждать нечего
        }
        static bool OnStick(string path) { try { return new DriveInfo(Path.GetPathRoot(path)).DriveType == DriveType.Removable; } catch (Exception) { return false; } }
    }
}
