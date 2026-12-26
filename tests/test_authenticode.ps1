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
    Write-Output "Verified publisher and rejected tampering for $name"
  }
} finally {
  Remove-Item -LiteralPath $work -Recurse -Force
}
