@echo off
setlocal
pushd "%~dp0"
if exist "cache\desktop\Orbit.exe" (
  start "" "cache\desktop\Orbit.exe"
  popd
  exit /b
)
node.exe open-orbit.mjs
if errorlevel 1 (
  pause
) else (
  start "" "http://127.0.0.1:4180/"
)
popd
