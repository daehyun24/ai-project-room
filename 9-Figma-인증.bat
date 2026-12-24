@echo off
setlocal
cd /d "%~dp0"
title Figma sign-in for Grok and Gemini
set "PATH=%USERPROFILE%\.grok\bin;%USERPROFILE%\.local\bin;%LOCALAPPDATA%\agy\bin;%PATH%"

echo ============================================================
echo  Step 1: Grok Figma sign-in
echo  Grok will open. Type /mcps and press Enter.
echo  Select figma, then press i to sign in.
echo  Approve Figma in the browser. Then quit Grok (Ctrl+C or /quit).
echo ============================================================
pause
call grok
echo.
echo ============================================================
echo  Step 2: Gemini Figma sign-in
echo  Antigravity will open. Type /mcp and press Enter.
echo  Select figma, choose Authenticate, approve in browser.
echo  Then quit with Ctrl+C.
echo ============================================================
pause
call agy
echo.
echo Done. Tell Muse it is finished for verification.
pause
exit /b 0
