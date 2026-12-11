@echo off
setlocal

cd /d "%~dp0"

set "GAME_URL=http://localhost:5173"
curl --silent --fail --output NUL "%GAME_URL%"
if errorlevel 1 (
    start "VIT Vellore 3D Server" cmd /k "npm run dev -- --host 127.0.0.1"

    set "SERVER_READY="
    for /L %%I in (1,1,20) do (
        if not defined SERVER_READY (
            curl --silent --fail --output NUL "%GAME_URL%"
            if not errorlevel 1 set "SERVER_READY=1"
            if not defined SERVER_READY timeout /t 1 /nobreak >nul
        )
    )
)

set "CHROME="

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
) else if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
    set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
) else if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
    set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
)

if defined CHROME (
    start "" "%CHROME%" "%GAME_URL%"
) else (
    echo Chrome was not found. Opening the game in your default browser...
    start "" "%GAME_URL%"
)

endlocal
