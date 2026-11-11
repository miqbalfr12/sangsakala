# 🏹 Task List Ekosistem Backend Sangsakala

Dokumen pelacak eksekusi implementasi backend terpusat `sangsakala-api`, IT dashboard `sangsakala-admin`, dan integrasi dengan `score-viewer`, `sangsakala-web`, serta Google Apps Script (GAS) sebagai backup.

---

## 📌 Prinsip & Aturan Emas Migrasi (Berdasarkan `implementation_plan.md`)

Setiap langkah dalam pengerjaan task list ini **wajib mematuhi 7 aturan baku** berikut:

1. **Safety First & Non-Destructive**: Sistem lama (`score-viewer`, `sangsakala-web`, dan Google Apps Script) **tidak boleh diubah atau dirusak** sebelum modul baru 100% selesai dan teruji.
2. **Sidecar Development**: `sangsakala-api` dan `sangsakala-admin` dibangun sebagai proyek mandiri di foldernya masing-masing.
3. **Dual-Write & Zero-Downtime Fallback**:
   - Tulis: Masuk PostgreSQL lebih dulu (< 50ms), lalu worker BullMQ menulis ke Google Sheets di latar belakang.
   - Baca: Langsung dari PostgreSQL. Jika server VPS offline, frontend otomatis fallback ke GAS detik itu juga.
4. **Dual-Storage Media**:
   - Foto scorecard dan bukti bayar disimpan di harddisk lokal VPS (`/uploads/`) agar load instan tanpa kuota, sekaligus di-sync ke Google Drive via GAS untuk arsip cloud.
5. **G-BT Engine & Aturan Lapangan FESPATI**:
   - G-BT hanya diberikan setelah status pembayaran **LUNAS**.
   - Alokasi G-BT wajib **padat tanpa celah** (*contiguous*), target selalu mulai dari **A**.
   - Admin IT berhak melakukan *manual override* (tukar posisi bantalan) di lapangan.
   - Hirarki Tie-Breaker mutlak: `Total Skor` ➔ `Jml +` ➔ `Jml 6` ➔ `Jml 5` ➔ Indikator `PERLU SHOOT-OFF`.
6. **Multi-Event by Design**:
   - Seluruh tabel database wajib menyertakan kolom `event_id` (Event aktif: `indonesia-horsebow-competition-2026`).
7. **Mitigasi DDoS & Keamanan 4 Lapis**:
   - Cloudflare Proxy (menyembunyikan IP VPS), Nginx Rate Limiter, Redis Micro-Cache (3 detik untuk live score), dan Failover Panic Button.

---

## 🚀 Fase 1: Fondasi VPS, Database PostgreSQL, & Auth

### 1.1 Persiapan Project `sangsakala-api`
- [x] Inisialisasi folder project `sangsakala-api` menggunakan runtime **Bun** + **Hono.js**.
- [x] Konfigurasi TypeScript, ESLint, dan script package manager (`bun run dev`, `bun run build`).
- [x] Setup struktur folder: `src/db`, `src/routes`, `src/middleware`, `src/workers`, `src/lib`.

### 1.2 Database Schema & Koneksi (Drizzle ORM + PostgreSQL)
- [x] Konfigurasi koneksi PostgreSQL pool di `src/db/index.ts`.
- [x] Buat Drizzle schema lengkap di `src/db/schema.ts`:
  - [x] Tabel `events` (multi-event support).
  - [x] Tabel `event_categories` (konfigurasi G-BT, kuota kualifikasi, eliminasi, aduan).
  - [x] Tabel `participants` (biodata lengkap atlet).
  - [x] Tabel `participant_categories` (relasi atlet multi-kategori, G-BT, status bayar).
  - [x] Tabel `panitia_users` (nama, PIN hash, role, status).
  - [x] Tabel `score_queue` (antrean foto & scorecard dari runner).
  - [x] Tabel `score_records` (arsip skor per rambahan).
  - [x] Tabel `rankings` (peringkat klasemen).
  - [x] Tabel `aduan_matches` (bagan pertandingan head-to-head).
  - [x] Tabel `gas_sync_log` (antrean & riwayat sinkronisasi ke Google Sheets).
  - [x] Tabel `activity_logs` (audit trail aktivitas panitia).
- [x] Generate & eksekusi migrasi Drizzle ke database PostgreSQL (12 tabel berhasil dibuat!).

### 1.3 Seeding Data Awal & Script Import Spreadsheet
- [x] Buat script seeder `src/db/seed.ts` untuk Event aktif `indonesia-horsebow-competition-2026`.
- [x] Seed 8 Kategori resmi + 1 Kategori dummy (`demo-template`) + 1 Kategori `official` dengan parameter G-BT default.
- [x] Buat script `src/db/migrate-sheet.ts` untuk membaca tab `Pendaftaran Event` dan `Data Panitia` dari Spreadsheet Master secara aman (Read-Only) lalu menyimpannya ke PostgreSQL (184 peserta, 189 kategori atlet, 17 panitia berhasil diimpor!).

### 1.4 Modul Autentikasi & Keamanan (JWT + PIN)
- [x] Buat endpoint `POST /auth/login` (verifikasi PIN panitia & master PIN bypass ➔ terbitkan Access Token JWT & Refresh Token Redis).
- [x] Buat endpoint `POST /auth/refresh` & `POST /auth/logout`.
- [x] Buat endpoint `POST /auth/force-logout-all` (kick seluruh sesi panitia via Redis).
- [x] Buat middleware JWT verifier & role authorization (`master`, `runner`, `data-entry`, `absen`, `validasi`).
- [x] Pasang Rate-Limiting middleware untuk proteksi serangan brute-force PIN.

### 1.5 Background Worker Dual-Write (BullMQ + Redis)
- [x] Setup koneksi Redis di `src/lib/redis.ts` (terhubung ke Upstash Redis).
- [x] Buat BullMQ queue & worker di `src/workers/gas-sync.worker.ts`.
- [x] Implementasikan retry logic (exponential backoff 3x) dan pencatatan status ke tabel `gas_sync_log`.

---

## 🎯 Fase 2: Scoring Pipeline & Dual-Write Engine

### 2.1 Endpoint Antrean Runner & Storage Foto Lokal
- [x] Buat folder `/uploads/scorecards` di VPS dengan izin akses aman.
- [x] Buat endpoint `POST /queue/upload`:
  - [x] Simpan file foto langsung ke harddisk VPS (`src/lib/storage.ts`).
  - [x] Simpan data antrean ke tabel `score_queue` PostgreSQL.
  - [x] Enqueue job sinkronisasi foto & scorecard ke GAS di latar belakang via BullMQ.
  - [x] Return respon `200 OK` kilat (< 50ms) ke Runner.

### 2.2 Endpoint Data-Entry & Input Skor
- [x] Buat endpoint `GET /queue` (mengambil antrean skor aktif dari PostgreSQL dengan kamus kompatibilitas penuh untuk UI Data-Entry).
- [x] Buat endpoint `POST /scores/input`:
  - [x] Simpan rincian skor rambahan ke `score_records`.
  - [x] Update status antrean di `score_queue` menjadi `DONE`.
  - [x] Enqueue job update skor ke Spreadsheet Kategori di background worker.

### 2.3 Mesin Perhitungan Ranking & Tie-Breaker FESPATI
- [x] Implementasi fungsi kalkulasi klasemen otomatis dengan hirarki tie-breaker resmi:
  1. `total_skor` DESC
  2. `jml_plus` DESC (Target '+' bernilai 6 poin)
  3. `jml_6` DESC
  4. `jml_5` DESC
- [x] Logika penandaan otomatis status `PERLU SHOOT-OFF` jika poin identik di batas kritis cutoff/juara.
- [x] Buat endpoint `GET /scores/rankings/:categoryId`.

### 2.4 Integrasi & Uji Coba Simulasi di `score-viewer`
- [x] Pasang environment variable `NEXT_PUBLIC_USE_NEW_BACKEND` di `score-viewer/.env.local`.
- [x] Modifikasi `app/api/runner-upload/route.ts`, `app/api/get-score-queue/route.ts`, dan `app/api/input-score/route.ts` dengan pola Zero-Downtime Fallback (prioritas `sangsakala-api`, otomatis fallback ke GAS jika server offline).
- [x] Uji coba simulasi upload & scoring end-to-end terbukti berhasil 100%.
- [x] Verifikasi `npm run build` di `score-viewer` sukses tanpa error (Exit Code 0).

---

## 💳 Fase 3: Alur Pembayaran, G-BT Auto-Packer, & Absen

### 3.1 G-BT Auto-Packer Engine
- [x] Buat algoritma alokasi G-BT Kualifikasi otomatis (`src/lib/gbt.ts`):
  - [x] Mulai dari `start_gelombang` & `start_bantalan`.
  - [x] Mengisi target berurutan (`A`, `B`, `C`, dst).
  - [x] Alokasi padat tanpa celah (*contiguous packing*).
  - [x] Berjalan otomatis saat status pembayaran berubah menjadi `LUNAS`.
  - [x] Teruji 100% pada 184 atlet across all 10 event categories.

### 3.2 Endpoint Manajemen Pembayaran & WhatsApp Bot
- [x] Buat endpoint `GET /payments/pending` (daftar peserta menunggu validasi, lunas, & belum bayar langsung dari PostgreSQL < 20ms).
- [x] Buat endpoint `POST /payments/validate`:
  - [x] Update status `LUNAS` di PostgreSQL.
  - [x] Alokasikan nomor urut pembayaran (`payment_seq`) & posisi G-BT via `autoPackCategoryGBT`.
  - [x] Kembalikan payload peserta lengkap untuk pembuatan E-Tiket PDF ber-QR Code unik (AES encrypted).
  - [x] Enqueue update ke Sheet Master di background worker (BullMQ Dual-Write).
- [x] Buat endpoint `POST /payments/reject` & `POST /payments/upload-bukti` dengan penyimpanan foto bukti lokal.

### 3.3 Endpoint Absen Scanner Lapangan
- [x] Buat endpoint `POST /absen/decode-qr`:
  - [x] Dekripsi AES QR E-Tiket menggunakan `QR_SECRET`.
  - [x] Query data atlet beserta posisi G-BT langsung dari PostgreSQL.
- [x] Buat endpoint `POST /absen`:
  - [x] Catat status `hadir = true` dan simpan foto bukti hadir ke disk lokal VPS (`uploads/absen/`).
  - [x] Enqueue update hadir ke Spreadsheet Master di background worker.
- [x] Hubungkan endpoint `pending-validations`, `validate-payment`, `reject-payment`, `upload-bukti`, dan `absen-scanner` di `score-viewer` ke backend baru dengan pola Zero-Downtime Fallback (Build verified with 0 errors).

---

## 🖥️ Fase 4: IT Admin Dashboard (`sangsakala-admin`)

### 4.1 Inisialisasi Project `sangsakala-admin`
- [x] Setup project Next.js 16 (React 19, Tailwind CSS v4, Lucide Icons, Sonner) di folder `sangsakala-admin` (Build verifikasi 0 error).
- [x] Konfigurasi routing subdomain `admin.sangsakala.com` (Port 3005).
- [x] Halaman login terproteksi PIN Keypad interaktif + Master PIN bypass (`/login`).

### 4.2 Halaman & Fitur Dashboard IT
- [x] **Halaman Overview (`/`)**:
  - Ringkasan KPI: Total Pendaftar, Lunas, Hadir, Antrean Skor, Gagal Sync GAS.
  - Hub aksi cepat dan daftar kategori resmi.
- [x] **Halaman Peserta (`/participants`)**:
  - Tabel interaktif (search, filter kategori, filter status bayar, filter absen).
  - Modal edit profil atlet/klub secara inline dengan pencatatan audit log di `activity_logs`.
- [x] **Halaman G-BT Manager (`/gbt`)**:
  - Visualisasi bantalan per gelombang dengan slot target A, B, C.
  - Tombol **Auto-Pack Padat 1-Klik** (`/admin/gbt/autopack/:categoryId`).
  - Fitur **Manual Override** (tukar/pindah posisi bantalan atlet di lapangan).
- [x] **Halaman Kontrol Skor & Antrean (`/queue`)**:
  - Live monitor antrean scorecard runner dengan foto thumbnail dan auto-refresh.
  - Tabel klasemen live tie-breaker FESPATI (+ bernilai 6 poin) & penanda atlet butuh shoot-off.
- [x] **Halaman Bagan Aduan (`/bracket`)**:
  - Kuota lolos kualifikasi (16 Besar, 32 Besar, 8 Besar).
  - Generator seeding aduan standar internasional (Match 1: #1 vs #16, Match 2: #8 vs #9, dst).
  - Bagan visualisasi interaktif head-to-head.
- [x] **Halaman Monitoring Sinkronisasi GAS (`/sync-log`)**:
  - Monitor antrean BullMQ dual-write ke Google Sheets (DONE, PENDING, FAILED).
  - Tombol manual retry untuk antrean yang gagal kirim ke Google.
- [x] **Halaman Pengaturan & Sinkronisasi (`/settings`)**:
  - Tombol **[ 🔄 Sinkronkan Data Panitia dari Spreadsheet (1-Klik) ]**.
  - Tombol Panic Button **[ 🚨 Kick / Force Logout Semua Sesi Panitia ]**.
  - Spesifikasi arsitektur server real-time.

---

## 📄 Fase 5: Generator PDF Mandiri & Pendaftaran Publik

### 5.1 Generator PDF di Server & IT Admin
- [x] Buat modul **Pusat Cetak Dokumen** di `sangsakala-admin` (`/print`):
  - [x] Template cetak **Scoring Sheet Kualifikasi** siap cetak A4 lengkap dengan tabel 6 rambahan @ 6 arrow, kolom paraf wasit & atlet, dan badge slot bantalan.
  - [x] Template cetak **Sertifikat Turnamen Penghargaan** resmi FESPATI.
  - [x] Template cetak **E-Tiket & Official Athlete Pass** dengan QR code dan detail G-BT.
  - [x] Format pixel-perfect `@media print` A4 dengan page-break otomatis tanpa perlu Google Spreadsheet lagi.

### 5.2 Integrasi Portal Pendaftaran `sangsakala-web`
- [x] Endpoint intake pendaftaran instan di `sangsakala-api` (`POST /register`).
- [x] Perbarui `submitOrder.ts` di `sangsakala-web` dengan pola Zero-Downtime Fallback:
  - [x] Prioritas 1: Menulis langsung ke `sangsakala-api` (PostgreSQL < 30ms).
  - [x] Background worker BullMQ mengantrekan dual-write ke Google Sheets secara pasif.
  - [x] Fallback otomatis ke Google Apps Script jika server VPS sedang offline.
- [x] Verifikasi build seluruh ekosistem: `sangsakala-api` (0 error), `sangsakala-admin` (0 error), `score-viewer` (0 error), `sangsakala-web` (0 error).
