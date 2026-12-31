param([Parameter(Mandatory=$true)][string]$Setup)
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:RUNNER_TEMP ('sono-installer-' + [guid]::NewGuid().ToString('N'))
$target = Join-Path $root 'Программа SONOMOTION'
$env:SONOMOTION_HOME = Join-Path $root 'Данные пользователя'
$env:SONOMOTION_SMOKE_LOG = Join-Path $root 'desktop-smoke.log'
New-Item -ItemType Directory -Path $env:SONOMOTION_HOME -Force | Out-Null
$sentinel = Join-Path $env:SONOMOTION_HOME 'keep-me.txt'
Set-Content -LiteralPath $sentinel -Value 'preserve'
function Run-Checked([string]$File, [string]$Arguments, [int]$Timeout) {
    $p = Start-Process -FilePath $File -ArgumentList $Arguments -PassThru
    if (!$p.WaitForExit($Timeout * 1000)) { $p.Kill(); throw "Process timeout: $File" }
    if ($p.ExitCode -ne 0) {
        if (Test-Path $env:SONOMOTION_SMOKE_LOG) { Get-Content $env:SONOMOTION_SMOKE_LOG }
        throw "Process failed: $File ($($p.ExitCode))"
    }
}
Run-Checked $Setup ('/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /TASKS="desktopicon,preview3d" /DIR="' + $target + '"') 180
$preview = Join-Path $target 'Preview3D'
$names = @(Get-Content -LiteralPath (Join-Path $preview 'catalog.txt') -Encoding ascii)
$expected = @(Get-ChildItem experimental -Filter '*-3d.mvpreset' -File)
if (!$expected.Count -or $names.Count -ne $expected.Count) { throw 'Incomplete 3D preview catalog' }
foreach ($source in $expected) {
    $file = Join-Path $preview $source.Name
    if ($names -cnotcontains $source.Name -or (Get-FileHash -LiteralPath $file).Hash -ne (Get-FileHash -LiteralPath $source.FullName).Hash) {
        throw "3D package mismatch: $file"
    }
}
$forbidden = @('AGENTS.md','AGENTS2.md','ARCHITECTURE.md','PROGRESS.md')
Get-ChildItem -LiteralPath $target -Recurse -File -Force | ForEach-Object {
    if ($_.Name -in $forbidden -or $_.Extension -in @('.pdb','.map','.pfx','.key')) {
        throw "Internal file installed: $($_.Name)"
    }
}
$inventory = Get-Content -Raw -Encoding utf8 (Join-Path $target 'PACKAGE-INVENTORY.json') | ConvertFrom-Json
foreach ($entry in $inventory.files) {
    $p = Join-Path $target $entry.path
    if (!(Test-Path -LiteralPath $p -PathType Leaf)) { throw "Missing installed file: $p" }
    if ((Get-Item -LiteralPath $p).Length -ne $entry.bytes -or (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant() -cne $entry.sha256) { throw "Installed file mismatch: $p" }
}
# Read the native Unicode link rather than the automation object's formatted icon string.
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Text;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;

[ComImport, Guid("000214F9-0000-0000-C000-000000000046"),
 InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface SonoShellLinkW {
    [PreserveSig] int GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int count, IntPtr findData, uint flags);
    [PreserveSig] int GetIDList(out IntPtr pidl);
    [PreserveSig] int SetIDList(IntPtr pidl);
    [PreserveSig] int GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder value, int count);
    [PreserveSig] int SetDescription([MarshalAs(UnmanagedType.LPWStr)] string value);
    [PreserveSig] int GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder value, int count);
    [PreserveSig] int SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string value);
    [PreserveSig] int GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder value, int count);
    [PreserveSig] int SetArguments([MarshalAs(UnmanagedType.LPWStr)] string value);
    [PreserveSig] int GetHotkey(out short value);
    [PreserveSig] int SetHotkey(short value);
    [PreserveSig] int GetShowCmd(out int value);
    [PreserveSig] int SetShowCmd(int value);
    [PreserveSig] int GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int count, out int index);
    [PreserveSig] int SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string path, int index);
    [PreserveSig] int SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string path, uint reserved);
    [PreserveSig] int Resolve(IntPtr window, uint flags);
    [PreserveSig] int SetPath([MarshalAs(UnmanagedType.LPWStr)] string path);
}

public static class SonoShortcutAudit {
    static readonly Guid LinkClass = new Guid("00021401-0000-0000-C000-000000000046");

    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, ExactSpelling=true, SetLastError=true)]
    static extern uint GetLongPathNameW(string path, StringBuilder result, uint capacity);

    static object NewLink() {
        return Activator.CreateInstance(Type.GetTypeFromCLSID(LinkClass, true));
    }

    static string CanonicalFile(string path) {
        if (String.IsNullOrWhiteSpace(path)) return null;
        string expanded = Environment.ExpandEnvironmentVariables(path);
        if (!Path.IsPathRooted(expanded) || !File.Exists(expanded)) return null;
        string full = Path.GetFullPath(expanded);
        var result = new StringBuilder(32768);
        uint n = GetLongPathNameW(full, result, (uint)result.Capacity);
        if (n == 0 || n >= result.Capacity) return null;
        return result.ToString();
    }

    static bool Matches(string path, string expected) {
        string canonical = CanonicalFile(path);
        return canonical != null && String.Equals(canonical, expected, StringComparison.OrdinalIgnoreCase);
    }

    public static string Inspect(string filename, string expectedExe) {
        string expected = CanonicalFile(expectedExe);
        if (expected == null) throw new IOException("Expected EXE not found: " + expectedExe);
        object obj = NewLink();
        try {
            ((IPersistFile)obj).Load(filename, 0);
            var link = (SonoShellLinkW)obj;
            var target = new StringBuilder(32768);
            var icon = new StringBuilder(32768);
            int index;
            Marshal.ThrowExceptionForHR(link.GetPath(target, target.Capacity, IntPtr.Zero, 0));
            Marshal.ThrowExceptionForHR(link.GetIconLocation(icon, icon.Capacity, out index));
            string targetPath = target.ToString(), iconPath = icon.ToString();
            string values = "link=[" + filename + "] target=[" + targetPath + "] icon=[" + iconPath +
                "] index=" + index + " expected=[" + expectedExe + "]";
            if (!Matches(targetPath, expected))
                throw new InvalidDataException("Wrong shortcut target: " + values);
            if (index != 0 || (iconPath.Length != 0 && !Matches(iconPath, expected)))
                throw new InvalidDataException("Wrong shortcut icon: " + values);
            return values;
        } finally {
            Marshal.FinalReleaseComObject(obj);
        }
    }

    // Actual native .lnk files exercise both accepted forms and rejection cases.
    public static void Fixture(string filename, string target, string icon, int index) {
        object obj = NewLink();
        try {
            var link = (SonoShellLinkW)obj;
            Marshal.ThrowExceptionForHR(link.SetPath(target));
            if (icon != null) Marshal.ThrowExceptionForHR(link.SetIconLocation(icon, index));
            ((IPersistFile)obj).Save(filename, true);
        } finally {
            Marshal.FinalReleaseComObject(obj);
        }
    }
}
'@
$exe = Join-Path $target 'SONOMOTION.exe'
$engineExe = Join-Path $target 'SONOMOTION-engine.exe'
$shortcuts = @(
    (Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'SONOMOTION.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Programs')) 'SONOMOTION\SONOMOTION.lnk')
)
foreach ($link in $shortcuts) {
    if (!(Test-Path -LiteralPath $link -PathType Leaf)) { throw "Missing shortcut: $link" }
    Write-Output ([SonoShortcutAudit]::Inspect($link, $exe))
}
$cases = @(
    @{ Name = 'default'; Target = $exe; Icon = $null; Index = 0; Accept = $true; Reason = '' },
    @{ Name = 'explicit'; Target = $exe; Icon = $exe; Index = 0; Accept = $true; Reason = '' },
    @{ Name = 'wrong-target'; Target = $engineExe; Icon = $null; Index = 0; Accept = $false; Reason = 'Wrong shortcut target' },
    @{ Name = 'wrong-icon'; Target = $exe; Icon = $engineExe; Index = 0; Accept = $false; Reason = 'Wrong shortcut icon' },
    @{ Name = 'wrong-index'; Target = $exe; Icon = $exe; Index = 1; Accept = $false; Reason = 'Wrong shortcut icon' }
)
foreach ($case in $cases) {
    $fixture = Join-Path $root ('shortcut-' + $case.Name + '.lnk')
    [SonoShortcutAudit]::Fixture($fixture, $case.Target, $case.Icon, $case.Index)
    $failure = $null
    try { $null = [SonoShortcutAudit]::Inspect($fixture, $exe) }
    catch { $failure = $_.Exception.ToString() }
    if ($case.Accept) {
        if ($null -ne $failure) { throw "Valid shortcut rejected: $($case.Name): $failure" }
    } else {
        if ($null -eq $failure -or !$failure.Contains($case.Reason)) {
            throw "Invalid shortcut not rejected correctly: $($case.Name): $failure"
        }
    }
    Remove-Item -LiteralPath $fixture
}
Write-Output 'Unicode shortcut target, embedded icon and five actual shortcut regression cases PASS'
python tests/test_branding.py --exe $exe
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Run-Checked (Join-Path $target 'SONOMOTION.exe') '--smoke-test' 120
# Also test the real installed engine's audio/video pipeline and pipe shutdown.
python tests/test_portable_startup.py (Join-Path $target 'SONOMOTION-engine.exe') --with-preview3d
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Run-Checked (Join-Path $target 'SONOMOTION.exe') '--smoke-test' 120
$uninstaller = @(Get-ChildItem -LiteralPath $target -Filter 'unins*.exe')
if ($uninstaller.Count -ne 1) { throw 'Missing installed uninstaller' }
Run-Checked $uninstaller[0].FullName '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART' 120
foreach ($link in $shortcuts) { if (Test-Path -LiteralPath $link) { throw "Shortcut left after uninstall: $link" } }
if ((Test-Path (Join-Path $target 'SONOMOTION.exe')) -or !(Test-Path $sentinel) -or (Get-Content $sentinel -Raw).Trim() -ne 'preserve') { throw 'Uninstall did not preserve user data' }
Write-Output 'Installed desktop window, repeated startup, installed payload and data-safe uninstall PASS'
