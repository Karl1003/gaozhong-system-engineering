# 迁移：产出物\台\学业工作台 → 产出物\学业工作台；台 → 学科资产
# 前提：没有进程占用 学业工作台 下的目录（关掉浏览器预览页）
$ErrorActionPreference = 'Stop'
$root = 'E:\高中系统工程\产出物'
$src  = Join-Path $root '台\学业工作台'
$dst  = Join-Path $root '学业工作台'
$oldParent = Join-Path $root '台'
$newParent = Join-Path $root '学科资产'

if (-not (Test-Path -LiteralPath $src)) { throw "源目录不存在：$src" }
if (Test-Path -LiteralPath $dst) { throw "目标已存在，停止：$dst" }

# 1) 上提
Move-Item -LiteralPath $src -Destination $dst -Force
Write-Output 'OK 1/6 学业工作台已上提到 产出物\学业工作台'

# 2) 旧父目录改名
Rename-Item -LiteralPath $oldParent -NewName '学科资产'
Write-Output 'OK 2/6 台 → 学科资产'

# 3) 重建指向内部的 junction（法依程式、知识库）
foreach ($j in @(@{n='法依程式'; t=Join-Path $dst '建设区'}, @{n='知识库'; t=Join-Path $dst 'legacy'})) {
  $jp = Join-Path $dst $j.n
  if (Test-Path -LiteralPath $jp) { cmd /c "rmdir ""$jp""" | Out-Null }
  cmd /c "mklink /J ""$jp"" ""$($j.t)""" | Out-Null
}
Write-Output 'OK 3/6 junction 已重建（法依程式→建设区，知识库→legacy）'

# 4) 绝对路径改写：产出物\台\学业工作台 → 产出物\学业工作台
$exts = @('.json','.js','.mjs','.html','.htm','.ps1','.py','.md','.url','.vbs','.bat','.css','.webmanifest','.txt')
$files = Get-ChildItem -LiteralPath $dst -Recurse -File -Force -ErrorAction SilentlyContinue |
         Where-Object { $exts -contains $_.Extension.ToLower() -and $_.Length -lt 30MB }
$changed = 0; $hits = 0
foreach ($f in $files) {
  $raw = [System.IO.File]::ReadAllText($f.FullName)
  $new = $raw.Replace('产出物\台\学业工作台','产出物\学业工作台').Replace('产出物/台/学业工作台','产出物/学业工作台')
  if ($new -ne $raw) {
    $hits += ([regex]::Matches($raw, '产出物[\\/]台[\\/]学业工作台')).Count
    [System.IO.File]::WriteAllText($f.FullName, $new, (New-Object System.Text.UTF8Encoding($false)))
    $changed++
  }
}
Write-Output "OK 4/6 路径改写：$changed 个文件，$hits 处"

# 5) 重建 workbench.js
& pwsh -NoProfile -File (Join-Path $dst '应用\scripts\build-config.ps1') | Select-Object -Last 2

# 6) 重建网页版
& pwsh -NoProfile -File (Join-Path $dst '应用\scripts\build-web.ps1') | Select-Object -Last 3

Write-Output "DONE 新根：$dst"
