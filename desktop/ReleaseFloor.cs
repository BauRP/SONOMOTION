#if STORE_STEAM || STORE_MICROSOFT
using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;

namespace SonomotionDesktop
{
    // Only gates DLC. A signed recovery build must use a newer release number.
    internal static class ReleaseFloor
    {
        internal static void Accept(string directory, string channel, string app, long release)
        {
            if (release <= 0) throw new InvalidDataException("Missing signed release number");
            byte[] scope;
            using (var hash = SHA256.Create())
                scope = hash.ComputeHash(Encoding.UTF8.GetBytes("Sono.Release.v1|" + channel + "|" + app));
            Directory.CreateDirectory(directory);
            string path = Path.Combine(directory,BitConverter.ToString(scope).Replace("-","")+".version");
            using (var gate = File.Open(path+".lock",FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None))
            {
                bool exists = File.Exists(path);
                if (exists)
                {
                    if (new FileInfo(path).Length > 4096) throw new InvalidDataException();
                    var data = ProtectedData.Unprotect(File.ReadAllBytes(path),scope,DataProtectionScope.CurrentUser);
                    if (data.Length != 8) throw new InvalidDataException();
                    long previous = BitConverter.ToInt64(data,0);
                    if (previous > release) throw new InvalidDataException("Update SonoMotion in your store");
                    if (previous == release) return;
                }
                string temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
                try
                {
                    File.WriteAllBytes(temp,ProtectedData.Protect(BitConverter.GetBytes(release),scope,DataProtectionScope.CurrentUser));
                    if (exists) File.Replace(temp,path,null);
                    else File.Move(temp,path);
                }
                finally { File.Delete(temp); }
            }
        }
    }
}
#endif
