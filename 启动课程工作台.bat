@echo off
rem Course Studio launcher (local only). Keep this file PURE ASCII and CRLF.
rem Usage: double-click, or pass --port N / --no-browser / --no-preview.
chcp 65001 >nul
title my-blog course studio
setlocal
cd /d "%~dp0"
set "PY_CMD="
where py >nul 2>nul
if not errorlevel 1 set "PY_CMD=py -3"
if not defined PY_CMD (
  where python >nul 2>nul
  if not errorlevel 1 set "PY_CMD=python"
)
if not defined PY_CMD (
  echo.
  echo   [X] Python 3 was not found. Install Python 3.10+ and retry.
  echo.
  pause
  exit /b 1
)
%PY_CMD% tools\course-studio\server.py %*
set "STUDIO_EXIT=%ERRORLEVEL%"
if not "%STUDIO_EXIT%"=="0" (
  echo.
  echo   [X] Course Studio exited with code %STUDIO_EXIT%. See the output above.
  echo.
  pause
)
endlocal
