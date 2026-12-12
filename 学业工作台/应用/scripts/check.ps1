

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$version = (Get-Content -LiteralPath (Join-Path $root 'VERSION') -Raw -Encoding UTF8).Trim()
$cfg = Get-Content -LiteralPath (Join-Path $root 'config\workbench.json') -Raw -Encoding UTF8 | ConvertFrom-Json

function Resolve-ZonePath([string]$entry) {
  if ([string]::IsNullOrWhiteSpace($entry)) { return $null }
  if ($entry -match '^file://') {
    try { return ([System.Uri]$entry).LocalPath } catch { return $null }
  }
  if ($entry -match '^[A-Za-z]:[\\/]') { return [System.IO.Path]::GetFullPath($entry) }
  return [System.IO.Path]::GetFullPath((Join-Path $root $entry))
}

$results = @()
foreach ($z in $cfg.zones) {
  $path = Resolve-ZonePath ([string]$z.entry)
  $exists = $false
  $size = 0
  $hash = ''
  if ($path -and (Test-Path -LiteralPath $path -PathType Leaf)) {
    $exists = $true
    $item = Get-Item -LiteralPath $path
    $size = $item.Length
    $hash = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash
  }
  $results += [pscustomobject]@{
    id      = [string]$z.id
    name    = [string]$z.name
    version = [string]$z.version
    entry   = [string]$z.entry
    path    = [string]$path
    exists  = $exists
    size    = $size
    hash    = $hash
  }
}

$missing = @($results | Where-Object { -not $_.exists })
$ok = ($missing.Count -eq 0)
$health = [ordered]@{
  ok        = $ok
  checkedAt = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
  appVersion = $version
  total     = $results.Count
  connected = ($results.Count - $missing.Count)
  zones     = $results
}
$json = $health | ConvertTo-Json -Depth 8
$utf8 = New-Object System.Text.UTF8Encoding($false)
$runtime = Join-Path $root 'runtime'
if (-not (Test-Path -LiteralPath $runtime)) { New-Item -ItemType Directory -Path $runtime | Out-Null }
[IO.File]::WriteAllText((Join-Path $runtime 'health.json'), $json, $utf8)
$js = "/* 守中致通 · 学业工作台 · 自动生成，勿手改`r`n   源：scripts/check.ps1`r`n   生成：$($health.checkedAt)`r`n*/`r`nwindow.WORKBENCH_HEALTH = " + $json + ";`r`n"
[IO.File]::WriteAllText((Join-Path $runtime 'health.js'), $js, $utf8)

$log = "[{0}] ok={1} connected={2}/{3}" -f $health.checkedAt, $ok, $health.connected, $health.total
Add-Content -LiteralPath (Join-Path $runtime 'check.log') -Value $log -Encoding utf8

$results | Select-Object id, name, version, exists, size, @{n='hash16';e={ if($_.hash){$_.hash.Substring(0,16)}else{''} }} | Format-Table -AutoSize | Out-String -Width 200 | Write-Host
if (-not $ok) {
  Write-Warning ("缺失： " + (($missing | ForEach-Object { $_.id + ' -> ' + $_.path }) -join '; '))
} else {
  Write-Host ("OK  三位入口均可访问  checkedAt={0}" -f $health.checkedAt)
}
