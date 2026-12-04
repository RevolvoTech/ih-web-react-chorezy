# Open the staff workspace with private API routing in its own Chrome profile.
# No system DNS, hosts file, VPN configuration or credentials are changed.
$ErrorActionPreference = 'Stop'
$staffVpnIp = '10.77.0.1'
$staffPeer = Get-NetIPAddress -IPAddress '10.77.0.2' -ErrorAction SilentlyContinue
if (-not $staffPeer) { throw 'Connect revolvotech-admin WireGuard before opening the staff workspace.' }
$staffHealth = & curl.exe --silent --show-error --fail --max-time 12 --resolve 'api.chorezy.com:443:10.77.0.1' --output NUL --write-out '%{http_code}' 'https://api.chorezy.com/health'
if ($LASTEXITCODE -ne 0 -or $staffHealth -ne '200') { throw 'The private Chorezy API is unavailable. Check the WireGuard connection.' }
$staffChrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
if (-not $staffChrome) { throw 'Google Chrome was not found.' }
$staffProfile = Join-Path $env:LOCALAPPDATA 'ChorezyStaffChrome'
Start-Process -FilePath $staffChrome -ArgumentList @(
    "--user-data-dir=`"$staffProfile`"",
    "`"--host-resolver-rules=MAP api.chorezy.com $staffVpnIp, MAP qa-api.chorezy.com $staffVpnIp`"",
    '--new-window',
    'https://chorezy.com/admin/'
)
