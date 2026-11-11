@echo off
title Sangsakala Monorepo - Local Development Orchestrator
color 0B

echo ===============================================================================
echo            SANGSAKALA ECOSYSTEM (GEN-3 MONOREPO) - LOCAL DEV RUNNER           
echo ===============================================================================
echo [INFO] Menyalakan seluruh service development menggunakan Turborepo...
echo [INFO] Alokasi Port Resmi (Zero Parity Identik VPS):
echo        - apps/wabot    : http://localhost:3000 (Node.js)
echo        - apps/socket   : http://localhost:3002 (Bun Engine)
echo        - apps/web      : http://localhost:3003 (Next.js 16)
echo        - apps/viewer   : http://localhost:3005 (Next.js 16)
echo        - apps/api      : http://localhost:4000 (Hono Bun)
echo        - apps/admin    : http://localhost:4001 (Next.js 16)
echo        - apps/finance  : http://localhost:4002 (Next.js 16)
echo ===============================================================================
echo.

cd /d "%~dp0\..\.."
bun dev
