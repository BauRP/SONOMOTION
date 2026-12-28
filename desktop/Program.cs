using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace SonomotionDesktop
{
    internal static class Program
    {
        [STAThread]
        private static int Main(string[] args)
        {
#if STORE_STEAM || STORE_MICROSOFT || PORTABLE_INTEGRITY
            if (Array.IndexOf(args, "--verify-store-files") >= 0)
            {
                try { StoreIntegrity.Read(); return 0; }
                catch (InvalidDataException ex) { Program.WriteSmokeError(ex.ToString()); return 23; }
                catch (Exception ex) { Program.WriteSmokeError(ex.ToString()); return 24; }
            }
#endif
            bool smoke = Array.IndexOf(args, "--smoke-test") >= 0;
            try
            {
#if PORTABLE_INTEGRITY
                StoreIntegrity.Read();
#endif
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                using (var window = new MainWindow(smoke))
                {
                    Application.Run(window);
                    return window.Result;
                }
            }
            catch (Exception ex)
            {
                if (!smoke) MessageBox.Show(ex.Message, "SONOMOTION", MessageBoxButtons.OK, MessageBoxIcon.Error);
                else WriteSmokeError(ex.ToString());
                return 1;
            }
        }
        internal static void WriteSmokeError(string message)
        {
            string path = Environment.GetEnvironmentVariable("SONOMOTION_SMOKE_LOG");
            if (!String.IsNullOrEmpty(path)) File.AppendAllText(path, message + Environment.NewLine);
        }
    }

    internal sealed class MainWindow : Form
    {
        private readonly bool smoke;
        private readonly WebView2 view = new WebView2();
        private readonly Label loading = new Label();
        private Icon brandIcon;
        private readonly StringBuilder errors = new StringBuilder();
        private Process engine;
#if STORE_STEAM || STORE_MICROSOFT
        private StoreBridge store;
        private async void StoreRequest(string command)
        {
            var response = await store.Dispatch(command, engine);
            if (!closing && response != null) view.CoreWebView2.PostWebMessageAsString(response);
        }
#endif
        private Uri origin;
        private FileSystemWatcher catalogWatcher;
        private string libraryPath;

        private void WatchLibrary()
        {
            if (catalogWatcher != null) { catalogWatcher.Dispose(); catalogWatcher = null; }
            try
            {
                catalogWatcher = new FileSystemWatcher(libraryPath, "*.mvpreset")
                {
                    NotifyFilter = NotifyFilters.FileName | NotifyFilters.LastWrite | NotifyFilters.Size,
                    SynchronizingObject = this
                };
                catalogWatcher.Changed += LibraryChanged;
                catalogWatcher.Created += LibraryChanged;
                catalogWatcher.Deleted += LibraryChanged;
                catalogWatcher.Renamed += LibraryChanged;
                catalogWatcher.Error += (sender, args) =>
                {
                    if (!closing && sender == catalogWatcher) {
                        LibraryChanged(sender, null);
                        WatchLibrary();
                        SendWatchStatus();
                    }
                };
                catalogWatcher.EnableRaisingEvents = true;
            }
            catch (Exception ex) when (ex is IOException || ex is ArgumentException || ex is UnauthorizedAccessException)
            {
                if (catalogWatcher != null) { catalogWatcher.Dispose(); catalogWatcher = null; }
                // Manual refresh and window activation remain available.
            }
        }

        private void SendWatchStatus()
        {
            if (closing || view.CoreWebView2 == null) return;
            try { view.CoreWebView2.PostWebMessageAsString(catalogWatcher == null ? "watch-failed" : "watch-active"); }
            catch (InvalidOperationException) { }
        }

        private void LibraryChanged(object sender, FileSystemEventArgs args)
        {
            if (closing || sender != catalogWatcher || view.CoreWebView2 == null) return;
            try { view.CoreWebView2.PostWebMessageAsString("library-changed"); }
            catch (InvalidOperationException) { /* WebView is closing. */ }
        }
        private bool closing;
        private bool previewFullscreen;
        private FormWindowState previousWindowState;
        private FormBorderStyle previousBorder;
        private readonly Timer deadline = new Timer();
        private readonly Timer monitor = new Timer();
        internal int Result { get; private set; }

        internal MainWindow(bool smokeTest)
        {
            smoke = smokeTest;
            Result = smoke ? 1 : 0;
            Text = "SONOMOTION";
            using (var stream = typeof(MainWindow).Assembly.GetManifestResourceStream("SonomotionDesktop.BrandIcon.ico"))
            {
                if (stream == null) throw new InvalidOperationException("Не найдена иконка SONOMOTION.");
                using (var sourceIcon = new Icon(stream)) brandIcon = (Icon)sourceIcon.Clone();
            }
            Icon = brandIcon;
            ShowIcon = true;
            ShowInTaskbar = true;
            StartPosition = FormStartPosition.CenterScreen;
            Size = new Size(1320, 850);
            MinimumSize = new Size(800, 600);
            BackColor = Color.FromArgb(18, 20, 26);
            view.Dock = DockStyle.Fill;
            view.Visible = false;
            loading.Text = "SONOMOTION\nЗагрузка приложения…";
            loading.ForeColor = Color.White;
            loading.TextAlign = ContentAlignment.MiddleCenter;
            loading.Dock = DockStyle.Fill;
            Controls.Add(view);
            Controls.Add(loading);
            Shown += StartAsync;
            FormClosing += CloseEngine;
            deadline.Interval = 90000;
            deadline.Tick += (s, e) => Fail("Превышено время запуска SONOMOTION.");
            monitor.Interval = 1000;
            monitor.Tick += (s, e) => { if (!closing && engine != null && engine.HasExited) Fail("Движок SONOMOTION завершился."); };
        }

        protected override void Dispose(bool disposing)
        {
            base.Dispose(disposing);
            if (disposing && brandIcon != null)
            {
                brandIcon.Dispose();
                brandIcon = null;
            }
        }

        private async void StartAsync(object sender, EventArgs args)
        {
            deadline.Start();
            try
            {
                string runtime;
                try { runtime = CoreWebView2Environment.GetAvailableBrowserVersionString(); }
                catch (WebView2RuntimeNotFoundException) { throw new InvalidOperationException("Не установлен Microsoft WebView2 Runtime. Повторите установку SONOMOTION."); }
                if (String.IsNullOrWhiteSpace(runtime)) throw new InvalidOperationException("Не установлен Microsoft WebView2 Runtime. Повторите установку SONOMOTION.");
                if (!Environment.Is64BitOperatingSystem)
                    throw new InvalidOperationException("Для SONOMOTION требуется 64-разрядная Windows.");
                string directory = AppDomain.CurrentDomain.BaseDirectory;
                if (!File.Exists(Path.Combine(directory, "SONOMOTION-engine.exe")))
                    throw new InvalidOperationException("Не найден SONOMOTION-engine.exe. Восстановите установку SONOMOTION.");
                var info = new ProcessStartInfo(Path.Combine(directory, "SONOMOTION-engine.exe"), "--desktop-child")
                {
                    WorkingDirectory = directory,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardInput = true,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true,
                    StandardOutputEncoding = Encoding.UTF8,
                    StandardErrorEncoding = Encoding.UTF8
                };
#if STORE_STEAM || STORE_MICROSOFT
                var verified = await Task.Run(() => StoreIntegrity.Read());
                if (closing) return;
                store = new StoreBridge(verified, Handle, () => {
                    if (!closing && engine != null && view.CoreWebView2 != null)
                        StoreRequest("store:refresh");
                });
                await store.VerifyBase();
                if (closing) return;
                info.Arguments += " --store-child";
#endif
                // Scope the loopback session to this WebView profile. Never place
                // the credential in the URL, command line or script-visible state.
                var nonce = new byte[32];
                using (var rng = System.Security.Cryptography.RandomNumberGenerator.Create())
                    rng.GetBytes(nonce);
                string session = BitConverter.ToString(nonce).Replace("-","");
                info.EnvironmentVariables["SONOMOTION_WEB_SESSION"] = session;
                info.EnvironmentVariables["PYTHONIOENCODING"] = "utf-8";
                engine = new Process { StartInfo = info };
                engine.ErrorDataReceived += (s, e) =>
                {
                    if (e.Data == null) return;
                    lock (errors) if (errors.Length < 4096) errors.AppendLine(e.Data);
                };
                if (!engine.Start()) throw new InvalidOperationException("Не удалось запустить движок.");
                engine.BeginErrorReadLine();
                Task<string> address = engine.StandardOutput.ReadLineAsync();
                if (await Task.WhenAny(address, Task.Delay(45000)) != address)
                    throw new TimeoutException("Движок SONOMOTION не ответил.");
                string line = await address;
                if (closing) return;
                Uri parsed;
                if (!Uri.TryCreate(line, UriKind.Absolute, out parsed) || parsed.Scheme != "http" ||
                    parsed.Host != "127.0.0.1" || parsed.Port <= 0 || parsed.AbsolutePath != "/" ||
                    !String.IsNullOrEmpty(parsed.Query) || !String.IsNullOrEmpty(parsed.UserInfo))
                {
                    string detail;
                    lock (errors) detail = errors.ToString();
                    throw new InvalidOperationException(String.IsNullOrWhiteSpace(detail) ? "Не удалось открыть локальный движок SONOMOTION." : detail);
                }
                origin = parsed;
                string home = Environment.GetEnvironmentVariable("SONOMOTION_HOME");
                if (String.IsNullOrWhiteSpace(home))
                    home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SONOMOTION");
                var options = new CoreWebView2EnvironmentOptions();
                libraryPath = Path.Combine(home, "Визуализации");
                try {
                    var preferences = Path.Combine(home, ".advanced-preferences.json");
                    if (File.Exists(preferences) && new FileInfo(preferences).Length <= 8192) {
                        var reader = new System.Web.Script.Serialization.JavaScriptSerializer { MaxJsonLength = 8192 };
                        var settings = reader.Deserialize<System.Collections.Generic.Dictionary<string,object>>(File.ReadAllText(preferences));
                        object mode;
                        if (settings != null && settings.TryGetValue("hardware", out mode) && (mode as string) == "cpu")
                            options.AdditionalBrowserArguments = "--disable-gpu";
                    }
                } catch (Exception ex) when (ex is IOException || ex is UnauthorizedAccessException || ex is ArgumentException || ex is InvalidOperationException) { }
                var environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(home, "WebView2"), options);
                if (closing) return;
                await view.EnsureCoreWebView2Async(environment);
                if (closing) return;
                var core = view.CoreWebView2;
                var cookie = core.CookieManager.CreateCookie("SonoSession"+origin.Port,session,origin.Host,"/");
                cookie.IsHttpOnly = true;
                cookie.SameSite = CoreWebView2CookieSameSiteKind.Strict;
                core.CookieManager.AddOrUpdateCookie(cookie);
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreHostObjectsAllowed = false;
                // One narrowly scoped local message; no host objects or arbitrary commands.
                core.Settings.IsWebMessageEnabled = true;
                core.WebMessageReceived += ChooseOutputFolder;
                core.ContainsFullScreenElementChanged += (s, e) => {
                    if (closing) return;
                    if (core.ContainsFullScreenElement && !previewFullscreen) {
                        previousWindowState = WindowState; previousBorder = FormBorderStyle; previewFullscreen = true;
                        FormBorderStyle = FormBorderStyle.None; WindowState = FormWindowState.Maximized;
                    } else if (!core.ContainsFullScreenElement && previewFullscreen) {
                        previewFullscreen = false; FormBorderStyle = previousBorder; WindowState = previousWindowState;
                    }
                };
                core.NavigationStarting += (s, e) => { if (!IsLocal(e.Uri)) e.Cancel = true; };
                core.NewWindowRequested += (s, e) => { e.Handled = true; };
                core.PermissionRequested += (s, e) => { e.State = CoreWebView2PermissionState.Deny; };
                core.AddWebResourceRequestedFilter("http://*", CoreWebView2WebResourceContext.All);
                core.AddWebResourceRequestedFilter("https://*", CoreWebView2WebResourceContext.All);
                core.WebResourceRequested += (s, e) =>
                {
                    if (!IsLocal(e.Request.Uri))
                        e.Response = environment.CreateWebResourceResponse(null, 403, "Blocked", "");
                };
                core.ProcessFailed += (s, e) =>
                {
                    if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited)
                        Fail("Компонент отображения SONOMOTION завершился.");
                };
                core.NavigationCompleted += NavigationCompleted;
                WatchLibrary();
                view.Source = origin;
                monitor.Start();
            }
            catch (Exception ex) { if (!closing) Fail(ex.Message); }
        }

        private bool choosingOutputFolder;
        private void ChooseOutputFolder(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (closing || choosingOutputFolder || !IsLocal(e.Source)) return;
            Uri source;
            if (!Uri.TryCreate(e.Source, UriKind.Absolute, out source) || source.AbsolutePath != "/" ||
                !String.IsNullOrEmpty(source.Query)) return;
            string message;
            try { message = e.TryGetWebMessageAsString(); }
            catch (ArgumentException) { return; }
#if STORE_STEAM || STORE_MICROSOFT
            if (message != null && message.StartsWith("store:", StringComparison.Ordinal))
            {
                StoreRequest(message);
                return;
            }
#endif
            if (message == "library-watch-status") { SendWatchStatus(); return; }
            if (message == "open-graphics-settings") {
                try { Process.Start(new ProcessStartInfo("ms-settings:display-advancedgraphics") { UseShellExecute = true }); }
                catch (Exception ex) { MessageBox.Show(ex.Message, "SONOMOTION", MessageBoxButtons.OK, MessageBoxIcon.Warning); }
                return;
            }
            if (message == "export-complete-sound") { System.Media.SystemSounds.Asterisk.Play(); return; }
            if (message == "shutdown-after-export") {
                // Explicit user opt-in and cancelable countdown are in the local UI. Never force-close other programs.
                try { Process.Start(new ProcessStartInfo(Path.Combine(Environment.SystemDirectory, "shutdown.exe"), "/s /t 0") { UseShellExecute = false, CreateNoWindow = true }); }
                catch (Exception ex) { MessageBox.Show(ex.Message, "SONOMOTION", MessageBoxButtons.OK, MessageBoxIcon.Warning); }
                return;
            }
            string language;
            switch (message)
            {
                case "choose-output-folder": case "choose-output-folder:ru": language = "ru"; break;
                case "choose-output-folder:en": language = "en"; break;
                case "choose-output-folder:kk": language = "kk"; break;
                default: return;
            }
            choosingOutputFolder = true;
            try
            {
                using (var dialog = new FolderBrowserDialog())
                {
                    dialog.Description = language == "en" ? "Choose the folder for finished SONOMOTION videos" : language == "kk" ? "SONOMOTION дайын бейнелерін сақтайтын қалтаны таңдаңыз" : "Выберите папку для сохранения готовых видео SONOMOTION";
                    dialog.ShowNewFolderButton = true;
                    var selected = dialog.ShowDialog(this) == DialogResult.OK ? dialog.SelectedPath : "";
                    if (!closing) view.CoreWebView2.PostWebMessageAsString("output-folder:" + selected);
                }
            }
            catch (Exception ex)
            {
                if (!closing) view.CoreWebView2.PostWebMessageAsString("output-folder-error:" + ex.Message);
            }
            finally { choosingOutputFolder = false; }
        }

        private bool IsLocal(string address)
        {
            Uri uri;
            return origin != null && Uri.TryCreate(address, UriKind.Absolute, out uri) &&
                uri.Scheme == origin.Scheme && uri.Host == origin.Host && uri.Port == origin.Port &&
                String.IsNullOrEmpty(uri.UserInfo);
        }

        private async void NavigationCompleted(object sender, CoreWebView2NavigationCompletedEventArgs e)
        {
            if (closing) return;
            if (!e.IsSuccess) { Fail("Не удалось загрузить интерфейс SONOMOTION: " + e.WebErrorStatus); return; }
            view.Visible = true;
            loading.Visible = false;
            view.BringToFront();
            if (!smoke) { deadline.Stop(); return; }
            try
            {
                for (int i = 0; i < 80 && !closing; i++)
                {
                    string result = await view.CoreWebView2.ExecuteScriptAsync(
                        "Boolean(document.querySelectorAll('#chooseMusic').length === 1 && !document.getElementById('chooseMusicTop') && document.getElementById('chooseOut') && document.getElementById('outputPath')?.textContent.trim().length > 0 && document.getElementById('music')?.accept.includes('.mp3') && document.getElementById('music')?.accept.includes('.wav') && document.querySelectorAll('#catalog button[data-id]').length >= 11 && Number(document.getElementById('count')?.textContent) === document.querySelectorAll('#catalog button[data-id]').length && document.querySelector('.brand img.mark')?.naturalWidth === 1024)");
                    if (result == "true")
                    {
                        Result = 0;
                        Close();
                        return;
                    }
                    await Task.Delay(500);
                }
                if (!closing)
                {
                    string details = await view.CoreWebView2.ExecuteScriptAsync(
                        "({music:!!document.getElementById('chooseMusic'),legacy:!!document.getElementById('chooseMusicTop'),accept:document.getElementById('music')?.accept,output:!!document.getElementById('chooseOut'),outputReady:!!document.getElementById('outputPath')?.textContent.trim(),count:document.getElementById('count')?.textContent,cards:document.querySelectorAll('#catalog button[data-id]').length,brand:document.querySelector('.brand img.mark')?.naturalWidth})");
                    Fail("Не загружены библиотека или музыкальные элементы. " + details);
                }
            }
            catch (Exception ex) { if (!closing) Fail(ex.Message); }
        }

        private void Fail(string message)
        {
            if (closing) return;
            if (catalogWatcher != null) { catalogWatcher.Dispose(); catalogWatcher = null; }
            deadline.Stop();
            monitor.Stop();
            Result = 1;
            if (smoke) Program.WriteSmokeError(message);
            else MessageBox.Show(this, message, "SONOMOTION", MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }

        private void CloseEngine(object sender, FormClosingEventArgs e)
        {
            if (closing) return;
            closing = true;
#if STORE_STEAM || STORE_MICROSOFT
            if (store != null) store.Dispose();
#endif
            if (catalogWatcher != null) { catalogWatcher.Dispose(); catalogWatcher = null; }
            deadline.Stop();
            monitor.Stop();
            try { view.Dispose(); }
            catch (Exception ex) { if (smoke) { Result = 1; Program.WriteSmokeError(ex.ToString()); } }
            if (engine != null)
            {
                try
                {
                    if (!engine.HasExited) engine.StandardInput.Close();
                    if (!engine.WaitForExit(10000))
                    {
                        engine.Kill();
                        engine.WaitForExit(5000);
                        if (smoke) { Result = 1; Program.WriteSmokeError("Engine did not stop cleanly."); }
                    }
                    else if (smoke && engine.ExitCode != 0) { Result = 1; Program.WriteSmokeError("Engine exit code: " + engine.ExitCode); }
                }
                catch (Exception ex)
                {
                    if (smoke) { Result = 1; Program.WriteSmokeError(ex.ToString()); }
                }
                finally { engine.Dispose(); }
            }
            deadline.Dispose();
            monitor.Dispose();
        }
    }
}
