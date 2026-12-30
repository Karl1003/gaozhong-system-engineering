param(
  [switch]$TrackedOnly
)
$ErrorActionPreference = 'Stop'
$app = Split-Path -Parent $PSScriptRoot
$root = Split-Path -Parent (Split-Path -Parent $app)
$python = (Get-Command python -ErrorAction SilentlyContinue).Source
if (-not $python) { $python = 'python' }

$steps = @(
  @{ name = '配置同步与缓存哈希'; exe = 'pwsh'; args = @('-NoProfile', '-File', 'scripts\build-config.ps1'); cwd = $app },
  @{ name = '渲染'; needsLocal = $true; exe = 'node'; args = @('scripts\check-render.mjs'); cwd = $app },
  @{ name = '生成物与源一致'; needsLocal = $true; exe = 'node'; args = @('scripts\check-generated.mjs'); cwd = $app },
  @{ name = '契约'; needsLocal = $true; exe = $python; args = @('scripts\check-engineering-contract.py'); cwd = $app },
  @{ name = '架构层单一源'; exe = 'node'; args = @('scripts\check-architecture.mjs'); cwd = $app },
  @{ name = '路径'; exe = 'node'; args = @('scripts\check-paths.mjs'); cwd = $app },
  @{ name = '数字'; exe = 'node'; args = @('scripts\check-numbers.mjs'); cwd = $app },
  @{ name = '基底'; exe = 'node'; args = @('scripts\check-bases.mjs'); cwd = $app },
  @{ name = '风格差异'; exe = 'node'; args = @('scripts\check-style-diff.mjs'); cwd = $app },
  @{ name = '动效'; exe = 'node'; args = @('scripts\check-motion.mjs'); cwd = $app },
  @{ name = '归属'; exe = 'node'; args = @('scripts\check-subview-attribution.mjs'); cwd = $app },
  @{ name = '动作'; exe = 'node'; args = @('scripts\check-actions.mjs'); cwd = $app },
  @{ name = '对比度'; exe = 'node'; args = @('scripts\check-contrast.js'); cwd = $app },
  @{ name = '模块大小'; exe = 'node'; args = @('scripts\check-modules.mjs'); cwd = $app },
  @{ name = '首屏预算'; exe = 'node'; args = @('scripts\check-budget.mjs'); cwd = $app },
  @{ name = '引用'; exe = 'node'; args = @('scripts\check-refs.mjs'); cwd = $app },
  @{ name = '学习运行层'; exe = 'node'; args = @('scripts\check-learning.mjs'); cwd = $app },
  @{ name = '学习闭环'; exe = 'node'; args = @('scripts\verify-learning-loop.mjs', '--out', (Join-Path $env:TEMP 'shouzhong-d05-verify')); cwd = $app },
  @{ name = '关系索引'; exe = 'node'; args = @('scripts\check-relations.mjs'); cwd = $app },
  @{ name = '对象连接'; exe = 'node'; args = @('scripts\check-connect.mjs'); cwd = $app },
  @{ name = '导出模型'; exe = 'node'; args = @('scripts\check-export-ui.mjs'); cwd = $app },
  @{ name = '状态源'; exe = 'node'; args = @('scripts\check-state.mjs'); cwd = $app },
  @{ name = '内容契约'; needsLocal = $true; exe = 'node'; args = @('..\content\scripts\validate-content.mjs'); cwd = $app },
  @{ name = '专题源'; exe = 'node'; args = @('scripts\check-topics.mjs'); cwd = $app },
  @{ name = '教材口径'; exe = 'node'; args = @('scripts\check-policy.mjs'); cwd = $app },
  @{ name = '声音策略'; exe = 'node'; args = @('scripts\check-sound.mjs'); cwd = $app },
  @{ name = '系统工程声明'; exe = 'node'; args = @('scripts\check-se-declaration.mjs'); cwd = $app },
  @{ name = '库同步'; exe = 'node'; args = @('学业工作台\应用\scripts\check-library-sync.mjs'); cwd = $root }
)

$rows = @()
$skipped = @()
$failed = 0
$notes = @()
foreach ($s in $steps) {
  if ($TrackedOnly -and $s.needsLocal) { $skipped += $s.name; continue }
  $maxAttempts = if ($s.name -eq '渲染') { 2 } else { 1 }
  $attempt = 0
  $firstFail = ''
  do {
    $attempt++
    if ($attempt -gt 1) { Start-Sleep -Milliseconds 1500 }
    Push-Location $s.cwd
    try {
      $out = & $s.exe @($s.args) 2>&1
      $code = $LASTEXITCODE
    } finally {
      Pop-Location
    }
    $last = ($out | Where-Object { "$_".Trim() } | Select-Object -Last 1)
    if ($attempt -eq 1 -and $code -ne 0) { $firstFail = "$last" }
  } while ($code -ne 0 -and $attempt -lt $maxAttempts)
  if ($code -ne 0) { $failed++ }
  if ($attempt -gt 1) {
    if ($code -eq 0) {
      $last = "$last（第 $attempt 次尝试通过；首次失败：$firstFail）"
      $notes += ("重试记录：$($s.name) 首次失败，重试 " + ($attempt - 1) + " 次后通过")
    } else {
      $last = "$last（重试 " + ($attempt - 1) + " 次仍失败；首次失败：$firstFail）"
      $notes += ("重试记录：$($s.name) 重试 " + ($attempt - 1) + " 次仍失败")
    }
  }
  $rows += [pscustomobject]@{ 项 = $s.name; 结果 = if ($code -eq 0) { 'PASS' } else { 'FAIL' }; 末行 = "$last" }
}

$rows | Format-Table -AutoSize | Out-String -Width 240
if ($notes.Count) { $notes | ForEach-Object { Write-Host $_ } }
if ($skipped.Count) { Write-Host ("已跳过（依赖未入库的料／本地工程总集／content/build／网页版）：" + ($skipped -join '、')) }
$extra = if ($notes.Count) { "；重试 " + $notes.Count + " 项（见上）" } else { '' }
Write-Host ("check-all：{0} 项，FAIL {1}{2}" -f $rows.Count, $failed, $extra)
if ($failed) { exit 1 }