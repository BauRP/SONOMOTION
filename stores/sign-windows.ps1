# Opt-in Authenticode signing using an existing certificate in CurrentUser/My.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][string]$File,
  [Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{40}$')][string]$Thumbprint,
  [Parameter(Mandatory)][uri]$TimestampUrl
)
$ErrorActionPreference = 'Stop'
$path = (Get-Item -LiteralPath $File -ErrorAction Stop).FullName
if ((Split-Path -Leaf $path) -notin @('SONOMOTION.exe','SONOMOTION-engine.exe','SonoSteam.dll','SONOMOTION-Setup-x64.exe')) {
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
& $tool sign /s My /sha1 $Thumbprint /fd SHA256 /tr $TimestampUrl.AbsoluteUri /td SHA256 $path
if ($LASTEXITCODE) { throw 'Signing failed' }
& $tool verify /pa /all /tw $path
if ($LASTEXITCODE) { throw 'Signature verification failed' }
$result = Get-AuthenticodeSignature -LiteralPath $path
if ($result.Status -ne 'Valid' -or $result.SignerCertificate.Thumbprint -ne $Thumbprint -or !$result.TimeStamperCertificate) {
  throw 'Missing timestamp or incorrect signer'
}
