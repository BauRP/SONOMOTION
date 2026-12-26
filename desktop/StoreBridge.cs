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
        [System.Reflection.Obfuscation(Exclude = true, ApplyToMembers = true)]
        public class Product
        {
            public string id { get; set; }
            public string name { get; set; }
            public string keyId { get; set; }
            public string product { get; set; }
            public bool preview { get; set; }
            public string family { get; set; }
            public Dictionary<string,string> files { get; set; }
        }
        [System.Reflection.Obfuscation(Exclude = true, ApplyToMembers = true)]
        public class Catalog
        {
            public long releaseNumber { get; set; }
            public string licenseService { get; set; }
            public string format { get; set; }
            public Dictionary<string,string> runtime { get; set; }
            public string channel { get; set; }
            public string app { get; set; }
            public Product[] packs { get; set; }
        }
        private readonly Catalog catalog;
        private readonly JavaScriptSerializer json = new JavaScriptSerializer();
        private bool busy, disposed;
#if STORE_STEAM
        private const string Library = "SonoSteam.dll";
        [DllImport(Library, EntryPoint = "StartStore")] private static extern int StartStore(uint app);
        [DllImport(Library, EntryPoint = "Ownership")] private static extern int Ownership(uint dlc);
        [DllImport(Library, EntryPoint = "Download")] private static extern int Download(uint dlc);
        [DllImport(Library, EntryPoint = "Pump")] private static extern int Pump();
        [DllImport(Library, EntryPoint = "StopStore")] private static extern void StopStore();
        [DllImport(Library, EntryPoint = "CurrentAccount")] private static extern ulong CurrentAccount();
        [DllImport(Library, EntryPoint = "BeginProof")] private static extern int BeginProof();
        [DllImport(Library, EntryPoint = "ReadProof")] private static extern int ReadProof([Out] byte[] data, int size);
        [DllImport(Library, EntryPoint = "EndProof")] private static extern void EndProof();

        private async Task<string> Ticket(string unused)
        {
            if (disposed || BeginProof() != 1) return null;
            byte[] data = new byte[2560];
            for (int i=0; i<100 && !disposed; ++i)
            {
                int count = ReadProof(data,data.Length);
                if (count < 0) break;
                if (count > 0) return BitConverter.ToString(data,0,count).Replace("-","");
                await Task.Delay(80);
            }
            return null;
        }
        private readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer { Interval = 100 };
#else
        [ComImport, Guid("3E68D4BD-7135-4D10-8018-9FB6D9F33FA1"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IInitializeWithWindow { void Initialize(IntPtr hwnd); }
        private readonly StoreContext context;
#endif
        internal StoreBridge(Catalog verified, IntPtr hwnd, Action refresh)
        {
            catalog = verified;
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
            if (disposed || !LicensePolicy.CanRun(license.IsActive, license.IsTrial))
                throw new InvalidOperationException("Проверьте лицензию SONOMOTION в Microsoft Store.");
#else
            await Task.CompletedTask;
#endif
        }

        private async Task<string> Snapshot(string message)
        {
            var requested = catalog.packs.SingleOrDefault(p =>
                message == "store:buy:" + p.id || message == "store:install:" + p.id);
            if (requested == null && message != "store:refresh" && message != "store:restore") throw new ArgumentException();
            if (!String.IsNullOrEmpty(catalog.licenseService))
                ReleaseFloor.Accept(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "SONOMOTION","Licenses"),catalog.channel,catalog.app,catalog.releaseNumber);
            var entries = new List<object>();
#if STORE_STEAM
            if (Ownership(uint.Parse(catalog.app)) != 1) throw new InvalidOperationException();
            await Task.CompletedTask;
#else
            var license = await context.GetAppLicenseAsync();
            if (disposed || !LicensePolicy.CanRun(license.IsActive, license.IsTrial)) throw new InvalidOperationException();
            Func<Product,bool> owns = p => license.AddOnLicenses.Values.Any(l =>
                LicensePolicy.OwnsProduct(l.IsActive, l.SkuStoreId, p.product));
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
                    if (disposed || !LicensePolicy.CanRun(license.IsActive, license.IsTrial)) throw new InvalidOperationException();
                }
                else if (message.StartsWith("store:install:") && owns(requested))
                {
                    var result = await context.RequestDownloadAndInstallStorePackagesAsync(new[]{requested.product});
                    if (result.OverallState != StorePackageUpdateState.Completed &&
                        result.OverallState != StorePackageUpdateState.Canceled) throw new InvalidOperationException();
                    license = await context.GetAppLicenseAsync();
                    if (disposed || !LicensePolicy.CanRun(license.IsActive, license.IsTrial)) throw new InvalidOperationException();
                }
            }
#endif
            foreach (var p in catalog.packs)
            {
                if (disposed) throw new ObjectDisposedException("Store");
                string root = null, key = null;
#if STORE_STEAM
                uint id = uint.Parse(p.product);
                int state = Ownership(id);
                if (state < 0 || state > 2) throw new InvalidOperationException();
                bool owned = state == 1 || state == 2;
                if (requested == p && message.StartsWith("store:buy:") && !owned)
                    Process.Start(new ProcessStartInfo("steam://store/" + id) { UseShellExecute = true });
                if (requested == p && message.StartsWith("store:install:") && state == 1 && Download(id) != 1)
                    throw new InvalidOperationException();
                if (state == 2) root = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "packs", p.id));
                ulong user = CurrentAccount();
                if (user == 0) throw new InvalidOperationException();
                string account = user.ToString();
#else
                bool owned = owns(p);
                string account = catalog.app;
                var package = Package.Current.Dependencies.FirstOrDefault(d => d.IsOptional && d.Id.FamilyName == p.family);
                if (owned && package != null) root = Path.Combine(package.InstalledLocation.Path, "packs", p.id);
#endif
                if (!String.IsNullOrEmpty(p.keyId))
                {
                    var access = new PackAccess(catalog.licenseService,catalog.channel,p.keyId,account);
                    if (!owned) access.Forget();
                    else if (root != null)
                    {
#if STORE_STEAM
                        try { key = await access.Resolve(message=="store:restore",Ticket); }
                        finally { if (!disposed) EndProof(); }
                        if (disposed || CurrentAccount()!=user || Ownership(id)!=2)
                            throw new InvalidOperationException();
#else
                        key = await access.Resolve(message=="store:restore",async token =>
                            await context.GetCustomerCollectionsIdAsync(token,"sono"));
                        if (disposed) throw new ObjectDisposedException("Store");
                        license = await context.GetAppLicenseAsync();
                        if (!LicensePolicy.CanRun(license.IsActive,license.IsTrial) || !owns(p))
                        {
                            access.Forget();
                            throw new InvalidOperationException();
                        }
#endif
                    }
                }
                entries.Add(new Dictionary<string,object> {
                    {"keyId",p.keyId},{"key",key},
                    {"id", p.id}, {"name", p.name}, {"preview", p.preview},
                    {"files", p.files}, {"owned", owned}, {"root", root}
                });
            }
            return json.Serialize(new Dictionary<string,object> { {"channel", catalog.channel}, {"packs", entries} });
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
                    payload = json.Serialize(new Dictionary<string,object> { {"channel", catalog.channel}, {"packs", new object[0]} });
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
