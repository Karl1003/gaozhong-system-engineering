

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$cfgPath = Join-Path $root 'config\workbench.json'
$layoutPath = Join-Path $root 'config\layout.json'
$jsPath = Join-Path $root 'config\layout.js'

if (-not (Test-Path -LiteralPath $cfgPath)) { throw "缺少配置：$cfgPath" }
if (-not (Test-Path -LiteralPath $layoutPath)) { throw "缺少布局：$layoutPath" }

$cfg = Get-Content -LiteralPath $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json
$layout = Get-Content -LiteralPath $layoutPath -Raw -Encoding UTF8 | ConvertFrom-Json

if ($layout.schema -ne 'workbench/layout-v1') {
  throw "布局 schema 必须为 workbench/layout-v1，当前=$($layout.schema)"
}

$zoneIds = @($cfg.zones | ForEach-Object { $_.id })
if (($zoneIds | Sort-Object -Unique).Count -ne $zoneIds.Count) { throw 'zones 存在重复 id' }

$knownViews = @('home', 'cards', 'methods', 'vis', 'map', 'tables', 'terms', 'textbook', 'quiz', 'verify', 'progress', 'wrong', 'fav', 'comp', 'exam', 'format')
$taskIds = @()
foreach ($t in $cfg.today.tasks) {
  if (-not $t.id) { throw "今日任务缺少 id：$($t.title)" }
  if ($taskIds -contains $t.id) { throw "今日任务 id 重复：$($t.id)" }
  $taskIds += $t.id
  if ($t.view) {
    if ($t.zone -ne 'knowledge') { throw "任务 $($t.id) 的 view 只支持 knowledge 区；当前=$($t.zone)" }
    if ($knownViews -notcontains $t.view) { throw "任务 $($t.id) 的 view 不在知识库 16 视图内：$($t.view)" }
  }
}

$expected = @{ 'today.tasks' = $taskIds; 'today.zones' = $zoneIds }

foreach ($slot in $layout.slots) {
  if (-not $slot.id) { throw '布局槽位缺少 id' }
  if (-not $expected.ContainsKey($slot.id)) { throw "未知槽位：$($slot.id)" }
  $order = @($slot.order)
  $want = @($expected[$slot.id])
  $dup = @($order | Group-Object | Where-Object { $_.Count -gt 1 })
  if ($dup.Count -gt 0) { throw "槽位 $($slot.id) 顺序里有重复 id：$($dup.Name -join ',')" }
  $unknown = @($order | Where-Object { $want -notcontains $_ })
  if ($unknown.Count -gt 0) { throw "槽位 $($slot.id) 引用了不存在的模块：$($unknown -join ',')" }
  $missing = @($want | Where-Object { $order -notcontains $_ })
  if ($missing.Count -gt 0) { throw "槽位 $($slot.id) 漏了模块：$($missing -join ',')" }
  if ($order.Count -ne $want.Count) { throw "槽位 $($slot.id) 数量不一致：order=$($order.Count) want=$($want.Count)" }
}

$json = $layout | ConvertTo-Json -Depth 20
$header = @"
/* 守中致通 · 学业工作台 · 布局（自动生成，勿手改）
   源：config/layout.json + config/workbench.json
   生成：$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
*/
window.WORKBENCH_LAYOUT =
"@
$content = $header + "`r`n" + $json + ";`r`n"
Set-Content -LiteralPath $jsPath -Value $content -Encoding utf8 -NoNewline

Write-Host "OK  layout.js 已生成  slots=$($layout.slots.Count)  tasks=$($taskIds.Count)  zones=$($zoneIds.Count)"
