@echo off
setlocal
cd /d %~dp0
"C:\Program Files\nodejs\node.exe" "node_modules\next\dist\bin\next" dev --port 3010 >> server3010.log 2>&1
