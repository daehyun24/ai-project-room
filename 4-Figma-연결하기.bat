@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Codex에 Figma 연결하기
set "PATH=%USERPROFILE%\.local\bin;%USERPROFILE%\.codex\bin;%LOCALAPPDATA%\Programs\OpenAI\Codex\bin;%PATH%"

echo ============================================================
echo  Codex에 Figma를 연결합니다. (한 번만 하면 됩니다)
echo.
echo  ChatGPT 웹/앱에 연결된 Figma는 로컬 프로그램이 가져올 수
echo  없어서, 이 컴퓨터의 Codex에도 한 번 더 연결해야 합니다.
echo.
echo  진행하면 브라우저가 열리고 Figma 로그인/승인 화면이 나옵니다.
echo  그 화면에서 직접 승인해 주세요.
echo  비밀번호나 토큰을 이 창이나 채팅에 입력하지 마세요.
echo ============================================================
echo.

where codex >nul 2>nul
if errorlevel 1 goto missing_codex

call codex mcp list 2>nul | findstr /I "figma" >nul
if not errorlevel 1 goto already

echo 연결 명령을 실행합니다: codex mcp add figma --url https://mcp.figma.com/mcp
echo.
call codex mcp add figma --url https://mcp.figma.com/mcp
echo.
echo [연결 상태 확인]
call codex mcp list
echo.
echo 위 목록에 figma가 보이면 연결이 끝난 것입니다.
echo 보이지 않으면 이 파일을 한 번 더 실행해 주세요.
pause
exit /b 0

:already
echo 이미 Codex에 Figma가 연결되어 있습니다.
call codex mcp list 2>nul | findstr /I "figma"
echo.
echo 연결을 다시 하려면 터미널에서 codex mcp remove figma 후 이 파일을 실행하세요.
pause
exit /b 0

:missing_codex
echo [오류] codex 명령을 찾지 못했습니다.
echo Codex 설치와 로그인을 먼저 마친 뒤 다시 실행해 주세요.
pause
exit /b 1
