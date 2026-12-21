$ErrorActionPreference = 'Stop'

# 旧入口兼容：桌面快捷方式统一由 应用\scripts\install-shortcut.ps1 维护（守中致通.lnk）
$official = Join-Path $PSScriptRoot '应用\scripts\install-shortcut.ps1'
if (-not (Test-Path -LiteralPath $official)) { throw "缺少官方快捷方式脚本：$official" }
& $official