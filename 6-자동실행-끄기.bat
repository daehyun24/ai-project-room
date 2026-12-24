@echo off
setlocal
chcp 65001 >nul
title AI 프로젝트 룸 자동 실행 끄기
powershell -NoProfile -ExecutionPolicy Bypass -Command "$startup = [Environment]::GetFolderPath('Startup'); $shortcutPath = Join-Path $startup 'AI Project Room.lnk'; if (Test-Path $shortcutPath) { Remove-Item $shortcutPath; Write-Host 'removed' } else { Write-Host 'not-found' }"
echo 자동 실행을 껐습니다. (지금 실행 중인 서버는 그대로입니다)
pause
exit /b 0
