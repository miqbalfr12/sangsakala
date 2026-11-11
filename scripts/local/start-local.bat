@echo off
title "Sangsakala Local Dashboard"
cls
echo ========================================================
echo    SANGSAKALA LOCAL DASHBOARD DAN PM2 RUNNER
echo ========================================================
echo.

:: Pindah ke direktori folder project ini
cd /d "%~dp0"

echo [1/2] Memulai service dengan PM2...
call pm2 start ecosystem.config.cjs

:: Berikan jeda 3 detik agar PM2 selesai memproses startup
timeout /t 3 /nobreak >nul

echo.
echo [2/2] Membuka jendela log CMD...

:: Buka CMD baru untuk streaming logs PM2 dengan Judul khusus
start "LOG_SANGSAKALA_API" cmd /k "title LOG_SANGSAKALA_API && pm2 logs sangsakala-api"
start "LOG_SANGSAKALA_SOCKET" cmd /k "title LOG_SANGSAKALA_SOCKET && pm2 logs sangsakala-socket"
start "LOG_SANGSAKALA_SCOREVIEWER" cmd /k "title LOG_SANGSAKALA_SCOREVIEWER && pm2 logs score-viewer"
start "LOG_SANGSAKALA_ADMIN" cmd /k "title LOG_SANGSAKALA_ADMIN && pm2 logs sangsakala-admin"

:DASHBOARD
cls
echo ===================================================================
echo   SANGSAKALA LOCAL SERVICES DASHBOARD (VPS IDENTICAL PORTS)
echo ===================================================================
echo.
echo   [1] Score Viewer / Validasi  : http://localhost:3005
echo   [2] Admin Command Center     : http://localhost:4001
echo   [3] Sangsakala Web Frontend  : http://localhost:3003
echo   [4] Backend API (Bun/Hono)  : http://localhost:4000
echo   [5] Socket Realtime Service  : http://localhost:3002
echo   [6] Sangsakala Finance (LPJ) : http://localhost:4002
echo   [7] WhatsApp Bot Gateway     : http://localhost:3000
echo.
echo ===================================================================
echo   Status Service PM2 (Live):
echo ===================================================================
call pm2 list
echo ===================================================================
echo   - Tekan [R] lalu Enter untuk Refresh Status
echo   - Tekan [S] lalu Enter untuk Restart Sebagian Service
echo   - Tekan [A] lalu Enter untuk Restart SEMUA Service
echo   - Tekan [Q] lalu Enter untuk Stop Semua Service dan Keluar
echo ===================================================================
echo.
set /p opt="Pilihan Anda (R/S/A/Q): "

if /i "%opt%"=="q" (
    call "%~dp0stop-local.bat"
    exit
)
if /i "%opt%"=="a" (
    echo Me-restart semua service...
    call pm2 restart all
    timeout /t 2 >nul
    goto DASHBOARD
)
if /i "%opt%"=="s" goto RESTART_MENU

goto DASHBOARD

:RESTART_MENU
cls
echo ===================================================================
echo   PILIH SERVICE UNTUK DI-RESTART (Ketik nama atau sebagian nama)
echo ===================================================================
echo   - sangsakala-api
echo   - sangsakala-socket
echo   - score-viewer
echo   - sangsakala-admin
echo   - sangsakala-web
echo.
echo   - Ketik 'B' untuk kembali ke Dashboard
echo ===================================================================
set /p r_opt="Ketik nama service yang mau di-restart: "
if /i "%r_opt%"=="b" goto DASHBOARD

echo.
echo Me-restart %r_opt% ...
call pm2 restart %r_opt%
timeout /t 2 >nul
goto DASHBOARD
