@echo off
title Sangsakala Monorepo - Stop Services
color 0C

echo ===============================================================================
echo            SANGSAKALA ECOSYSTEM - TERMINASI SELURUH PORT LOCAL DEV            
echo ===============================================================================

set PORTS=3000 3002 3003 3005 4000 4001 4002

for %%P in (%PORTS%) do (
    echo Menghentikan proses pada port %%P...
    for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":%%P "') do (
        if not "%%a"=="" (
            taskkill /F /PID %%a >nul 2>&1
        )
    )
)

echo [OK] Seluruh port dev (3000, 3002, 3003, 3005, 4000, 4001, 4002) telah dihentikan.
pause
