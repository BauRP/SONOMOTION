# Run from a Windows x64 Developer PowerShell. Never signs or uploads.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('Steam','Microsoft')][string]$Channel,
  [Parameter(Mandatory)][string]$Base,
  [Parameter(Mandatory)][string]$Config,
  [Parameter(Mandatory)][string]$Source,
  [Parameter(Mandatory)][string]$Destination,
  [string]$SteamSdk
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot
$Base = (Resolve-Path -LiteralPath $Base).Path
if (Test-Path -LiteralPath $Destination) { throw 'Choose an unused destination' }
foreach ($item in @('SONOMOTION-engine.exe','WebView2Loader.dll','_internal/Визуализации')) {
  if (!(Test-Path -LiteralPath (Join-Path $Base $item))) { throw "Missing base component $item" }
}
foreach ($item in @('packs','SonoSteam.dll','steam_api64.dll','steam_appid.txt','store-previews.zip')) {
  if (Test-Path -LiteralPath (Join-Path $Base $item)) { throw "Use a clean standard build without $item" }
}
if ($Channel -eq 'Steam') {
  $SteamSdk = (Resolve-Path -LiteralPath $SteamSdk).Path
  Get-Command cl.exe -ErrorAction Stop | Out-Null
}
python "$PSScriptRoot/prepare.py" $Channel $Config $Source $Destination --base "$Base"
if ($LASTEXITCODE) { throw 'Catalog preparation failed' }
$stage = (Resolve-Path -LiteralPath $Destination).Path
$work = Join-Path $stage 'private'
$main = Join-Path $stage 'main'
New-Item -ItemType Directory -Path $work | Out-Null
Move-Item -LiteralPath "$stage/catalog.json" -Destination "$work/catalog.json"
dotnet build "$repo/desktop/SONOMOTION.csproj" -c Release -o "$work/host" "-p:StoreChannel=$Channel" "-p:StoreCatalog=$work/catalog.json"
if ($LASTEXITCODE) { throw 'Store host build failed' }
if ($Channel -eq 'Steam') {
  Push-Location $work
  try {
    cl.exe /nologo /LD /EHsc /O2 /MT "/I$SteamSdk/public" "$PSScriptRoot/steam.cpp" "$SteamSdk/redistributable_bin/win64/steam_api64.lib" /link /OUT:SonoSteam.dll
    if ($LASTEXITCODE) { throw 'Steam adapter build failed' }
    Copy-Item -LiteralPath 'SonoSteam.dll',"$SteamSdk/redistributable_bin/win64/steam_api64.dll" -Destination "$work/host"
  } finally { Pop-Location }
}
Copy-Item -LiteralPath $Base -Destination $main -Recurse
Copy-Item "$work/host/*" -Destination $main -Recurse -Force
Move-Item -LiteralPath "$stage/store-previews.zip" -Destination $main
Get-ChildItem -LiteralPath $main -Recurse -File -Filter '*.pdb' | ForEach-Object {
  $relative = $_.FullName.Substring($main.Length + 1)
  $target = Join-Path "$work/symbols" $relative
  New-Item -ItemType Directory -Force -Path (Split-Path $target) | Out-Null
  Move-Item -LiteralPath $_.FullName -Destination $target
}
Write-Output "Base files: $main. Never upload the private or parent folders."
