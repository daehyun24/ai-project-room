@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title AI 프로젝트 룸 자동 실행 켜기
set "ROOM_ROOT=%~dp0"
set "ROOM_BAT="
for %%F in ("%~dp01-*.bat") do set "ROOM_BAT=%%~fF"
if "%ROOM_BAT%"=="" goto missing_bat
powershell -NoProfile -ExecutionPolicy Bypass -Command "$startup = [Environment]::GetFolderPath('Startup'); New-Item -ItemType Directory -Force -Path $startup | Out-Null; $shortcutPath = Join-Path $startup 'AI Project Room.lnk'; $shell = New-Object -ComObject WScript.Shell; $shortcut = $shell.CreateShortcut($shortcutPath); $shortcut.TargetPath = $env:ComSpec; $shortcut.Arguments = '/d /c ' + [char]34 + [char]34 + $env:ROOM_BAT + [char]34 + ' --no-browser' + [char]34; $shortcut.WorkingDirectory = $env:ROOM_ROOT; $shortcut.WindowStyle = 7; $shortcut.Description = 'AI Project Room local server'; $shortcut.Save(); Write-Host $shortcutPath"
if errorlevel 1 goto failed
echo.
echo 자동 실행을 켰습니다. 다음 Windows 로그인부터 서버가 최소화된 창으로 시작됩니다.
echo 주소는 http://127.0.0.1:8340 입니다.
pause
exit /b 0
:missing_bat
echo [오류] 1-프로젝트룸-실행.bat을 찾을 수 없습니다.
pause
exit /b 1
:failed
echo [오류] 자동 실행 바로가기를 만들지 못했습니다.
pause
exit /b 1
