#if STORE_STEAM || STORE_MICROSOFT || PORTABLE_INTEGRITY
using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Web.Script.Serialization;

#if PORTABLE_INTEGRITY
using VerifiedCatalog = SonomotionDesktop.PortableCatalog;
#else
using VerifiedCatalog = SonomotionDesktop.StoreBridge.Catalog;
#endif

namespace SonomotionDesktop
{
#if PORTABLE_INTEGRITY
    [System.Reflection.Obfuscation(Exclude = true, ApplyToMembers = true)]
    public sealed class PortableCatalog
    {
        public string format { get; set; }
        public string channel { get; set; }
        public System.Collections.Generic.Dictionary<string,string> runtime { get; set; }
    }
#endif
    // The public key belongs to this release's executable, never to a downloaded DLC.
    internal static class StoreIntegrity
    {
        [System.Reflection.Obfuscation(Exclude = true, ApplyToMembers = true)]
        public class Envelope
        {
            public string payload { get; set; }
            public string signature { get; set; }
            public string modulus { get; set; }
            public string exponent { get; set; }
        }

        internal static VerifiedCatalog Read()
        {
            var json = new JavaScriptSerializer();
            Envelope envelope;
            using (var reader = new StreamReader(typeof(StoreIntegrity).Assembly.GetManifestResourceStream("Sono.Store.json")))
                envelope = json.Deserialize<Envelope>(reader.ReadToEnd());
            byte[] data = Convert.FromBase64String(envelope.payload);
            using (var rsa = RSA.Create())
            {
                rsa.ImportParameters(new RSAParameters {
                    Modulus = Convert.FromBase64String(envelope.modulus),
                    Exponent = Convert.FromBase64String(envelope.exponent)
                });
                if (rsa.KeySize < 3072 || !rsa.VerifyData(data, Convert.FromBase64String(envelope.signature),
                    HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1))
                    throw new InvalidDataException("Неверная подпись каталога SONOMOTION.");
            }
            var catalog = json.Deserialize<VerifiedCatalog>(Encoding.UTF8.GetString(data));
#if PORTABLE_INTEGRITY
            if (catalog.channel != "Portable") throw new InvalidDataException("Неверная версия каталога.");
#endif
            if (catalog.format != "SonoMotion.catalog.v1" || catalog.runtime == null ||
                !catalog.runtime.ContainsKey("SONOMOTION-engine.exe") ||
                !catalog.runtime.ContainsKey("_internal/web/app.js") ||
                !catalog.runtime.ContainsKey("_internal/web/engine.js"))
                throw new InvalidDataException("Неполный каталог SONOMOTION.");
            // Windows can launch from an 8.3 alias even when GetFullPath expands it.
            string root = Path.GetFullPath(AppDomain.CurrentDomain.BaseDirectory)
                .TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            using (var sha = SHA256.Create())
            {
                foreach (var item in catalog.runtime)
                {
                    string path = Path.GetFullPath(Path.Combine(root, item.Key));
                    if (Path.IsPathRooted(item.Key) || !path.StartsWith(root, StringComparison.OrdinalIgnoreCase) ||
                        (File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
                        throw new InvalidDataException("Недопустимый путь компонента SONOMOTION.");
                    using (var stream = File.OpenRead(path))
                    {
                        string digest = BitConverter.ToString(sha.ComputeHash(stream)).Replace("-", "");
                        if (!String.Equals(item.Value, digest, StringComparison.OrdinalIgnoreCase))
                            throw new InvalidDataException("Восстановите файлы SONOMOTION: " + item.Key);
                    }
                }
            }
            return catalog;
        }
    }
}
#endif
