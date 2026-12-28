# Opt-in Authenticode signing using an existing certificate in CurrentUser/My.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][string]$File,
  [Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{40}$')][string]$Thumbprint,
  [Parameter(Mandatory)][uri]$TimestampUrl
)
$ErrorActionPreference = 'Stop'
$item = Get-Item -LiteralPath $File -ErrorAction Stop
if ($item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
  throw 'Expected a regular Windows binary'
}
$path = $item.FullName
$native = $item.Name -match '^(sono_engine|store_packs|export_frames|protected_content|disk_budget|profile_lock|audio_preview|upload_stream|candidate_bundle)\.cp\d+-win_amd64\.pyd$'
if (!$native -and (Split-Path -Leaf $path) -notin @('SONOMOTION.exe','SONOMOTION-engine.exe','SonoSteam.dll','SONOMOTION-Setup-x64.exe')) {
  throw 'Select a SonoMotion application component or installer'
}
if (!$TimestampUrl.IsAbsoluteUri -or $TimestampUrl.Scheme -notin @('https','http')) { throw 'Invalid timestamp service' }
$cert = Get-Item -LiteralPath "Cert:\CurrentUser\My\$Thumbprint"
if (!$cert.HasPrivateKey -or $cert.NotAfter -le (Get-Date) -or $cert.NotBefore -gt (Get-Date)) {
  throw 'Missing or expired signing certificate'
}
$tool = (Get-Command signtool.exe -CommandType Application -ErrorAction Stop).Source
$toolSignature = Get-AuthenticodeSignature -LiteralPath $tool
if ($toolSignature.Status -ne 'Valid' -or $toolSignature.SignerCertificate.Subject -notmatch 'O=Microsoft Corporation,') {
  throw 'Use the Microsoft Windows SDK SignTool'
}
# Publish only the verified copy. Timestamp outages leave the input untouched.
$suffix = if ($native) { '.dll' } else { $item.Extension }
$temp = Join-Path $item.DirectoryName ([guid]::NewGuid().ToString('N') + $suffix)
try {
  [IO.File]::Copy($path,$temp)
  & $tool sign /s My /sha1 $Thumbprint /fd SHA256 /tr $TimestampUrl.AbsoluteUri /td SHA256 $temp
  if ($LASTEXITCODE) { throw 'Signing failed' }
  & $tool verify /pa /all /tw $temp
  if ($LASTEXITCODE) { throw 'Signature verification failed' }
  & "$PSScriptRoot/verify-windows.ps1" -File $temp -Thumbprint $Thumbprint
  [IO.File]::Replace($temp,$path,[NullString]::Value)
} finally {
  if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
}
