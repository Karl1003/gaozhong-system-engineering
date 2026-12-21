param(
  [string]$Repo = 'E:\高中系统工程',
  [string]$Remote = 'origin',
  [string]$Branch = 'main',
  [int]$MaxAttempts = 10
)
$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath $Repo
for ($i = 1; $i -le $MaxAttempts; $i++) {
  $out = & git -c http.connectTimeout=20 -c http.version=HTTP/1.1 push $Remote $Branch 2>&1
  if ($LASTEXITCODE -eq 0) {
    $sha = (& git rev-parse --short HEAD).Trim()
    Write-Output "PUSH_OK attempt=$i head=$sha"
    exit 0
  }
  $last = ($out | Select-Object -Last 1) -replace '^fatal:\s*', ''
  Write-Output "PUSH_RETRY $i/$MaxAttempts $last"
  Start-Sleep -Seconds 2
}
Write-Error "PUSH_FAILED after $MaxAttempts attempts"
exit 1