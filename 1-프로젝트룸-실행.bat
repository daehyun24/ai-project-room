@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title AI 프로젝트 룸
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
echo  AI 프로젝트 룸을 이 컴퓨터에서만 실행합니다.
echo  주소: %URL%
echo  자동 대화는 없습니다. 실행 버튼이나 멘션으로만 AI가 일합니다.
echo  사용하는 동안 이 창을 닫지 마세요.
echo  종료하려면 2-프로젝트룸-종료.bat 을 실행하거나 이 창을 닫으세요.
echo ============================================================
echo.
if /i "%~1"=="--no-browser" (
  "%NODE_EXE%" "%ROOT%server.mjs"
) else (
  "%NODE_EXE%" "%ROOT%server.mjs" --open
)
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if "%EXIT_CODE%"=="0" echo AI 프로젝트 룸 서버가 종료됐습니다.
if not "%EXIT_CODE%"=="0" echo [오류] 서버가 종료 코드 %EXIT_CODE%로 멈췄습니다. 위 메시지를 확인해 주세요.
pause
exit /b %EXIT_CODE%

:already_running
echo AI 프로젝트 룸이 이미 실행 중입니다. 브라우저만 엽니다.
if /i not "%~1"=="--no-browser" start "" "%URL%"
exit /b 0

:port_busy
echo [오류] 8340 포트를 다른 프로그램이 사용 중입니다.
echo 그 프로그램을 종료한 뒤 다시 실행해 주세요.
pause
exit /b 1

:missing_node
echo [오류] runtime\node.exe를 찾을 수 없습니다.
echo 압축을 푼 폴더 전체가 그대로 있는지 확인하고, 필요하면 zip을 다시 풀어 주세요.
pause
exit /b 1

:missing_server
echo [오류] server.mjs를 찾을 수 없습니다.
echo 압축을 푼 폴더 전체가 그대로 있는지 확인해 주세요.
pause
exit /b 1
