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
Run-Checked $Setup ('/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /TASKS="desktopicon" /DIR="' + $target + '"') 180
$inventory = Get-Content -Raw -Encoding utf8 (Join-Path $target 'PACKAGE-INVENTORY.json') | ConvertFrom-Json
foreach ($entry in $inventory.files) {
    $p = Join-Path $target $entry.path
    if (!(Test-Path -LiteralPath $p -PathType Leaf)) { throw "Missing installed file: $p" }
    if ((Get-Item -LiteralPath $p).Length -ne $entry.bytes -or (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLowerInvariant() -cne $entry.sha256) { throw "Installed file mismatch: $p" }
}
$shell = New-Object -ComObject WScript.Shell
$exe = Join-Path $target 'SONOMOTION.exe'
$shortcuts = @(
    (Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'SONOMOTION.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Programs')) 'SONOMOTION\SONOMOTION.lnk')
)
foreach ($link in $shortcuts) {
    if (!(Test-Path -LiteralPath $link -PathType Leaf)) { throw "Missing shortcut: $link" }
    $shortcut = $shell.CreateShortcut($link)
    $iconParts = $shortcut.IconLocation -split ',(?=[^,]*$)', 2
    if ($shortcut.TargetPath -ne $exe -or $iconParts.Count -ne 2 -or
        $iconParts[0].Trim().Trim('"') -ne $exe -or $iconParts[1].Trim() -ne '0') {
        throw "Wrong shortcut target or icon: $link"
    }
}
python tests/test_branding.py --exe $exe
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Run-Checked (Join-Path $target 'SONOMOTION.exe') '--smoke-test' 120
# Also test the real installed engine's audio/video pipeline and pipe shutdown.
python tests/test_portable_startup.py (Join-Path $target 'SONOMOTION-engine.exe')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Run-Checked (Join-Path $target 'SONOMOTION.exe') '--smoke-test' 120
$uninstaller = @(Get-ChildItem -LiteralPath $target -Filter 'unins*.exe')
if ($uninstaller.Count -ne 1) { throw 'Missing installed uninstaller' }
Run-Checked $uninstaller[0].FullName '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART' 120
foreach ($link in $shortcuts) { if (Test-Path -LiteralPath $link) { throw "Shortcut left after uninstall: $link" } }
if ((Test-Path (Join-Path $target 'SONOMOTION.exe')) -or !(Test-Path $sentinel) -or (Get-Content $sentinel -Raw).Trim() -ne 'preserve') { throw 'Uninstall did not preserve user data' }
Write-Output 'Installed desktop window, repeated startup, installed payload and data-safe uninstall PASS'
