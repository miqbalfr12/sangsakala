# 🏛️ Sangsakala Ecosystem

> **Enterprise Monorepo Panahan Tradisional (*Horsebow & Jemparingan*) Nusantara**  
> Powered by Turborepo, Bun Workspaces, Hono.js v4, Next.js 16 (React 19), & PostgreSQL 16 SSOT.

---

## 🏗️ Struktur Monorepo

```text
sangsakala/
├── apps/
│   ├── api/         # Core REST API & Scoring Gateway (Hono on Bun — Port 4000)
│   ├── viewer/      # Tactical HUD Live Score (Next.js 16 — Port 3005)
│   ├── admin/       # Command Center Panitia & Rekapitulasi (Next.js 16 — Port 4001)
│   ├── web/         # Portal Registrasi Atlet & Informasi (Next.js 16 — Port 3003)
│   ├── finance/     # Manajemen Keuangan & LPJ Organisasi (Next.js 16 — Port 4002)
│   ├── socket/      # Realtime Event & Distributed Mutex Lock (Bun Socket — Port 3002)
│   └── wabot/       # WhatsApp Automation & Broadcast Gateway (Node.js Puppeteer — Port 3000)
├── packages/
│   ├── fespati-engine/  # Zero-dependency Pure TypeScript Scoring Engine (7 Target Face Strategy)
│   ├── types/           # SSOT Data Contracts & PostgreSQL 16 Drizzle Schema
│   └── ui/              # Tactical HUD Components (Chamfer Aesthetic & Keypads)
├── scripts/
│   ├── local/       # Automation scripts for local Windows dev (deploy.ps1, version.ps1, etc.)
│   └── vps/         # Linux bash maintenance scripts (auto backup, log size, version.sh)
└── docs/            # Central Architecture & Integration Documentation
```

---

## 🎯 7 Sasaran Resmi (Target Face Profiles)
1. **RING_6**: FESPATI Standar Horsebow (`1..6`, `+` = 6 poin)
2. **RING_5**: Tradisional 5 Ring (`1..5`, `+` = 5 poin)
3. **MEGA_MENDUNG**: Jemparingan Mataraman Modern (`1..10`, tanpa `+`)
4. **BANDULAN**: Jemparingan Molo Tradisional (`2` Merah, `1` Putih, `M`)
5. **RING_PUTA**: Puta Ring Konsentris (`1..2`, `M`)
6. **PUTA**: Puta Statis Manuk-manukan (`1` Hit, `0` Miss)
7. **ZHAMBY**: Horseback Archery & Zhamby Atu (`1` Hit, `0` Miss)

---

## 🚀 Perintah Cepat

```bash
# Install seluruh dependensi workspace
bun install

# Menjalankan seluruh aplikasi dev
bun dev

# Build seluruh aplikasi
bun build

# Menjalankan automated test suite Vitest
bun test
```

---
*Sangsakala — Single Source of Truth Tournament Ecosystem.*
