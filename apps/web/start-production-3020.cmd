@echo off
setlocal
cd /d %~dp0
"C:\Program Files\nodejs\node.exe" "node_modules\next\dist\bin\next" start --hostname 0.0.0.0 --port 3020 >> server3020.log 2>&1
