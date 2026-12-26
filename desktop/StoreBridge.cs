#if STORE_STEAM || STORE_MICROSOFT
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
#if STORE_MICROSOFT
using Windows.ApplicationModel;
using Windows.Services.Store;
#endif

namespace SonomotionDesktop
{
    // Public product identifiers only. No credentials or editable license cache.
    internal sealed class StoreBridge : IDisposable
    {
        public class Product
        {
            public string id { get; set; }
            public string name { get; set; }
            public string product { get; set; }
            public bool preview { get; set; }
            public string family { get; set; }
            public Dictionary<string,string> files { get; set; }
        }
        public class Catalog
        {
            public string channel { get; set; }
            public string app { get; set; }
            public Product[] packs { get; set; }
        }
        private readonly Catalog catalog;
        private readonly JavaScriptSerializer json = new JavaScriptSerializer();
        private bool busy, disposed;
#if STORE_STEAM
        private const string Library = "SonoSteam.dll";
        [DllImport(Library)] private static extern int StartStore(uint app);
        [DllImport(Library)] private static extern int Ownership(uint dlc);
        [DllImport(Library)] private static extern void Download(uint dlc);
        [DllImport(Library)] private static extern int Pump();
        [DllImport(Library)] private static extern void StopStore();
        private readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer { Interval = 100 };
#else
        [ComImport, Guid("3E68D4BD-7135-4D10-8018-9FB6D9F33FA1"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IInitializeWithWindow { void Initialize(IntPtr hwnd); }
        private readonly StoreContext context;
#endif
        internal StoreBridge(IntPtr hwnd, Action refresh)
        {
            using (var reader = new StreamReader(typeof(StoreBridge).Assembly.GetManifestResourceStream("Sono.Store.json")))
                catalog = json.Deserialize<Catalog>(reader.ReadToEnd());
#if STORE_STEAM
            if (catalog.channel != "Steam" || StartStore(uint.Parse(catalog.app)) != 1)
                throw new InvalidOperationException("Запустите купленную версию SONOMOTION через Steam.");
            timer.Tick += (s,e) => { if (!busy && Pump() == 1) refresh(); };
            timer.Start();
#else
            if (catalog.channel != "Microsoft" || Package.Current.Id.FamilyName != catalog.app)
                throw new InvalidOperationException("Установите версию SONOMOTION из Microsoft Store.");
            context = StoreContext.GetDefault();
            ((IInitializeWithWindow)(object)context).Initialize(hwnd);
#endif
        }

        internal async Task VerifyBase()
        {
#if STORE_MICROSOFT
            var license = await context.GetAppLicenseAsync();
            if (!license.IsActive || license.IsTrial)
                throw new InvalidOperationException("Проверьте лицензию SONOMOTION в Microsoft Store.");
#else
            await Task.CompletedTask;
#endif
        }

        private async Task<string> Snapshot(string message)
        {
            var requested = catalog.packs.SingleOrDefault(p =>
                message == "store:buy:" + p.id || message == "store:install:" + p.id);
            if (requested == null && message != "store:refresh") throw new ArgumentException();
            var entries = new List<object>();
#if STORE_STEAM
            if (Ownership(uint.Parse(catalog.app)) == 0) throw new InvalidOperationException();
            await Task.CompletedTask;
#else
            var license = await context.GetAppLicenseAsync();
            if (!license.IsActive || license.IsTrial || disposed) throw new InvalidOperationException();
            Func<Product,bool> owns = p => license.AddOnLicenses.Values.Any(l => l.IsActive &&
                l.SkuStoreId.StartsWith(p.product + "/", StringComparison.OrdinalIgnoreCase));
            if (requested != null && !disposed)
            {
                if (message.StartsWith("store:buy:") && !owns(requested))
                {
                    var purchase = await context.RequestPurchaseAsync(requested.product);
                    if (purchase.Status != StorePurchaseStatus.Succeeded &&
                        purchase.Status != StorePurchaseStatus.AlreadyPurchased &&
                        purchase.Status != StorePurchaseStatus.NotPurchased)
                        throw new InvalidOperationException();
                    license = await context.GetAppLicenseAsync();
                    if (!license.IsActive || license.IsTrial) throw new InvalidOperationException();
                }
                else if (message.StartsWith("store:install:") && owns(requested))
                {
                    var result = await context.RequestDownloadAndInstallStorePackagesAsync(new[]{requested.product});
                    if (result.OverallState != StorePackageUpdateState.Completed) throw new InvalidOperationException();
                }
            }
#endif
            foreach (var p in catalog.packs)
            {
                string root = null;
#if STORE_STEAM
                uint id = uint.Parse(p.product);
                int state = Ownership(id);
                bool owned = state != 0;
                if (requested == p && message.StartsWith("store:buy:") && !owned)
                    Process.Start(new ProcessStartInfo("steam://store/" + id) { UseShellExecute = true });
                if (requested == p && message.StartsWith("store:install:") && owned) Download(id);
                if (state == 2) root = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "packs", p.id);
#else
                bool owned = owns(p);
                var package = Package.Current.Dependencies.FirstOrDefault(d => d.IsOptional && d.Id.FamilyName == p.family);
                if (owned && package != null) root = Path.Combine(package.InstalledLocation.Path, "packs", p.id);
#endif
                entries.Add(new { p.id, p.name, p.preview, p.files, owned, root });
            }
            return json.Serialize(new { catalog.channel, packs = entries });
        }

        internal async Task<string> Dispatch(string message, Process engine)
        {
            if (busy || disposed || catalog.packs.Length == 0) return null;
            busy = true;
            try
            {
                string payload;
                bool failed = false;
                try { payload = await Snapshot(message); }
                catch (Exception)
                {
                    failed = true;
                    payload = json.Serialize(new { catalog.channel, packs = new object[0] });
                }
                if (disposed) return null;
                await engine.StandardInput.WriteLineAsync(Convert.ToBase64String(Encoding.UTF8.GetBytes(payload)));
                await engine.StandardInput.FlushAsync();
                if (await engine.StandardOutput.ReadLineAsync() != "store-ok") failed = true;
                return failed ? "store:error" : "store:updated";
            }
            catch (Exception) { return "store:error"; }
            finally { busy = false; }
        }

        public void Dispose()
        {
            if (disposed) return;
            disposed = true;
#if STORE_STEAM
            timer.Dispose();
            StopStore();
#endif
        }
    }
}
#endif
