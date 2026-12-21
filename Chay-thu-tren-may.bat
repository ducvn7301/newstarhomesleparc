@echo off
cd /d "%~dp0.."
echo Mo may chu thu: http://localhost:8765
start http://localhost:8765
python -m http.server 8765
