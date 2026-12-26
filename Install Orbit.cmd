@echo off
setlocal
pushd "%~dp0"
echo Orbit desktop setup for Windows x64
echo This builds the app here and adds per-user shortcuts. Keep this folder.
echo You need Node 24+, Python 3.11+, WebView2, and either QEMU or 7-Zip.
echo Internet is needed on first use. See README.md for details.
node.exe native/setup.mjs %*
if errorlevel 1 (
  echo Orbit setup stopped. Read the message above and run setup again.
  popd
  if "%~1"=="" pause
  exit /b 1
)
if "%~1"=="--no-shortcuts" (
  echo Ready. Launch cache\desktop\Orbit.exe from this folder.
) else (
  echo Ready. Use Orbit in Start or on the Desktop.
)
popd
if "%~1"=="" pause
