@echo off
setlocal
pushd "%~dp0"
python -B tools\zotero-draft\window.py
if errorlevel 1 pause
popd
