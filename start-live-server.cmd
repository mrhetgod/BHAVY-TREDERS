@echo off
setlocal
cd /d "%~dp0"
echo Starting Bhavy Traders live preview on all network interfaces...
echo Open on this computer: http://localhost:3014
echo Open from another device on same Wi-Fi/LAN: http://YOUR-COMPUTER-IP:3014
"C:\Program Files\nodejs\npm.cmd" --prefix apps/web run dev -- --hostname 0.0.0.0 --port 3014 >> apps\web\server3014.log 2>> apps\web\server3014.err.log
