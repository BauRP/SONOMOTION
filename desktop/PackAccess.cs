#if STORE_STEAM || STORE_MICROSOFT
using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace SonomotionDesktop
{
    // Called only after the store confirms the active user's entitlement.
    internal sealed class PackAccess
    {
        private static readonly HttpClient client = new HttpClient(new HttpClientHandler {
            AllowAutoRedirect = false, UseCookies = false
        }) { Timeout = TimeSpan.FromSeconds(22), MaxResponseContentBufferSize = 65536 };
        private readonly string file, id, channel;
        private readonly Uri origin;
        private readonly byte[] entropy;

        internal PackAccess(string service, string store, string keyId, string account)
        {
            origin = new Uri(service, UriKind.Absolute);
            if (origin.Scheme != Uri.UriSchemeHttps || origin.UserInfo.Length != 0 ||
                origin.AbsolutePath != "/" || origin.Query.Length != 0 || origin.Fragment.Length != 0)
                throw new InvalidDataException("Invalid license service");
            id = keyId;
            channel = store;
            using (var hash = SHA256.Create())
                entropy = hash.ComputeHash(Encoding.UTF8.GetBytes(store+"|"+account+"|"+id));
            file = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "SONOMOTION","Licenses", BitConverter.ToString(entropy).Replace("-","")+".bin");
        }

        internal void Forget()
        {
            try { File.Delete(file); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
        }

        private bool Matches(byte[] key)
        {
            using (var hash = SHA256.Create())
                return key.Length == 32 && String.Equals(id, BitConverter.ToString(hash.ComputeHash(key))
                    .Replace("-",""),StringComparison.OrdinalIgnoreCase);
        }

        private bool refreshDue;
        internal string Cached()
        {
            try
            {
                var info = new FileInfo(file);
                if (!info.Exists || info.Length > 4096) return null;
                var data = ProtectedData.Unprotect(File.ReadAllBytes(file),entropy,DataProtectionScope.CurrentUser);
                try
                {
                    // Older installations stored only the key. Refresh them once online.
                    if (data.Length == 32) {
                        refreshDue = true;
                        return Matches(data) ? Convert.ToBase64String(data) : null;
                    }
                    if (data.Length != 40) return null;
                    long issued = BitConverter.ToInt64(data,32);
                    long now = DateTime.UtcNow.Ticks;
                    refreshDue = issued <= 0 || issued > now || now-issued >= TimeSpan.TicksPerDay;
                    byte[] key = new byte[32];
                    try {
                        Buffer.BlockCopy(data,0,key,0,32);
                        return Matches(key) ? Convert.ToBase64String(key) : null;
                    }
                    finally { Array.Clear(key,0,key.Length); }
                }
                finally { Array.Clear(data,0,data.Length); }
            }
            catch (IOException) { return null; }
            catch (UnauthorizedAccessException) { return null; }
            catch (CryptographicException) { return null; }
        }

        internal void Remember(byte[] key)
        {
            if (!Matches(key)) throw new InvalidDataException("Unexpected content key");
            var data = new byte[40];
            Buffer.BlockCopy(key,0,data,0,32);
            Buffer.BlockCopy(BitConverter.GetBytes(DateTime.UtcNow.Ticks),0,data,32,8);
            byte[] bytes;
            try { bytes = ProtectedData.Protect(data,entropy,DataProtectionScope.CurrentUser); }
            finally { Array.Clear(data,0,data.Length); }
            Directory.CreateDirectory(Path.GetDirectoryName(file));
            string temp = file + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.WriteAllBytes(temp,bytes);
                if (File.Exists(file)) File.Replace(temp,file,null);
                else File.Move(temp,file);
            }
            finally { File.Delete(temp); }
        }

        private async Task<string> Request(string path, string field, string proof)
        {
            var json = new JavaScriptSerializer();
            var data = new Dictionary<string,string> {{"channel",channel},{"keyId",id},{"proof",proof}};
            using (var input = new StringContent(json.Serialize(data), Encoding.UTF8, "application/json"))
            using (var response = await client.PostAsync(new Uri(origin,path),input))
            {
                if (response.StatusCode == HttpStatusCode.Forbidden)
                    throw new UnauthorizedAccessException();
                response.EnsureSuccessStatusCode();
                return json.Deserialize<Dictionary<string,string>>(await response.Content.ReadAsStringAsync())[field];
            }
        }

        internal async Task<string> Resolve(bool refresh, Func<string,Task<string>> getProof)
        {
            string cached = Cached();
            if (cached != null && !refresh && !refreshDue) return cached;
            try
            {
                string token = channel == "Microsoft" ? await Request("/v1/collections-token","token",null) : null;
                string proof = await getProof(token);
                if (String.IsNullOrEmpty(proof)) return cached;
                string result = await Request("/v1/grant","key",proof);
                byte[] key = Convert.FromBase64String(result);
                try { if (!Matches(key)) return null; Remember(key); }
                catch (IOException) { }
                catch (UnauthorizedAccessException) { }
                catch (CryptographicException) { }
                finally { Array.Clear(key,0,key.Length); }
                return result;
            }
            catch (UnauthorizedAccessException) { Forget(); return null; }
            catch (Exception) { return cached; }
        }
    }
}
#endif
