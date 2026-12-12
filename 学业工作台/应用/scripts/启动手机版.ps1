
$ErrorActionPreference = 'Stop'
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw '未找到 node；请先安装 Node.js 22 或加入 PATH。' }
Write-Host '正在启动守中致通 · 手机版服务……' -ForegroundColor Cyan
& $node.Source (Join-Path $PSScriptRoot 'serve-mobile.cjs')
