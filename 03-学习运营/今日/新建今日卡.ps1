param([string]$Date = (Get-Date -Format 'yyyy-MM-dd'))

$src = Join-Path $PSScriptRoot '模板.md'
$dst = Join-Path $PSScriptRoot "$Date.md"

if (-not (Test-Path -LiteralPath $dst)) {
    $text = Get-Content -LiteralPath $src -Raw -Encoding UTF8
    $text = $text -replace 'YYYY-MM-DD', $Date
    $week = ([datetime]$Date).ToString('dddd', [Globalization.CultureInfo]::GetCultureInfo('zh-CN'))
    $text = $text -replace '星期X', $week
    $day = ([datetime]$Date - [datetime]'2026-12-09').Days + 1
    $text = $text -replace '第 X 天', "第 $day 天"
    $phase = if ($Date -le '2026-12-20') { '基础重建' } elseif ($Date -le '2027-01-03') { '专题突破' } elseif ($Date -le '2027-01-10') { '套卷模拟' } else { '考前保温' }
    $text = $text -replace '基础重建 / 专题突破 / 套卷模拟 / 考前保温', $phase
    Set-Content -LiteralPath $dst -Value $text -Encoding UTF8
}
