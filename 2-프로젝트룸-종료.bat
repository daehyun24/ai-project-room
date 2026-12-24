@echo off
setlocal
chcp 65001 >nul
title AI 프로젝트 룸 종료
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Invoke-WebRequest -UseBasicParsing -Method Post -Uri 'http://127.0.0.1:8340/api/shutdown' -TimeoutSec 3 | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo 실행 중인 AI 프로젝트 룸을 찾지 못했습니다. 이미 꺼져 있을 수 있습니다.
) else (
  echo AI 프로젝트 룸을 종료했습니다.
)
pause
exit /b 0
