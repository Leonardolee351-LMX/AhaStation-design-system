@echo off
setlocal EnableExtensions
cd /d "%~dp0"

if exist "%~dp0node\node.exe" set "PATH=%~dp0node;%PATH%"
if exist "%~dp0nodejs\node.exe" set "PATH=%~dp0nodejs;%PATH%"
if exist "%~dp0node\bin\node.exe" set "PATH=%~dp0node\bin;%PATH%"

where node >nul 2>&1
if errorlevel 1 (
  echo Node.js was not found. Install Node.js, or place it in a node\ folder next to this script.
  pause
  exit /b 1
)

if not exist "%~dp0node_modules\" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

echo Starting AhaStation playground at http://localhost:9002/?board=main
start "" "http://localhost:9002/?board=main"
call npx vite --host 127.0.0.1 --port 9002 --strictPort
if errorlevel 1 pause
