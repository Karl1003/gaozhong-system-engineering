$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$toolbox = Join-Path $root "工具链\巧传成范"
$app = Join-Path $root "应用"

Start-Process -FilePath "node" -ArgumentList "server\server.js" -WorkingDirectory $toolbox -WindowStyle Hidden
Start-Process -FilePath "python" -ArgumentList "-m","http.server","8772","--bind","127.0.0.1" -WorkingDirectory $app -WindowStyle Hidden
Start-Sleep -Seconds 3
Start-Process -FilePath "http://127.0.0.1:8772/#toolbox"
