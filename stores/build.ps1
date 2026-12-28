# Run from a Windows x64 Developer PowerShell. Optionally signs Windows binaries. Never uploads.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('Steam','Microsoft')][string]$Channel,
  [Parameter(Mandatory)][string]$Base,
  [Parameter(Mandatory)][string]$Config,
  [Parameter(Mandatory)][string]$Source,
  [Parameter(Mandatory)][string]$Destination,
  [Parameter(Mandatory)][string]$CatalogKey,
  [string]$SteamSdk,
  [string]$Thumbprint,
  [uri]$TimestampUrl,
  [switch]$CommercialRelease
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot
if ($CommercialRelease -and (!$Thumbprint -or !$TimestampUrl)) {
  throw 'Commercial release requires an Authenticode publisher and timestamp service. Omit -CommercialRelease for a local test.'
}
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
if ([bool]$Thumbprint -ne [bool]$TimestampUrl) { throw 'Provide both signing parameters' }
python "$repo/package_inventory.py" verify "$Base"
if ($LASTEXITCODE) { throw 'Invalid base inventory' }
python "$repo/release_checks/audit_protection.py" "$Base"
if ($LASTEXITCODE -ne 0) { throw 'Unprotected base package' }
python "$PSScriptRoot/prepare.py" $Channel $Config $Source $Destination --base "$Base"
if ($LASTEXITCODE) { throw 'Catalog preparation failed' }
$stage = (Resolve-Path -LiteralPath $Destination).Path
$work = Join-Path $stage 'private'
$main = Join-Path $stage 'main'
New-Item -ItemType Directory -Path $work -Force | Out-Null
Copy-Item -LiteralPath $Base -Destination $main -Recurse
Move-Item -LiteralPath "$main/PACKAGE-INVENTORY.json" -Destination "$work/base-inventory.json"
Move-Item -LiteralPath "$stage/catalog.json" -Destination "$work/catalog.json"
if ($Channel -eq 'Steam') {
  Push-Location $work
  try {
    cl.exe /nologo /LD /EHsc /O2 /MT "/I$SteamSdk/public" "$PSScriptRoot/steam.cpp" "$SteamSdk/redistributable_bin/win64/steam_api64.lib" /link /OUT:SonoSteam.dll
    if ($LASTEXITCODE) { throw 'Steam adapter build failed' }
    Copy-Item -LiteralPath 'SonoSteam.dll',"$SteamSdk/redistributable_bin/win64/steam_api64.dll" -Destination $main
  } finally { Pop-Location }
}
if ($Thumbprint) {
  & "$PSScriptRoot/sign-windows.ps1" "$main/SONOMOTION-engine.exe" $Thumbprint $TimestampUrl
  $modules = @('sono_engine','store_packs','export_frames','protected_content','disk_budget','profile_lock','audio_preview','upload_stream','candidate_bundle')
  foreach ($module in $modules) {
    $binary = @(Get-ChildItem -LiteralPath "$main/_internal" -File -Filter "$module.*.pyd")
    if ($binary.Count -ne 1) { throw "Missing native module $module" }
    & "$PSScriptRoot/sign-windows.ps1" ($binary[0].FullName) $Thumbprint $TimestampUrl
  }
  if ($Channel -eq 'Steam') {
    & "$PSScriptRoot/sign-windows.ps1" "$main/SonoSteam.dll" $Thumbprint $TimestampUrl
  }
}
python "$PSScriptRoot/seal.py" "$stage" "$CatalogKey"
if ($LASTEXITCODE) { throw 'Catalog signing failed' }
dotnet build "$repo/desktop/SONOMOTION.csproj" -c Release -o "$work/host" "-p:StoreChannel=$Channel" "-p:StoreCatalog=$work/sealed.json"
if ($LASTEXITCODE) { throw 'Store host build failed' }
& "$repo/release_checks/protect_host.ps1" -HostDirectory "$work/host" -PrivateDirectory "$work/host-map"
Copy-Item "$work/host/*" -Destination $main -Recurse -Force
Move-Item -LiteralPath "$stage/store-previews.zip" -Destination $main
Get-ChildItem -LiteralPath $main -Recurse -File -Filter '*.pdb' | ForEach-Object {
  $relative = $_.FullName.Substring($main.Length + 1)
  $target = Join-Path "$work/symbols" $relative
  New-Item -ItemType Directory -Force -Path (Split-Path $target) | Out-Null
  Move-Item -LiteralPath $_.FullName -Destination $target
}
if ($Thumbprint) {
  & "$PSScriptRoot/sign-windows.ps1" "$main/SONOMOTION.exe" $Thumbprint $TimestampUrl
} else {
  Write-Warning 'Test build only. Authenticode signing was not requested.'
}
python "$repo/release_guard.py" "$main"
if ($LASTEXITCODE) { throw 'Private files in store build' }
$verification = Start-Process -FilePath "$main/SONOMOTION.exe" -ArgumentList '--verify-store-files' -PassThru -Wait
if ($verification.ExitCode -ne 0) { throw 'Store application rejected the signed catalog or runtime files' }
Write-Output "Base files: $main. Never upload the private or parent folders."
