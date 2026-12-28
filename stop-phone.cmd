@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $url=[uri](Get-Content -LiteralPath check/phone.txt -Raw); $listener=Get-NetTCPConnection -State Listen -LocalPort 8787 -LocalAddress $url.Host; $server=Get-CimInstance Win32_Process -Filter ('ProcessId='+$listener.OwningProcess); if ($server.Name -eq 'python.exe' -and $server.CommandLine -match 'tools[\\/]share\.py( --built)? --serve( --show)?$' -and (Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 4).StatusCode -eq 200) { Stop-Process -Id $server.ProcessId; Write-Host 'Game server stopped.' }"
pause
