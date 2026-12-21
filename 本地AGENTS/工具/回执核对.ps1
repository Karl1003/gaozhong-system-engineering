param(
  [Parameter(Mandatory = $true)]
  [string]$Path
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $Path)) {
  Write-Output 'FAIL 回执文件不存在'
  exit 1
}

$text = Get-Content -LiteralPath $Path -Raw -Encoding UTF8
$missing = @()

if ($text -notmatch '本轮目标') { $missing += '缺少「本轮目标」' }
if ($text -notmatch '验证') { $missing += '缺少「验证命令」或验证记录' }
if ($text -notmatch '退出码|FAIL 0|不适用') { $missing += '缺少「退出码 / 末行 FAIL 0 / 不适用」' }
if ($text -notmatch '合宪自检') { $missing += '缺少「合宪自检」' }

if ($missing.Count -gt 0) {
  $missing | ForEach-Object { Write-Output "FAIL $_" }
  Write-Output "回执核对：FAIL $($missing.Count)"
  exit 1
}

Write-Output '回执核对：PASS / FAIL 0'