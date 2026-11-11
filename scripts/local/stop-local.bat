@echo off
title "Stop Sangsakala Local"
cls
echo ========================================================
echo   MENGHENTIKAN SEMUA SERVICE SANGSAKALA (PM2)
echo ========================================================
echo.

call pm2 stop all
call pm2 delete all

echo.
echo Membebaskan port 4000, 3002, 3005, 4001, 3003, 4002, 3000...
for %%P in (4000 3002 3005 4001 3003 4002 3000) do (
    for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":%%P" ^| findstr "LISTENING"') do (
        taskkill /F /PID %%a >nul 2>&1
    )
)

echo Menutup jendela logs CMD yang masih terbuka...
taskkill /F /FI "WINDOWTITLE eq LOG_SANGSAKALA_*" >nul 2>&1

echo.
echo ========================================================
echo   SEMUA SERVICE LOKAL BERHASIL DIMATIKAN!
echo ========================================================
timeout /t 3
