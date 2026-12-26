# Isolated copies only. No certificate installation, private keys or signing service.
$ErrorActionPreference = 'Stop'
$verify = "$PSScriptRoot/../stores/verify-windows.ps1"
$source = $null
foreach ($file in @("$PSHOME/pwsh.exe", (Get-Command dotnet.exe).Source, "$PSHOME/System.Management.Automation.dll", (Get-Command git.exe).Source)) {
  if (!(Test-Path -LiteralPath $file)) { continue }
  $signature = Get-AuthenticodeSignature -LiteralPath $file
  if ($signature.Status -eq 'Valid' -and $signature.SignatureType -eq 'Authenticode' -and $signature.TimeStamperCertificate) {
    $source = $file
    $publisher = $signature.SignerCertificate.Thumbprint
    break
  }
}
if (!$source) { throw 'No timestamped, signed test fixture available' }
function Assert-RejectedSignature($path,$expected,$message) {
  try { & $verify -File $path -Thumbprint $expected }
  catch { if ($_.Exception.Message -eq $message) { return }; throw }
  throw "Accepted a bad signature on $path"
}
# Only the certificate store lookup and external signing tool are simulated.
# File replacement and signature validation below use the real Windows APIs.
function Test-SigningTransaction($target,$scenario) {
  $before = (Get-FileHash -LiteralPath $target).Hash
  $calls = [Collections.Generic.List[string]]::new()
  function Get-Item {
    [CmdletBinding()]
    param([string]$LiteralPath,[switch]$Force)
    if ($LiteralPath -eq "Cert:\CurrentUser\My\$publisher") {
      return [pscustomobject]@{HasPrivateKey=$true;NotAfter=(Get-Date).AddDays(1);NotBefore=(Get-Date).AddDays(-1)}
    }
    Microsoft.PowerShell.Management\Get-Item -LiteralPath $LiteralPath -Force:$Force
  }
  function Get-Command {
    [CmdletBinding()]
    param([string]$Name,[string]$CommandType)
    if ($Name -ne 'signtool.exe' -or $CommandType -ne 'Application') { throw 'Unexpected signing tool lookup' }
    return [pscustomobject]@{Source='Invoke-FixtureSigner'}
  }
  function Get-AuthenticodeSignature([string]$LiteralPath) {
    if ($LiteralPath -eq 'Invoke-FixtureSigner') {
      return @{Status='Valid';SignerCertificate=@{Subject='O=Microsoft Corporation, test fixture'}}
    }
    Microsoft.PowerShell.Security\Get-AuthenticodeSignature -LiteralPath $LiteralPath
  }
  function Invoke-FixtureSigner {
    $dest = $args[-1]
    if ($dest -eq $target -or (Split-Path $dest) -ne $work) { throw 'Expected isolated staging copy' }
    $calls.Add($args[0])
    $global:LASTEXITCODE = 0
    if ($args[0] -eq 'sign') {
      if (($args -join ' ') -ne "sign /s My /sha1 $publisher /fd SHA256 /tr https://timestamp.invalid/ /td SHA256 $dest") { throw 'Wrong signing arguments' }
      if ($scenario -ne 'damaged') { [IO.File]::Copy($source,$dest,$true) }
      if ($scenario -eq 'outage') { $global:LASTEXITCODE = 1 }
    } elseif (($args -join ' ') -eq "verify /pa /all /tw $dest") {
      if ($scenario -eq 'verify') { $global:LASTEXITCODE = 1 }
    } else { throw 'Wrong verification arguments' }
  }
  $failure = ''
  try { & "$PSScriptRoot/../stores/sign-windows.ps1" $target $publisher 'https://timestamp.invalid/' }
  catch { $failure = $_.Exception.Message }
  finally { $global:LASTEXITCODE = 0 }
  $expected = @{outage='Signing failed';verify='Signature verification failed';damaged='Missing or invalid embedded signature';success=''}
  if ($failure -ne $expected[$scenario]) { throw "Unexpected result in $scenario ($failure)" }
  $order = if ($scenario -eq 'outage') { 'sign' } else { 'sign,verify' }
  if (($calls -join ',') -ne $order) { throw 'Unexpected operation order' }
  $wanted = if ($scenario -eq 'success') { (Get-FileHash -LiteralPath $source).Hash } else { $before }
  if ((Get-FileHash -LiteralPath $target).Hash -ne $wanted) { throw 'Incorrect output after signing' }
  if (@(Get-ChildItem -LiteralPath $work -Force).Count -ne 1) { throw 'Staging file leaked' }
}
$work = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString('N'))
[IO.Directory]::CreateDirectory($work) | Out-Null
try {
  foreach ($name in @('SONOMOTION.exe','SONOMOTION-engine.exe','SonoSteam.dll','SONOMOTION-Setup-x64.exe')) {
    $path = Join-Path $work $name
    [IO.File]::Copy($source,$path)
    & $verify -File $path -Thumbprint $publisher
    Assert-RejectedSignature $path ('0' * 40) 'Incorrect publisher'
    # Modify a byte in the signed DOS stub without executing the copy.
    $bytes = [IO.File]::ReadAllBytes($path)
    $bytes[80] = $bytes[80] -bxor 1
    [IO.File]::WriteAllBytes($path,$bytes)
    Assert-RejectedSignature $path $publisher 'Missing or invalid embedded signature'
    foreach ($scenario in @('outage','verify','damaged','success')) {
      Test-SigningTransaction $path $scenario
    }
    Remove-Item -LiteralPath $path -Force
    Write-Output "Verified transactional signing flow for $name"
    Write-Output "Verified publisher and rejected tampering for $name"
  }
} finally {
  Remove-Item -LiteralPath $work -Recurse -Force
}
