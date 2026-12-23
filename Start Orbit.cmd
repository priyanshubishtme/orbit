@echo off
setlocal
pushd "%~dp0"
node.exe open-orbit.mjs
if errorlevel 1 (
  pause
) else (
  start "" "http://127.0.0.1:4180/"
)
popd
