param(
  [switch]$Gates
)

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$script:passCount = 0
$script:failCount = 0

function Report {
  param([string]$Name, [bool]$Ok, [string]$Detail = '')
  $line = $Name
  if ($Detail) { $line = "$Name — $Detail" }
  if ($Ok) {
    $script:passCount++
    Write-Host "[PASS] $line"
  } else {
    $script:failCount++
    Write-Host "[FAIL] $line"
  }
}

function Read-Utf8 {
  param([string]$Rel)
  $p = Join-Path $root $Rel
  if (-not (Test-Path -LiteralPath $p)) { return $null }
  return [System.IO.File]::ReadAllText($p, [System.Text.Encoding]::UTF8)
}

Write-Host "接管体检 · $root"

Write-Host ''
Write-Host '== 1. 运行环境 =='
$pwshCmd = Get-Command pwsh -ErrorAction SilentlyContinue
$pwshVer = ''
if ($pwshCmd) { $pwshVer = (& pwsh -NoProfile -Command '$PSVersionTable.PSVersion.ToString()' 2>$null | Select-Object -First 1) }
Report 'pwsh 7+' ($null -ne $pwshCmd -and $pwshVer -match '^7\.|^[89]\.') $(if ($pwshVer) { "pwsh $pwshVer" } else { '未找到 pwsh（需 PowerShell 7+）' })

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
$nodeVer = ''
if ($nodeCmd) { $nodeVer = (& node -v 2>$null | Select-Object -First 1) }
$nodeMajor = 0
if ($nodeVer -match '^v?(\d+)') { $nodeMajor = [int]$Matches[1] }
Report 'Node 20+' ($nodeMajor -ge 20) $(if ($nodeVer) { "node $nodeVer" } else { '未找到 node' })

$pyCmd = Get-Command python -ErrorAction SilentlyContinue
$pyVer = ''
if ($pyCmd) { $pyVer = (& python --version 2>&1 | Out-String).Trim() }
Report 'Python 3' ($null -ne $pyCmd -and $pyVer -match 'Python 3\.') $(if ($pyVer) { $pyVer } else { '未找到 python' })

$gitCmd = Get-Command git -ErrorAction SilentlyContinue
$gitVer = ''
if ($gitCmd) { $gitVer = (& git --version 2>$null | Select-Object -First 1) }
Report 'Git' ($null -ne $gitCmd) $(if ($gitVer) { $gitVer } else { '未找到 git' })

Write-Host ''
Write-Host '== 2. 核心入口 =='
$coreEntries = @(
  'AGENTS.md',
  '本地AGENTS\AGENTS.md',
  '本地AGENTS\接管协议.md',
  '本地AGENTS\接手卡.json',
  '本地AGENTS\上下文入口.md',
  '本地AGENTS\工作框架.md',
  '本地AGENTS\避坑清单.md',
  '本地AGENTS\现在.md',
  '本地AGENTS\工程现状.md',
  '本地AGENTS\决策台账.md',
  '本地AGENTS\重启包.md',
  '本地AGENTS\主线与支线.md',
  '学业工作台\工作台账\未完成.md',
  '学业工作台\更新日志.md',
  '学业工作台\应用\VERSION',
  '学业工作台\应用\config\workbench.json',
  '学业工作台\应用\contracts\build-dag.json',
  '学业工作台\应用\contracts\gate-catalog.json'
)
$missingCore = @($coreEntries | Where-Object { -not (Test-Path -LiteralPath (Join-Path $root $_)) })
$detail = ''
if ($missingCore.Count -gt 0) { $detail = '缺：' + ($missingCore -join '、') }
Report "核心入口（$($coreEntries.Count) 件）" ($missingCore.Count -eq 0) $detail

Write-Host ''
Write-Host '== 3. 平台入口指针 =='
$pointerFiles = @(
  'CODEBUDDY.md',
  '.codebuddy\rules\project.md',
  'CLAUDE.md',
  'GEMINI.md',
  '.cursor\rules\00-takeover.mdc',
  '.github\copilot-instructions.md',
  '.trae\rules\project_rules.md',
  '.qoder\rules\project.md',
  '.clinerules\00-takeover.md',
  '.windsurf\rules\00-takeover.md'
)
$badPointers = @()
foreach ($rel in $pointerFiles) {
  $text = Read-Utf8 $rel
  if ($null -eq $text -or $text -notmatch 'AGENTS\.md' -or $text -notmatch '接管协议\.md' -or $text -notmatch '接管体检\.ps1') {
    $badPointers += $rel
  }
}
$detail = ''
if ($badPointers.Count -gt 0) { $detail = '缺或未指向协议：' + ($badPointers -join '、') }
Report "平台指针（$($pointerFiles.Count) 个）" ($badPointers.Count -eq 0) $detail

Write-Host ''
Write-Host '== 4. 版本一致 =='
$verText = Read-Utf8 '学业工作台\应用\VERSION'
$ver = ''
if ($verText) { $ver = $verText.Trim() }
Report 'VERSION 可读' ($ver -ne '') $(if ($ver) { "版本 $ver" } else { 'VERSION 为空或缺失' })

$wb = Read-Utf8 '学业工作台\应用\config\workbench.json'
$wbVer = ''
if ($wb) {
  try { $wbVer = ([string]((ConvertFrom-Json $wb).product.version)).Trim() } catch { $wbVer = '' }
}
Report 'workbench.json 版本一致' ($wbVer -eq $ver -and $ver -ne '') $(if ($wbVer) { "product.version=$wbVer" } else { '读不出 product.version' })

$headerChecks = @(
  @{ Rel = '本地AGENTS\现在.md'; Lines = 24 },
  @{ Rel = '学业工作台\更新日志.md'; Lines = 24 },
  @{ Rel = '本地AGENTS\工程现状.md'; Lines = 16 }
)
$badHeaders = @()
foreach ($h in $headerChecks) {
  $text = Read-Utf8 $h.Rel
  $head = ''
  if ($text) { $head = (($text -split "\r?\n") | Select-Object -First $h.Lines) -join "`n" }
  if (-not $ver -or $head -notmatch [regex]::Escape($ver)) { $badHeaders += $h.Rel }
}
$detail = ''
if ($badHeaders.Count -gt 0) { $detail = '版本头未含当前版本：' + ($badHeaders -join '、') }
Report '三份版本头文档' ($badHeaders.Count -eq 0) $detail

$card = Read-Utf8 '本地AGENTS\接手卡.json'
$cardVer = ''
$cardOk = $false
if ($card) {
  try {
    $cardObj = ConvertFrom-Json $card
    $cardVer = [string]$cardObj.meta.version
    $cardOk = ($cardVer -eq $ver) -and ($cardObj.v -eq 2)
  } catch { $cardOk = $false }
}
Report '接手卡 JSON 与版本' $cardOk $(if ($cardVer) { "meta.version=$cardVer" } else { '接手卡无法解析或缺 meta.version' })

Write-Host ''
Write-Host '== 5. Git 现场 =='
$isRepo = Test-Path -LiteralPath (Join-Path $root '.git')
Report 'Git 仓库' $isRepo
if ($isRepo) {
  $head = (& git -C $root rev-parse --short HEAD 2>$null | Select-Object -First 1)
  $branch = (& git -C $root branch --show-current 2>$null | Select-Object -First 1)
  $dirty = @(& git -C $root status --porcelain 2>$null).Count
  Write-Host "[INFO] 分支 $branch · HEAD $head · 工作树改动 $dirty 项（其他线改动不代提交）"
}

Write-Host ''
Write-Host '== 6. 构建与全部闸门 =='
if ($Gates) {
  $app = Join-Path $root '学业工作台\应用'
  Push-Location -LiteralPath $app
  try {
    $buildOut = & pwsh -NoProfile -File scripts\build-all.ps1 -VerifyIdempotent 2>&1 | ForEach-Object { "$_" }
    $buildCode = $LASTEXITCODE
    $buildTail = [string]($buildOut | Select-Object -Last 1)
    Report '构建幂等（build-all -VerifyIdempotent）' ($buildCode -eq 0) "退出码 $buildCode；末行：$buildTail"

    $gateOut = & pwsh -NoProfile -File scripts\check-all.ps1 2>&1 | ForEach-Object { "$_" }
    $gateCode = $LASTEXITCODE
    $gateTail = [string]($gateOut | Select-Object -Last 1)
    Report '全部闸门（check-all）' (($gateCode -eq 0) -and ($gateTail -match 'FAIL 0')) "退出码 $gateCode；末行：$gateTail"
  } finally {
    Pop-Location
  }
} else {
  Write-Host '[SKIP] 未加 -Gates；接手前建议跑一次 pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1 -Gates'
}

Write-Host ''
Write-Host "接管体检：PASS $($script:passCount) / FAIL $($script:failCount)"
if ($script:failCount -gt 0) { exit 1 }
exit 0