# 守中致通 · 本机开发环境体检
# 用法：pwsh -NoProfile -File "E:\高中系统工程\规划\check-env.ps1"
# 只读检查，不安装、不修改任何东西；退出码 1 表示有 FAIL。

$ErrorActionPreference = 'Continue'
$script:fail = 0
$script:warn = 0

function Report($level, $name, $detail) {
  "{0,-5} {1,-30} {2}" -f $level, $name, $detail
  if ($level -eq 'FAIL') { $script:fail++ }
  if ($level -eq 'WARN') { $script:warn++ }
}

"=== 守中致通 · 本机开发环境体检 ==="
"时间: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
""

# 1. PowerShell
$ps = $PSVersionTable.PSVersion
if ($ps.Major -ge 5) {
  Report 'PASS' 'PowerShell' "$ps（构建脚本用 5.1 也能跑）"
} else {
  Report 'FAIL' 'PowerShell' "$ps，低于 5.1"
}

# 2. 64 位系统
if ([Environment]::Is64BitOperatingSystem) {
  Report 'PASS' '操作系统' "64 位 $([Environment]::OSVersion.VersionString)"
} else {
  Report 'FAIL' '操作系统' '不是 64 位'
}

# 3. E 盘余量
$e = Get-PSDrive E -ErrorAction SilentlyContinue
if ($e) {
  $freeGB = [math]::Round($e.Free / 1GB, 1)
  if ($freeGB -ge 10) {
    Report 'PASS' 'E 盘余量' "$freeGB GB"
  } else {
    Report 'WARN' 'E 盘余量' "$freeGB GB，低于 10 GB"
  }
} else {
  Report 'FAIL' 'E 盘' '不存在'
}

# 4. Python 3.12（项目脚本建议用 py -3.12）
$py = Get-Command py -ErrorAction SilentlyContinue
if ($py) {
  $pyVer = & py -3.12 -c "import sys; print(sys.version.split()[0])" 2>$null
  if ($LASTEXITCODE -eq 0 -and $pyVer) {
    Report 'PASS' 'Python 3.12 (py)' $pyVer
  } else {
    Report 'FAIL' 'Python 3.12 (py)' 'py -3.12 不可用'
  }
} else {
  Report 'FAIL' 'Python Launcher' 'py 不存在'
}

# 5. python 是否被沙箱遮蔽
$pyCmd = Get-Command python -ErrorAction SilentlyContinue
if ($pyCmd) {
  if ($pyCmd.Source -match 'DoubaoWork|sandbox_runtime') {
    Report 'WARN' 'python 解析' "被沙箱遮蔽: $($pyCmd.Source)"
  } else {
    Report 'PASS' 'python 解析' $pyCmd.Source
  }
} else {
  Report 'WARN' 'python 解析' '没有 python 命令，建议统一用 py -3.12'
}

# 6. Node
$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
  $nodeVer = (& node -v) -replace '^v', ''
  $major = [int]($nodeVer.Split('.')[0])
  if ($node.Source -match 'DoubaoWork|sandbox_runtime') {
    Report 'WARN' 'Node' "$nodeVer（沙箱路径，外部可能不同）"
  } elseif ($major -ge 18) {
    Report 'PASS' 'Node' "$nodeVer"
  } else {
    Report 'FAIL' 'Node' "$nodeVer，低于 18"
  }
} else {
  Report 'WARN' 'Node' '未找到；当前壳构建不依赖 Node'
}

# 7. npm
$npm = Get-Command npm -ErrorAction SilentlyContinue
if ($npm) {
  $prefix = (& npm config get prefix 2>$null)
  if ($prefix -match 'DoubaoWork|sandbox_runtime') {
    Report 'WARN' 'npm 全局前缀' "沙箱路径: $prefix"
  } else {
    Report 'PASS' 'npm 全局前缀' $prefix
  }
} else {
  Report 'WARN' 'npm' '未找到'
}

# 8. Git 与长路径
$git = Get-Command git -ErrorAction SilentlyContinue
if ($git) {
  $gitVer = (& git --version) -replace '^git version ', ''
  $longpaths = (& git config --global --get core.longpaths 2>$null)
  if ($longpaths -eq 'true') {
    Report 'PASS' 'Git' "$gitVer；core.longpaths=true"
  } else {
    Report 'WARN' 'Git' "$gitVer；core.longpaths 未开"
  }
} else {
  Report 'FAIL' 'Git' '未找到'
}

# 9. Windows 长路径
$lp = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name LongPathsEnabled -ErrorAction SilentlyContinue).LongPathsEnabled
if ($lp -eq 1) {
  Report 'PASS' 'Windows 长路径' '已启用'
} else {
  Report 'WARN' 'Windows 长路径' '未启用；深目录可能超 260 字符'
}

# 10. 编码
if ([Console]::OutputEncoding.WebName -eq 'utf-8') {
  Report 'PASS' '控制台编码' 'utf-8'
} else {
  Report 'WARN' '控制台编码' [Console]::OutputEncoding.WebName
}

# 11. PYTHONPATH 污染
if ($env:PYTHONPATH -match 'DoubaoWork|sandbox_runtime') {
  Report 'WARN' 'PYTHONPATH' "指向沙箱: $env:PYTHONPATH"
} elseif ($env:PYTHONPATH) {
  Report 'INFO' 'PYTHONPATH' $env:PYTHONPATH
} else {
  Report 'PASS' 'PYTHONPATH' '未设置'
}

# 12. 执行策略
$ep = Get-ExecutionPolicy
if ($ep -eq 'Bypass') {
  Report 'WARN' '执行策略' 'Bypass（方便，但不要运行来路不明的脚本）'
} else {
  Report 'INFO' '执行策略' $ep
}

# 13. 项目路径
$paths = @(
  'E:\高中系统工程\产出物\台\学业工作台\应用',
  'E:\高中系统工程\产出物\台\学业工作台\网页版',
  'E:\高中系统工程\产出物\台\学业工作台\学业知识库.html',
  'E:\Projects\utility-toolbox'
)
foreach ($p in $paths) {
  if (Test-Path -LiteralPath $p) {
    Report 'PASS' '路径' $p
  } else {
    Report 'FAIL' '路径' "$p 不存在"
  }
}

# 14. 可选工具
foreach ($t in @('ffmpeg', 'gh', 'code')) {
  $c = Get-Command $t -ErrorAction SilentlyContinue
  if ($c) {
    Report 'INFO' "可选 $t" $c.Source
  } else {
    Report 'INFO' "可选 $t" '未安装（当前任务不依赖）'
  }
}

""
"结果: FAIL=$script:fail  WARN=$script:warn"
if ($script:fail -gt 0) { exit 1 } else { exit 0 }
