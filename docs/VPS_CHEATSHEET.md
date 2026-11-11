# 🛡️ VPS CHEAT SHEET: KONEKSI, DEPLOYMENT & DATABASE
**Ekosistem Sangsakala (IHC 2026 & Selekcab FESPATI Garut)**  
*Dokumen operasional resmi untuk AI Assistant & Tim IT. Dirancang agar di sesi manapun, proses git push, git pull, build, dan restart PM2 berlangsung instan tanpa perlu eksplorasi ulang.*

---

## 🤖 BAGIAN 0: PANDUAN KILAT UNTUK AI ASSISTANT (BACA INI DULU!)

Jika user meminta:  
👉 *"git push git pull"*  
👉 *"deploy ke vps"*  
👉 *"restart pm2"*  
👉 *"update vps"*

### ⚡ CARA TERCEPAT: Gunakan Automation Script `deploy.ps1`
Jalankan perintah ini langsung dari terminal PowerShell di root workspace (`d:\Baelz\Unduhan\Fespati Stuff\Sangsakala`):

```powershell
# 1. Otomatis deteksi repo yang berubah -> git push lokal -> pull & build & restart di VPS
.\deploy.ps1

# 2. Cek status PM2 di VPS & kirim laporan verifikasi ke WAG
.\deploy.ps1 status
.\deploy.ps1 status -Verification "Pengujian syntax lolos; Seluruh 7 PM2 services online"

# 3. Force deploy project tertentu dengan pesan verifikasi dinamis:
.\deploy.ps1 web "fix: update navbar" -Verification "Build lolos; visual test responsive"
.\deploy.ps1 score "fix: border takikan" -Verification "Build bun lolos; garis chamfer tersambung rapi"
.\deploy.ps1 admin    # sangsakala-admin saja
.\deploy.ps1 api      # sangsakala-api saja
.\deploy.ps1 socket   # sangsakala-socket saja
.\deploy.ps1 all      # Semua frontend & backend
```

> 📢 **NOTIFIKASI WHATSAPP OTOMATIS (WAG 120363432450781594@g.us):**  
> Setiap kali menjalankan `deploy.ps1` (termasuk `.\deploy.ps1 status`), script otomatis mengirim laporan audit/deploy ke grup WhatsApp tanpa emoji lengkap dengan butir point *Verifikasi & Uji Coba* serta link testing frontend.


> ⚠️ **STRUKTUR REPOSITORI (PENTING):**  
> Folder root `Sangsakala` **BUKAN** repositori git tunggal (tidak ada `.git` di root).  
> Terdapat **6 repositori mandiri** dengan konfigurasi branch berbeda:
> - `sangsakala-web` ➡️ branch **`main`**
> - `score-viewer` ➡️ branch **`master`** (di VPS foldernya bernama **`score-viewer-ihc`**)
> - `sangsakala-admin` ➡️ branch **`master`**
> - `sangsakala-api` ➡️ branch **`master`**
> - `sangsakala-socket` ➡️ branch **`master`**
> - `sangsakala-wabot` ➡️ branch **`master`** (nama proses PM2 adalah **`wabot-backend`**)

---

## 🔑 BAGIAN 1: KREDENSIAL AKSES SSH VPS

| Parameter | Nilai Resmi |
|---|---|
| **Host / IP VPS** | `103.175.220.11` |
| **Username** | `sangsakala` |
| **SSH Key File** | `D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem` |
| **Port SSH** | `22` (Default) |
| **Runtime Utama** | `bun` (Node v22.23.4 via NVM) |

### Perintah Masuk Terminal VPS (SSH Interaktif):
```powershell
ssh -i "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem" -o StrictHostKeyChecking=no sangsakala@103.175.220.11
```

---

## 🗺️ BAGIAN 2: PETA REPOSITORI, FOLDER VPS, PORT, & DOMAIN

| Nama Project | Path Lokal | Path di VPS | Branch | Port | Nama PM2 | Domain / Subdomain Publik |
|---|---|---|---|---|---|---|
| **`sangsakala-web`** | `sangsakala-web` | `/home/sangsakala/sangsakala-web` | **`main`** | `3003` | `sangsakala-web` | `https://sangsakala.com`<br>`https://www.sangsakala.com` |
| **`score-viewer`** | `score-viewer` | `/home/sangsakala/score-viewer-ihc` | **`master`** | `3000` | `score-viewer` | `https://scoring-day-selekcab-garut-2026.sangsakala.com`<br>`https://indonesia-horsebow-competition-2026.sangsakala.com`<br>`https://ihc.sangsakala.com` |
| **`sangsakala-admin`** | `sangsakala-admin` | `/home/sangsakala/sangsakala-admin` | **`master`** | `4001` | `sangsakala-admin` | `https://admin.sangsakala.com` |
| **`sangsakala-api`** | `sangsakala-api` | `/home/sangsakala/sangsakala-api` | **`master`** | `4000` | `sangsakala-api` | `https://api.sangsakala.com` |
| **`sangsakala-socket`**| `sangsakala-socket` | `/home/sangsakala/sangsakala-socket` | **`master`** | `3002` | `sangsakala-socket` | `https://socket.sangsakala.com` |
| **`sangsakala-wabot`** | `sangsakala-wabot` | `/home/sangsakala/sangsakala-wabot` | **`master`** | - | `wabot-backend` | `https://wabot.sangsakala.com` |

---

## ⚡ BAGIAN 3: 1-LINER MANUAL CEPAT (PUSH LOKAL + DEPLOY VPS)

Jika tidak menggunakan `deploy.ps1`, jalankan perintah 1-liner berikut dari PowerShell lokal:

### 1. `sangsakala-web` (Push Lokal ➡️ VPS Pull ➡️ Build ➡️ Restart)
```powershell
git -C "sangsakala-web" add -A && git -C "sangsakala-web" commit -m "update web" && git -C "sangsakala-web" push origin main && ssh -i "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem" -o StrictHostKeyChecking=no sangsakala@103.175.220.11 "cd /home/sangsakala/sangsakala-web && git pull origin main && bun run build && pm2 restart sangsakala-web && pm2 status"
```

### 2. `score-viewer` (Push Lokal ➡️ VPS Pull ➡️ Build ➡️ Restart)
```powershell
git -C "score-viewer" add -A && git -C "score-viewer" commit -m "update score-viewer" && git -C "score-viewer" push origin master && ssh -i "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem" -o StrictHostKeyChecking=no sangsakala@103.175.220.11 "cd /home/sangsakala/score-viewer-ihc && git pull origin master && bun run build && pm2 restart score-viewer && pm2 status"
```

### 3. `sangsakala-admin` (Push Lokal ➡️ VPS Pull ➡️ Build ➡️ Restart)
```powershell
git -C "sangsakala-admin" add -A && git -C "sangsakala-admin" commit -m "update admin" && git -C "sangsakala-admin" push origin master && ssh -i "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem" -o StrictHostKeyChecking=no sangsakala@103.175.220.11 "cd /home/sangsakala/sangsakala-admin && git pull origin master && bun run build && pm2 restart sangsakala-admin && pm2 status"
```

### 4. `sangsakala-api` (Push Lokal ➡️ VPS Pull ➡️ Bun Install ➡️ Restart)
```powershell
git -C "sangsakala-api" add -A && git -C "sangsakala-api" commit -m "update api" && git -C "sangsakala-api" push origin master && ssh -i "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem" -o StrictHostKeyChecking=no sangsakala@103.175.220.11 "cd /home/sangsakala/sangsakala-api && git pull origin master && bun install && pm2 restart sangsakala-api && pm2 status"
```

### 5. `sangsakala-socket` (Push Lokal ➡️ VPS Pull ➡️ Bun Install ➡️ Restart)
```powershell
git -C "sangsakala-socket" add -A && git -C "sangsakala-socket" commit -m "update socket" && git -C "sangsakala-socket" push origin master && ssh -i "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem" -o StrictHostKeyChecking=no sangsakala@103.175.220.11 "cd /home/sangsakala/sangsakala-socket && git pull origin master && bun install && pm2 restart sangsakala-socket && pm2 status"
```

### 6. Tiga Frontend Sekaligus (Web + Score + Admin)
```powershell
ssh -i "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem" -o StrictHostKeyChecking=no sangsakala@103.175.220.11 "cd /home/sangsakala/sangsakala-web && git pull origin main && bun run build && cd /home/sangsakala/score-viewer-ihc && git pull origin master && bun run build && cd /home/sangsakala/sangsakala-admin && git pull origin master && bun run build && pm2 restart sangsakala-web score-viewer sangsakala-admin && pm2 status"
```

### 7. Seluruh Ekosistem Sekaligus (Full Deploy)
```powershell
ssh -i "D:\Baelz\Unduhan\Fespati Stuff\Sangsakala\sangsakala.pem" -o StrictHostKeyChecking=no sangsakala@103.175.220.11 "cd /home/sangsakala/sangsakala-web && git pull origin main && bun run build && cd /home/sangsakala/score-viewer-ihc && git pull origin master && bun run build && cd /home/sangsakala/sangsakala-admin && git pull origin master && bun run build && cd /home/sangsakala/sangsakala-api && git pull origin master && bun install && cd /home/sangsakala/sangsakala-socket && git pull origin master && bun install && pm2 restart sangsakala-web score-viewer sangsakala-admin sangsakala-api sangsakala-socket && pm2 status"
```

---

## 🛠️ BAGIAN 4: MANUAL COMMANDS DI DALAM VPS (SSH SESSION)

Jika sedang login di terminal VPS:

```bash
# Update & build sangsakala-web
cd /home/sangsakala/sangsakala-web && git pull origin main && bun run build && pm2 restart sangsakala-web

# Update & build score-viewer
cd /home/sangsakala/score-viewer-ihc && git pull origin master && bun run build && pm2 restart score-viewer

# Update & build sangsakala-admin
cd /home/sangsakala/sangsakala-admin && git pull origin master && bun run build && pm2 restart sangsakala-admin

# Update sangsakala-api
cd /home/sangsakala/sangsakala-api && git pull origin master && bun install && pm2 restart sangsakala-api

# Update sangsakala-socket
cd /home/sangsakala/sangsakala-socket && git pull origin master && bun install && pm2 restart sangsakala-socket
```

---

## 📊 BAGIAN 5: MONITORING & CEK LOGS PM2

```bash
# Tabel status semua proses
pm2 status

# Cek logs real-time per service
pm2 logs sangsakala-web --lines 50
pm2 logs score-viewer --lines 50
pm2 logs sangsakala-admin --lines 50
pm2 logs sangsakala-api --lines 50
pm2 logs sangsakala-socket --lines 50
pm2 logs wabot-backend --lines 50

# Restart per service
pm2 restart sangsakala-web
pm2 restart score-viewer
pm2 restart sangsakala-admin
pm2 restart sangsakala-api
pm2 restart sangsakala-socket

# Resource monitor interaktif
pm2 monit
```

---

## 🌐 BAGIAN 6: DAFTAR URL UNTUK VERIFIKASI & OPEN GRAPH TEST

Gunakan website [OpenGraph.xyz](https://www.opengraph.xyz/) atau [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) untuk memeriksa preview social media:

### 1. Portal Sangsakala Web:
- `https://sangsakala.com` (Homepage / Root OG)
- `https://sangsakala.com/about` (Tentang Yayasan & Sangsakala)
- `https://sangsakala.com/events` (Kalender Turnamen)
- `https://sangsakala.com/donasi` (Infaq & Wakaf Pembinaan)
- *Detail Event (OG Poster custom)*: `https://sangsakala.com/events/selekcab-garut-2026`

### 2. Live Scoring Day Selekcab FESPATI Garut:
- `https://scoring-day-selekcab-garut-2026.sangsakala.com` (Papan Skor & Klasemen)
- `https://scoring-day-selekcab-garut-2026.sangsakala.com/absen` (Absensi Archer)
- `https://scoring-day-selekcab-garut-2026.sangsakala.com/data-entry` (Input Wasit)
- `https://scoring-day-selekcab-garut-2026.sangsakala.com/runner` (Target Runner)
- `https://scoring-day-selekcab-garut-2026.sangsakala.com/validasi-pembayaran` (Admin Finance)

### 3. IHC 2026 (Indonesia Horsebow Competition):
- `https://indonesia-horsebow-competition-2026.sangsakala.com`
- `https://ihc.sangsakala.com`

### 4. IT Admin & Scoring Desk:
- `https://admin.sangsakala.com` (Favicon resmi & Dynamic Valorant OG)

### 5. Backend Services:
- `https://api.sangsakala.com/health`
- `https://socket.sangsakala.com`

---

## 📦 BAGIAN 7: BACKUP & RESTORE DATABASE POSTGRESQL

### 1. Eksekusi Backup di VPS:
```bash
mkdir -p ~/backups_sangsakala

# Backup format dump (Kompak, rekomendasi untuk pg_restore)
pg_dump -U sangsakala -d sangsakala -F c -b -v -f ~/backups_sangsakala/sangsakala_backup_$(date +%Y%m%d_%H%M%S).dump

# Plain SQL
pg_dump -U sangsakala -d sangsakala -F p -v -f ~/backups_sangsakala/sangsakala_backup_$(date +%Y%m%d_%H%M%S).sql
```

### 2. Download / Sync Database VPS ke Komputer Lokal:
Jalankan script lokal:
```powershell
.\scripts\db\sync_db_from_vps.ps1
```

### 3. Restore Database di VPS (Rollback):
```bash
# 1. Putuskan koneksi aktif
sudo -u postgres psql -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'sangsakala' AND pid <> pg_backend_pid();"

# 2. Re-create database kosong
sudo -u postgres psql -c "DROP DATABASE sangsakala;"
sudo -u postgres psql -c "CREATE DATABASE sangsakala OWNER sangsakala;"

# 3. Restore dari file dump
pg_restore -U sangsakala -d sangsakala -v ~/backups_sangsakala/NAMA_FILE_BACKUP.dump
```

### 4. Eksekusi Remote Query & DDL (Anti-Quote Stripping via PowerShell Pipe):
Gunakan tanda *pipe* (`|`) untuk menghindari kutip terpotong oleh OpenSSH di Windows:
```powershell
# Cek query cepat
"SELECT count(*) FROM event_categories;" | ssh -i ".\sangsakala.pem" sangsakala@103.175.220.11 "PGPASSWORD=sangsakala2026 psql -U sangsakala -d sangsakala -h localhost"

# Eksekusi DDL langsung
"ALTER TABLE event_categories ADD COLUMN IF NOT EXISTS contoh_kolom BOOLEAN DEFAULT false;" | ssh -i ".\sangsakala.pem" sangsakala@103.175.220.11 "PGPASSWORD=sangsakala2026 psql -U sangsakala -d sangsakala -h localhost"

# Eksekusi file .sql utuh dari laptop
Get-Content .\migrasi.sql | ssh -i ".\sangsakala.pem" sangsakala@103.175.220.11 "PGPASSWORD=sangsakala2026 psql -U sangsakala -d sangsakala -h localhost"
```
> 📌 *Catatan: Setiap eksekusi DDL wajib dicatat secara kronologis di [`docs/DATABASE_SCHEMA_MIGRATIONS.md`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/docs/DATABASE_SCHEMA_MIGRATIONS.md).*

---

## 🗄️ BAGIAN 8: REDIS CACHE & MUTEX LOCK

Sistem *Distributed Mutex* untuk mencegah *Race Condition* di `score-viewer` data-entry dikendalikan sepenuhnya oleh **Redis** (terintegrasi pada `sangsakala-socket`). 

### 1. Perintah Operasional Dasar Redis di VPS:
```bash
# Cek status layanan Redis
sudo systemctl status redis-server

# Jika Redis belum terinstal di VPS baru
sudo apt update && sudo apt install redis-server -y
sudo systemctl enable --now redis-server

# Masuk ke Redis CLI (Interaktif)
redis-cli

# Monitor kunci/aktivitas real-time (hanya untuk debugging, awas CPU tinggi)
redis-cli MONITOR
```

### 2. Manajemen Kunci (Mutex Lock) Darurat:
Jika terjadi insiden langka di mana kunci *socket* nyangkut dan panitia tidak bisa masuk form:
```bash
# Menghapus paksa semua lock antrean yang nyangkut (Clear all mutex)
redis-cli --scan --pattern "lock:*" | xargs -r redis-cli DEL

# Mengecek siapa yang sedang mengunci antrean tertentu
redis-cli GET "lock:UUID-FOTO-ANTREAN"
```

---

## ⚠️ BAGIAN 9: ATURAN KRITIS (COMMON TRAPS & GOTCHAS)

1. **JANGAN GANGGU OG POSTER EVENT KUSTOM**:
   Halaman detail event (`/events/[slug]`) dan checkout registrasi (`/checkout/registration`) **TIDAK BOLEH** ditimpa template OG dinamis umum. Halaman tersebut memiliki poster event rasio 16:9 spesifik turnamen yang wajib dipertahankan.

2. **WAJIB ADA `metadataBase` DI APP NEXT.JS**:
   Jika `metadataBase` tidak diset di root `layout.tsx`, Next.js akan menghasilkan URL Open Graph dengan prefix `http://localhost:3000/...`. Crawler dari luar (seperti `opengraph.xyz`) akan gagal merender atau terkena blokir Private Network Access. Selalu set:
   ```typescript
   metadataBase: new URL('https://admin.sangsakala.com') // sesuaikan domain
   ```

3. **MIDDLEWARE WAJIB MELOLOSKAN `/opengraph-image` & `/icon`**:
   Next.js App Router menyajikan OG image di route extensionless `/opengraph-image`. Jika project memiliki Auth Middleware (seperti `sangsakala-admin`), route `/opengraph-image` dan `/icon` **wajib di-whitelist** agar crawler tidak di-redirect HTTP 307 ke `/login`.

4. **NAMA FOLDER VPS BERBEDA**:
   Local: `score-viewer` ➡️ VPS: `/home/sangsakala/score-viewer-ihc`.

5. **BRANCH GIT BERBEDA**:
   `sangsakala-web` menggunakan branch **`main`**. Seluruh repositori lainnya menggunakan branch **`master`**.
