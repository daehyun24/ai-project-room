@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Grok 설치와 로그인
set "PATH=%USERPROFILE%\.grok\bin;%USERPROFILE%\.local\bin;%PATH%"

echo ============================================================
echo  Grok Build CLI를 설치하고 무료 계정으로 로그인합니다.
echo  (한 번만 하면 됩니다. API 키는 쓰지 않습니다.)
echo.
echo  진행하면 브라우저가 열리고 Grok 로그인 화면이 나옵니다.
echo  그 화면에서 직접 로그인해 주세요. 계정이 없으면 무료로
echo  가입할 수 있습니다.
echo  비밀번호나 토큰을 이 창이나 채팅에 입력하지 마세요.
echo ============================================================
echo.

where grok >nul 2>nul
if not errorlevel 1 goto login

echo Grok Build CLI가 없어 공식 설치 스크립트를 실행합니다.
echo 실행 명령: irm https://x.ai/cli/unified/install.ps1 ^| iex
echo.
if not exist data mkdir data
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://x.ai/cli/unified/install.ps1 | iex" > data\grok-install.log 2>&1
type data\grok-install.log
echo.
set "PATH=%USERPROFILE%\.grok\bin;%USERPROFILE%\.local\bin;%PATH%"
where grok >nul 2>nul
if errorlevel 1 goto missing

:login
call grok --version
echo.
echo 브라우저 로그인 화면을 엽니다. 로그인을 마칠 때까지 이 창을 닫지 마세요.
call grok login
echo.
echo 로그인이 끝났으면 프로젝트 룸 화면을 새로고침하세요.
echo Grok 카드가 '대기 중'으로 보이면 준비 완료입니다.
pause
exit /b 0

:missing
echo [오류] 설치 후에도 grok 명령을 찾지 못했습니다.
echo 새 터미널을 열어 grok --version 을 확인하거나, 이 파일을 한 번 더 실행해 주세요.
pause
exit /b 1
