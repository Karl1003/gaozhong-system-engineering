param(
  [switch]$SkipChecks,
  [switch]$VerifyIdempotent
)
$ErrorActionPreference = 'Stop'
$app = Split-Path -Parent $PSScriptRoot
$dagPath = Join-Path $app 'contracts\build-dag.json'
if (-not (Test-Path -LiteralPath $dagPath)) { throw "缺少构建 DAG：$dagPath" }
$dag = Get-Content -LiteralPath $dagPath -Raw -Encoding UTF8 | ConvertFrom-Json
$nodes = @($dag.nodes)

$byId = @{}
foreach ($n in $nodes) {
  if (-not $n.id) { throw 'build-dag 节点缺少 id' }
  if ($byId.ContainsKey($n.id)) { throw "build-dag id 重复：$($n.id)" }
  $byId[$n.id] = $n
}
foreach ($n in $nodes) {
  foreach ($d in @($n.deps)) {
    if ($d -and -not $byId.ContainsKey($d)) { throw "build-dag 节点 $($n.id) 依赖不存在：$d" }
  }
}

$remaining = [System.Collections.Generic.List[object]]::new()
foreach ($n in $nodes) { $remaining.Add($n) }
$done = [System.Collections.Generic.HashSet[string]]::new()
$order = @()
while ($remaining.Count -gt 0) {
  $found = $false
  for ($i = 0; $i -lt $remaining.Count; $i++) {
    $n = $remaining[$i]
    $ready = $true
    foreach ($d in @($n.deps)) {
      if ($d -and -not $done.Contains($d)) { $ready = $false; break }
    }
    if ($ready) {
      $order += $n
      [void]$done.Add($n.id)
      $remaining.RemoveAt($i)
      $found = $true
      break
    }
  }
  if (-not $found) { throw 'build-dag 存在循环依赖' }
}

function Invoke-DagNode([object]$n) {
  $cmd = @($n.cmd)
  if ($cmd.Count -lt 1) { throw "build-dag 节点 $($n.id) 缺少 cmd" }
  $exe = [string]$cmd[0]
  $argv = @()
  if ($cmd.Count -gt 1) { $argv = @($cmd[1..($cmd.Count - 1)]) }
  Push-Location $app
  try {
    & $exe @argv | Out-Host
    $code = $LASTEXITCODE
  } finally {
    Pop-Location
  }
  if ($code -ne 0) { throw "构建步骤失败：$($n.name) ($($n.id)) exit=$code" }
}

function Get-OutputsHash {
  $paths = [System.Collections.Generic.List[string]]::new()
  foreach ($n in $order) {
    foreach ($p in @($n.outputs)) {
      if ($null -ne $p -and ([string]$p).Trim()) { $paths.Add(([string]$p).Trim()) }
    }
  }
  $entries = [System.Collections.Generic.List[string]]::new()
  foreach ($rel in ($paths | Sort-Object -Unique)) {
    $full = Join-Path $app $rel
    if (-not (Test-Path -LiteralPath $full)) { throw "DAG 输出缺失：$rel" }
    $item = Get-Item -LiteralPath $full
    if ($item.PSIsContainer) {
      $files = Get-ChildItem -LiteralPath $full -File -Recurse | Sort-Object FullName
      foreach ($f in $files) {
        $r = [IO.Path]::GetRelativePath($app, $f.FullName).Replace('\', '/')
        $h = (Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
        $entries.Add("$r`t$h")
      }
    } else {
      $r = $rel.Replace('\', '/')
      $h = (Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash.ToLowerInvariant()
      $entries.Add("$r`t$h")
    }
  }
  $joined = $entries -join "`n"
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $bytes = [Text.Encoding]::UTF8.GetBytes($joined)
    $hash = $sha.ComputeHash($bytes)
    $digest = -join ($hash | ForEach-Object { $_.ToString('x2') })
  } finally {
    $sha.Dispose()
  }
  return @{ Digest = $digest; Count = $entries.Count }
}

function Invoke-Dag {
  $idx = 0
  $total = $order.Count
  foreach ($n in $order) {
    $idx++
    Write-Host "[$idx/$total] $($n.name) ($($n.id))"
    Invoke-DagNode $n
  }
}

Invoke-Dag

if ($VerifyIdempotent) {
  $first = Get-OutputsHash
  Write-Host "[verify] 第二次重建并比对 $($first.Count) 个产物"
  Invoke-Dag
  $second = Get-OutputsHash
  if ($first.Digest -ne $second.Digest) {
    throw "构建不幂等：两次产物哈希不一致 $($first.Digest) != $($second.Digest)"
  }
  Write-Host "幂等校验 PASS：$($first.Count) 个产物 SHA256=$($first.Digest.Substring(0, 12))"
}

if (-not $SkipChecks) {
  Push-Location $app
  try {
    & pwsh -NoProfile -File (Join-Path $app 'scripts\check-all.ps1')
    $code = $LASTEXITCODE
  } finally {
    Pop-Location
  }
  if ($code -ne 0) { throw "check-all 未通过 exit=$code" }
}
Write-Host "build-all：完成，$($order.Count) 个构建节点"