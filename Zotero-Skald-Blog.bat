@echo off
setlocal
pushd "%~dp0"
if defined ADMIN_PYTHON (
  "%ADMIN_PYTHON%" -B tools\zotero-draft\window.py
) else (
  python -B tools\zotero-draft\window.py
)
set "ZOTERO_EXIT=%ERRORLEVEL%"
if not "%ZOTERO_EXIT%"=="0" pause
popd
exit /b %ZOTERO_EXIT%
