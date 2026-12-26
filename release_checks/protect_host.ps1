# Operate only on a disposable build output, before Authenticode signing.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][string]$HostDirectory,
  [Parameter(Mandatory)][string]$PrivateDirectory
)
$ErrorActionPreference = 'Stop'
$inputDir = (Resolve-Path -LiteralPath $HostDirectory).Path
$exe = Join-Path $inputDir 'SONOMOTION.exe'
if (!(Test-Path -LiteralPath $exe -PathType Leaf)) { throw 'Missing host binary' }
$work = [IO.Path]::GetFullPath($PrivateDirectory)
if ($work.StartsWith($inputDir + '\', [StringComparison]::OrdinalIgnoreCase) -or $work -eq $inputDir) {
    throw 'Private output must be outside the host directory'
}
New-Item -ItemType Directory -Path $work -ErrorAction Stop | Out-Null
$packages = Join-Path $work 'packages'
& nuget.exe install Obfuscar -Version 2.2.48 -Source https://api.nuget.org/v3/index.json -NonInteractive -OutputDirectory $packages -ExcludeVersion
if ($LASTEXITCODE) { throw 'Obfuscar installation failed' }
$tool = Join-Path $packages 'Obfuscar/tools/Obfuscar.Console.exe'
$path = [Security.SecurityElement]::Escape($inputDir)
$xml = @"
<Obfuscator>
  <Var name="InPath" value="$path" />
  <Var name="OutPath" value="out" />
  <Var name="KeepPublicApi" value="true" />
  <Var name="HidePrivateApi" value="true" />
  <Var name="RenameProperties" value="false" />
  <Var name="HideStrings" value="false" />
  <Var name="SuppressIldasm" value="false" />
  <Var name="OptimizeMethods" value="false" />
  <Module file="$path\SONOMOTION.exe" />
</Obfuscator>
"@
Push-Location $work
try {
    Set-Content -LiteralPath 'host.xml' -Value $xml -Encoding utf8
    & $tool host.xml
    if ($LASTEXITCODE) { throw 'Host protection failed' }
    $binary = Join-Path $work 'out/SONOMOTION.exe'
    $map = Join-Path $work 'out/Mapping.txt'
    if (!(Test-Path -LiteralPath $map) -or !(Get-Item -LiteralPath $map).Length) { throw 'Missing name map' }
    if ((Get-FileHash $exe).Hash -eq (Get-FileHash $binary).Hash) { throw 'Unchanged host' }
    Copy-Item -LiteralPath $binary -Destination $exe -Force
    (Get-FileHash $exe).Hash | Set-Content -LiteralPath 'host-before-signing.sha256'
} finally { Pop-Location }
