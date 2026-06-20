@echo off
title ARIA - Starting...
cd /d "%~dp0"
if not exist node_modules (
    echo Installing dependencies...
    npm install
)
start /min "ARIA Server" cmd /c "node server.js"
timeout /t 2 /nobreak > nul
set CHROME=""
for %%i in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe") do if exist %%i set CHROME=%%i
if not %CHROME%=="" (start "" %CHROME% --app=http://localhost:3000 --window-size=400,720 --window-position=1510,30 --no-first-run && goto :done)
set EDGE=""
for %%i in ("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%LocalAppData%\Microsoft\Edge\Application\msedge.exe") do if exist %%i set EDGE=%%i
if not %EDGE%=="" (start "" %EDGE% --app=http://localhost:3000 --window-size=400,720 --window-position=1510,30 && goto :done)
start http://localhost:3000
:done
exit
