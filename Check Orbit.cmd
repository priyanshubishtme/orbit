@echo off
setlocal
pushd "%~dp0"
where.exe node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 or newer from https://nodejs.org/ and try again.
  popd
  if "%~1"=="" pause
  exit /b 1
)
node.exe native/check.mjs
set "result=%errorlevel%"
popd
if "%~1"=="" pause
exit /b %result%
