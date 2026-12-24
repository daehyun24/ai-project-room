@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title AI CLI 상태 확인
set "PATH=%USERPROFILE%\.grok\bin;%USERPROFILE%\.local\bin;%USERPROFILE%\.codex\bin;%LOCALAPPDATA%\agy\bin;%LOCALAPPDATA%\Programs\OpenAI\Codex\bin;%PATH%"

echo ============================================================
echo  AI CLI 설치와 로그인, Codex-Figma 연결 상태를 확인합니다.
echo  비밀번호, 인증코드, API 키, 토큰은 출력하지 않습니다.
echo ============================================================
echo.

echo [ChatGPT / Codex]
where codex >nul 2>nul
if errorlevel 1 (
  echo  [없음] codex 명령을 찾지 못했습니다.
) else (
  call codex --version
  call codex login status >nul 2>nul
  if errorlevel 1 (
    echo  [확인 필요] Codex 로그인이 확인되지 않았습니다.
  ) else (
    echo  [정상] Codex가 설치되어 있고 로그인 상태입니다.
  )
  echo.
  echo [Codex - Figma MCP 연결]
  call codex mcp list 2>nul | findstr /I "figma" >nul
  if errorlevel 1 (
    echo  [미연결] Codex에 Figma가 연결되어 있지 않습니다.
    echo  ChatGPT 웹/앱의 Figma 연결은 이 프로그램이 가져올 수 없습니다.
    echo  4-Figma-연결하기.bat 을 한 번 실행해 Codex에도 연결해 주세요.
  ) else (
    echo  [정상] Codex에 Figma MCP가 연결되어 있습니다.
    call codex mcp list 2>nul | findstr /I "figma"
  )
)
echo.

echo [Gemini / Antigravity agy]
where agy >nul 2>nul
if errorlevel 1 (
  if exist "%LOCALAPPDATA%\agy\bin\agy.exe" (
    echo  [정상] agy 실행 파일을 찾았습니다.
    call "%LOCALAPPDATA%\agy\bin\agy.exe" --version
  ) else (
    echo  [없음] agy 명령을 찾지 못했습니다.
  )
) else (
  call agy --version
  call agy login --status >nul 2>nul
  if errorlevel 1 (
    echo  [확인 필요] agy 로그인이 확인되지 않았습니다.
  ) else (
    echo  [정상] agy 로그인 상태입니다.
  )
)
echo.

echo [Mistral Vibe]
where vibe >nul 2>nul
if errorlevel 1 (
  if exist "%USERPROFILE%\.local\bin\vibe.exe" (
    echo  [정상] vibe 실행 파일을 찾았습니다.
    call "%USERPROFILE%\.local\bin\vibe.exe" --version
  ) else (
    echo  [없음] vibe 명령을 찾지 못했습니다.
  )
) else (
  call vibe --version
)
if exist "%USERPROFILE%\.vibe\oidc_tokens.json" (
  echo  [정상] Mistral 로그인 정보가 있는 것으로 확인됩니다. 내용은 읽거나 출력하지 않았습니다.
) else (
  echo  [확인 필요] 로그인 정보 파일을 찾지 못했습니다. 실제 실행 응답으로 확인해 주세요.
)
echo.
echo [Grok Build]
where grok >nul 2>nul
if errorlevel 1 (
  if exist "%USERPROFILE%\.grok\bin\grok.exe" (
    echo  [정상] grok 실행 파일을 찾았습니다.
    call "%USERPROFILE%\.grok\bin\grok.exe" --version
  ) else (
    echo  [없음] grok 명령을 찾지 못했습니다. 7-Grok-설치-로그인.bat 을 실행해 주세요.
  )
) else (
  call grok --version
)
if exist "%USERPROFILE%\.grok\auth.json" (
  echo  [정상] Grok 로그인 정보가 있는 것으로 확인됩니다. 내용은 읽거나 출력하지 않았습니다.
) else (
  echo  [확인 필요] 로그인 정보 파일을 찾지 못했습니다. 7-Grok-설치-로그인.bat 으로 로그인해 주세요.
)
echo.
echo 확인이 끝났습니다.
pause
exit /b 0
