@echo off
setlocal
cd /d "%~dp0"
title Figma connect for Gemini and Grok
set "PATH=%USERPROFILE%\.grok\bin;%USERPROFILE%\.local\bin;%LOCALAPPDATA%\agy\bin;%PATH%"

echo ============================================================
echo  Connect Figma MCP to Gemini (agy) and Grok.
echo  One-time setup. No API key is used.
echo  If a browser opens, finish Figma login/approval yourself.
echo  Never type passwords or tokens in this window or chat.
echo ============================================================
echo.

echo [1/2] Register Figma MCP in Gemini (agy)
where agy >nul 2>nul
if errorlevel 1 (
  echo  [missing] agy command not found. Skipping Gemini.
) else (
  call agy mcp list 2>nul | findstr /I "figma" >nul
  if errorlevel 1 (
    call agy mcp add figma https://mcp.figma.com/mcp
  ) else (
    echo  Already registered.
  )
  call agy mcp list
)
echo.
echo [2/2] Register Figma MCP in Grok and log in
where grok >nul 2>nul
if errorlevel 1 (
  echo  [missing] grok command not found.
  echo  Run 7-Grok install/login bat first, then run this again.
) else (
  call grok mcp list 2>nul | findstr /I "figma" >nul
  if errorlevel 1 (
    call grok mcp add --transport http figma https://mcp.figma.com/mcp
  ) else (
    echo  Already registered.
  )
  echo  Opening Figma login. Approve it in the browser.
  call grok mcp doctor figma > data\grok-figma-doctor.log 2>&1
  type data\grok-figma-doctor.log
  echo  Sign-in must be done inside Grok: run 9-Figma sign-in bat.
  call grok mcp list
)
echo.
echo ============================================================
echo  If Gemini Figma auth is not finished yet:
echo  run agy in a terminal, type /mcp, choose Authenticate
echo  on the figma entry, and approve in the browser.
echo.
echo  After that, Gemini and Grok can take design tasks
echo  in the project room.
echo ============================================================
pause
exit /b 0
