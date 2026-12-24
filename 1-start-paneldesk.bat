@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title AI Paneldesk
set "ROOT=%~dp0"
set "URL=http://127.0.0.1:8340"
set "NODE_EXE=%ROOT%runtime\node.exe"
set "PATH=%USERPROFILE%\.local\bin;%USERPROFILE%\.codex\bin;%LOCALAPPDATA%\agy\bin;%LOCALAPPDATA%\Programs\OpenAI\Codex\bin;%PATH%"

if exist "%NODE_EXE%" goto node_ok
where node >nul 2>nul
if errorlevel 1 goto missing_node
set "NODE_EXE=node"
:node_ok
if not exist "%ROOT%server.mjs" goto missing_server

powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8340/api/health' -TimeoutSec 2; if ($r.StatusCode -eq 200 -and $r.Content -match 'ai-project-room') { exit 0 } else { exit 2 } } catch { exit 1 }" >nul 2>nul
if not errorlevel 1 goto already_running

netstat -ano | findstr /R /C:":8340 .*LISTENING" >nul 2>nul
if not errorlevel 1 goto port_busy

echo ============================================================
echo  Starting AI Paneldesk on this computer only.
echo  Address: %URL%
echo  No automatic chat. Agents work only when you run a task or mention them.
echo  Keep this window open while you use AI Paneldesk.
echo  To stop, use Shut down server in the top-right menu, or close this window.
echo ============================================================
echo.
if /i "%~1"=="--no-browser" (
  "%NODE_EXE%" "%ROOT%server.mjs"
) else (
  "%NODE_EXE%" "%ROOT%server.mjs" --open
)
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if "%EXIT_CODE%"=="0" echo AI Paneldesk server has stopped.
if not "%EXIT_CODE%"=="0" echo [Error] The server stopped with exit code %EXIT_CODE%. Check the message above.
pause
exit /b %EXIT_CODE%

:already_running
echo AI Paneldesk is already running. Opening the browser only.
if /i not "%~1"=="--no-browser" start "" "%URL%"
exit /b 0

:port_busy
echo [Error] Port 8340 is already in use by another program.
echo Close that program, then run this file again.
pause
exit /b 1

:missing_node
echo [Error] runtime\node.exe was not found.
echo Make sure the extracted folder is complete, and re-extract the zip if needed.
pause
exit /b 1

:missing_server
echo [Error] server.mjs was not found.
echo Make sure the extracted folder is complete.
pause
exit /b 1
