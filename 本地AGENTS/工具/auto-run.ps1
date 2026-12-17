[CmdletBinding()]
param(
  [ValidateSet('all', 'change', 'daily', 'weekly', 'report')]
  [string]$Mode = 'all',
  [switch]$DryRun,
  [switch]$Force,
  [switch]$InstallTask,
  [switch]$UninstallTask
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$PlanFile = Join-Path $Root '本地AGENTS\auto-plan.json'
$App = Join-Path $Root '学业工作台\应用'
$TaskName = '高中系统工程-每日自动巡检'
$TaskTime = '20:30'

if ($InstallTask) {
  $pwsh = (Get-Command pwsh -ErrorAction Stop).Source
  $action = New-ScheduledTaskAction -Execute $pwsh -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Mode all" -WorkingDirectory $Root
  $trigger = New-ScheduledTaskTrigger -Daily -At $TaskTime
  Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Description '高中系统工程每日自动巡检：按 auto-plan.json 运行到期工作流' -Force | Out-Null
  Write-Output "已注册计划任务：$TaskName · 每日 $TaskTime"
  exit 0
}
if ($UninstallTask) {
  $task = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
  if (-not $task) { Write-Output "计划任务不存在：$TaskName"; exit 0 }
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  Write-Output "已移除计划任务：$TaskName"
  exit 0
}

if (-not (Test-Path -LiteralPath $PlanFile)) {
  Write-Output "FAIL 缺少计划文件：$PlanFile"
  exit 1
}
$plan = Get-Content -LiteralPath $PlanFile -Raw -Encoding UTF8 | ConvertFrom-Json -AsHashtable
$stateRel = if ($plan.stateFile) { $plan.stateFile } else { '学业工作台/工作台账/自动化状态.json' }
$stateFile = Join-Path $Root ($stateRel -replace '/', '\')
$state = @{}
if (Test-Path -LiteralPath $stateFile) {
  try {
    $loaded = Get-Content -LiteralPath $stateFile -Raw -Encoding UTF8 | ConvertFrom-Json -AsHashtable
    if ($loaded) { $state = $loaded }
  } catch {
    Write-Output "WARN 状态文件无法解析，按首次运行处理：$stateFile"
  }
}

function Get-TreeHash([string[]]$RelativeDirs) {
  $items = foreach ($rel in $RelativeDirs) {
    $dir = Join-Path $Root ($rel -replace '/', '\')
    if (Test-Path -LiteralPath $dir) {
      Get-ChildItem -LiteralPath $dir -Recurse -File -ErrorAction SilentlyContinue
    }
  }
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    foreach ($file in ($items | Sort-Object FullName)) {
      $rel = $file.FullName.Substring($Root.Length).TrimStart('\')
      $nameBytes = [System.Text.Encoding]::UTF8.GetBytes($rel + "`n")
      [void]$sha.TransformBlock($nameBytes, 0, $nameBytes.Length, $null, 0)
      $bytes = [System.IO.File]::ReadAllBytes($file.FullName)
      if ($bytes.Length -gt 0) { [void]$sha.TransformBlock($bytes, 0, $bytes.Length, $null, 0) }
    }
    [void]$sha.TransformFinalBlock([byte[]]::new(0), 0, 0)
    ([BitConverter]::ToString($sha.Hash) -replace '-', '').ToLowerInvariant()
  } finally {
    $sha.Dispose()
  }
}

$now = Get-Date
$today = $now.ToString('yyyy-MM-dd')
$monday = $now.Date.AddDays(-(([int]$now.DayOfWeek + 6) % 7))
$weekKey = $monday.ToString('yyyy-MM-dd')
$sourceHash = (Get-TreeHash @(
  '学业工作台/应用/src',
  '学业工作台/应用/styles',
  '学业工作台/应用/contracts',
  '学业工作台/应用/scripts',
  '学业工作台/content',
  '学业工作台/源'
))
$skillsHash = Get-TreeHash @('本地AGENTS/.skills', '本地AGENTS/skill-packs.json')

$selected = switch ($Mode) {
  'all' { @('week', 'skills', 'source', 'day') }
  'change' { @('source', 'skills') }
  'daily' { @('day') }
  'weekly' { @('week') }
  'report' { @() }
}
$forceNow = [bool]$Force -or $Mode -eq 'weekly'

$due = @()
foreach ($rule in @($plan.rules)) {
  if ($selected -notcontains $rule.check) { continue }
  $reason = ''
  switch ($rule.check) {
    'week' { if ($forceNow -or $state.lastWeeklyKey -ne $weekKey) { $reason = "本周未执行（$weekKey）" } }
    'skills' { if ($forceNow -or $state.lastSkillsFingerprint -ne $skillsHash) { $reason = '技能目录有变化或首次运行' } }
    'source' { if ($forceNow -or $state.lastFingerprint -ne $sourceHash) { $reason = '源码/内容/契约有变化或首次运行' } }
    'day' { if ($forceNow -or $state.lastDailyDate -ne $today) { $reason = "今日未执行（$today）" } }
  }
  if ($reason) { $due += @{ rule = $rule; reason = $reason } }
}

if ($Mode -eq 'report') {
  Write-Output "自动计划报告 · $today · 周键 $weekKey"
  Write-Output "源码指纹：$($sourceHash.Substring(0, 12)) · 状态记录：$($state.lastFingerprint)"
  Write-Output "技能指纹：$($skillsHash.Substring(0, 12)) · 状态记录：$($state.lastSkillsFingerprint)"
  Write-Output "上次日检：$($state.lastDailyDate) · 上次周检周键：$($state.lastWeeklyKey)"
  if ($state.lastRun) { Write-Output ("上次运行：" + ($state.lastRun | ConvertTo-Json -Compress)) }
  exit 0
}

if (-not $due.Count) {
  Write-Output "自动运行：无到期规则（$Mode）"
  exit 0
}

$state.schema = 'workbench/automation-state/v1'
$passed = 0
$failed = 0
$covered = @()
foreach ($item in $due) {
  $rule = $item.rule
  $workflow = $rule.workflow
  $trigger = "auto-$($rule.id)"
  if ($covered -contains $rule.id) {
    Write-Output "跳过 $($rule.id)：已被本轮较早规则覆盖"
    continue
  }
  if ($DryRun) {
    Write-Output "[dry] $($rule.id) → $workflow · $($item.reason)"
    if ($rule.supersedes) { $covered += @($rule.supersedes) }
    continue
  }
  Write-Output "触发 $($rule.id) → $workflow · $($item.reason)"
  $started = Get-Date
  Push-Location -LiteralPath $App
  try {
    & node 'scripts\run-workflow.mjs' $workflow '--trigger' $trigger
    $code = $LASTEXITCODE
  } finally {
    Pop-Location
  }
  $elapsed = [int]((Get-Date) - $started).TotalMilliseconds
  $state.updatedAt = (Get-Date).ToString('o')
  if ($code -eq 0) {
    $passed++
    $state.lastRun = @{ rule = $rule.id; workflow = $workflow; ok = $true; at = (Get-Date).ToString('o'); ms = $elapsed }
    if ($rule.supersedes) { $covered += @($rule.supersedes) }
    if ($rule.check -eq 'week') {
      $state.lastWeeklyKey = $weekKey
      if (@($rule.supersedes) -contains 'daily-checkin') { $state.lastDailyDate = $today }
      if (@($rule.supersedes) -contains 'source-change') { $state.lastFingerprint = $sourceHash }
      if (@($rule.supersedes) -contains 'skills-change') { $state.lastSkillsFingerprint = $skillsHash }
    } elseif ($rule.check -eq 'day') {
      $state.lastDailyDate = $today
    } elseif ($rule.check -eq 'source') {
      $state.lastFingerprint = $sourceHash
    } elseif ($rule.check -eq 'skills') {
      $state.lastSkillsFingerprint = $skillsHash
    }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $stateFile) | Out-Null
    Set-Content -LiteralPath $stateFile -Value ($state | ConvertTo-Json -Depth 8) -Encoding UTF8
  } else {
    $failed++
    $state.lastRun = @{ rule = $rule.id; workflow = $workflow; ok = $false; at = (Get-Date).ToString('o'); ms = $elapsed }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $stateFile) | Out-Null
    Set-Content -LiteralPath $stateFile -Value ($state | ConvertTo-Json -Depth 8) -Encoding UTF8
    Write-Output "自动运行：FAIL $workflow（退出码 $code），停止后续规则"
    break
  }
}
Write-Output ("自动运行：PASS {0} / FAIL {1}" -f $passed, $failed)
if ($failed) { exit 1 }