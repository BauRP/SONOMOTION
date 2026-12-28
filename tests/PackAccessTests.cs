using System;
using System.IO;
using System.Security.Cryptography;
using SonomotionDesktop;

class PackAccessTests
{
    static void Main()
    {
        var key = new byte[32];
        using (var rng = RandomNumberGenerator.Create()) rng.GetBytes(key);
        string id;
        using (var sha = SHA256.Create())
            id = BitConverter.ToString(sha.ComputeHash(key)).Replace("-","").ToLowerInvariant();
        const string url = "https://example.invalid";
        var owner = new PackAccess(url,"Steam",id,"a");
        try
        {
            owner.Remember(key);
            var restart = new PackAccess(url,"Steam",id,"a");
            if (restart.Cached()!=Convert.ToBase64String(key)) throw new Exception("Offline read");
            if (new PackAccess(url,"Steam",id,"b").Cached()!=null) throw new Exception("Other user");
            if (new PackAccess(url,"Microsoft",id,"a").Cached()!=null) throw new Exception("Other store");
            try { owner.Remember(new byte[32]); throw new Exception("Wrong key accepted"); }
            catch (InvalidDataException) { }
            bool called = false;
            string restored = restart.Resolve(false, token => {
                called = true;
                return System.Threading.Tasks.Task.FromResult("");
            }).GetAwaiter().GetResult();
            if (called || restored!=restart.Cached()) throw new Exception("Offline hit network");
            string offline = restart.Resolve(true, token => {
                called = true;
                return System.Threading.Tasks.Task.FromResult("");
            }).GetAwaiter().GetResult();
            if (!called || offline!=Convert.ToBase64String(key)) throw new Exception("Offline fallback");
            var refused = restart.Resolve(true, token => {
                throw new UnauthorizedAccessException();
            }).GetAwaiter().GetResult();
            if (refused != null || restart.Cached()!=null) throw new Exception("Revoked access persisted");
            owner.Remember(key);
            owner.Forget();
            if (restart.Cached()!=null) throw new Exception("Revocation");
        }
        finally { owner.Forget(); }
        string work = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        try
        {
            ReleaseFloor.Accept(work,"Steam","example",10);
            ReleaseFloor.Accept(work,"Steam","example",11);
            ReleaseFloor.Accept(work,"Steam","example",11);
            ReleaseFloor.Accept(work,"Microsoft","example",9);
            try { ReleaseFloor.Accept(work,"Steam","example",10); throw new Exception("Downgrade accepted"); }
            catch (InvalidDataException) { }
            ReleaseFloor.Accept(work,"Steam","example",12);
        }
        finally { if (Directory.Exists(work)) Directory.Delete(work,true); }
        Console.WriteLine("Signed release ordering and store separation PASS");
        Console.WriteLine("DPAPI restart, separation and revocation PASS");
    }
}
