@echo off
rem ---------------------------------------------------------------------------
rem ITERLIGHT Studio - unified local launcher (Node admin + Python Course Studio)
rem Keep this file PURE ASCII with CRLF line endings.
rem Double-click it, or pass --no-open / --no-preview / --admin-port N / --course-port N.
rem The real logic lives in tools\studio\launch.mjs.
rem ---------------------------------------------------------------------------
chcp 65001 >nul
title ITERLIGHT Studio
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   [X] Node.js was not found in PATH. Install Node.js 20+ and retry.
  echo.
  pause
  exit /b 1
)

node tools\studio\launch.mjs %*
set "STUDIO_EXIT=%ERRORLEVEL%"
if not "%STUDIO_EXIT%"=="0" (
  echo.
  echo   [X] ITERLIGHT Studio exited with code %STUDIO_EXIT%. See the output above.
  echo.
  pause
)
endlocal
