$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$toolbox = Join-Path $root "工具链\巧传成范"
$web = Join-Path $root "网页版"

Start-Process -FilePath "node" -ArgumentList "server\server.js" -WorkingDirectory $toolbox -WindowStyle Hidden
Start-Process -FilePath "python" -ArgumentList "-m","http.server","8772","--bind","127.0.0.1" -WorkingDirectory $web -WindowStyle Hidden
Start-Sleep -Seconds 3
Start-Process -FilePath "http://127.0.0.1:8772/index.html#toolbox"
