# Verify the exact publisher and embedded timestamp, including after copying a release.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][string]$File,
  [Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{40}$')][string]$Thumbprint
)
$ErrorActionPreference = 'Stop'
$item = Get-Item -LiteralPath $File -Force
if ($item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
  throw 'Expected a regular Windows binary'
}
$result = Get-AuthenticodeSignature -LiteralPath $item.FullName
if ($result.Status -ne 'Valid' -or $result.SignatureType -ne 'Authenticode') {
  throw 'Missing or invalid embedded signature'
}
if ($result.SignerCertificate.Thumbprint -ne $Thumbprint) { throw 'Incorrect publisher' }
if (!$result.TimeStamperCertificate) { throw 'Missing timestamp' }
