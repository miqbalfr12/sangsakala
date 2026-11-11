# 🏹 SANGSAKALA ECOSYSTEM — ARCHITECTURAL OVERVIEW & KNOWLEDGE BASE
> **Single Source of Truth** untuk seluruh Agen AI & Pengembang. Dokumen ini merangkum arsitektur, tech stack, daftar endpoint/fungsi teknis, data flow, inter-service communication, dan konfigurasi lingkungan dari seluruh 6 service aktif di monorepo/multi-service Sangsakala.

---

## 🗺️ High-Level System Architecture

Sistem Sangsakala dirancang untuk manajemen turnamen panahan terintegrasi: mulai dari pendaftaran atlet, absensi & verifikasi pembayaran, entry skor lapangan oleh runner/panitia secara real-time, penentuan bagan aduan/eliminasi, live-score scoreboard untuk penonton, hingga notifikasi WhatsApp otomatis.

```mermaid
flowchart TD
    subgraph Clients["🌐 Frontend & Clients"]
        WEB["sangsakala-web<br/>(Port 3003)<br/>Landing & Registrasi"]
        VIEWER["score-viewer<br/>(Port 3000)<br/>Live Score, Absen & Input Lapangan"]
        ADMIN["sangsakala-admin<br/>(Port 3005)<br/>Dashboard Panitia / Master Control"]
    end

    subgraph CoreServices["⚙️ Backend & Realtime"]
        API["sangsakala-api<br/>(Port 4000)<br/>Hono / Bun / Drizzle ORM"]
        SOCKET["sangsakala-socket<br/>(Port 3002)<br/>Express + Socket.io Server"]
        WABOT["sangsakala-wabot<br/>(Port 3000 / Webhook)<br/>whatsapp-web.js + Puppeteer"]
    end

    subgraph Storage["💾 Persistence"]
        DB[("PostgreSQL Database<br/>(Port 5432 - sangsakala)")]
    end

    %% Communications
    WEB -->|"REST (Pendaftaran/Config)"| API
    VIEWER -->|"REST (Auth PIN, Input Skor, Absen)"| API
    ADMIN -->|"REST (Manajemen Turnamen, Verifikasi)"| API

    VIEWER <-->|"WebSocket (Locks, Live Refresh, Global State)"| SOCKET
    ADMIN <-->|"WebSocket (Set Global State, Push Notif)"| SOCKET
    API -->|"HTTP POST /clear-cache"| SOCKET

    API -->|"HTTP POST /webhook-kirim (X-API-KEY)"| WABOT
    API <-->|"Drizzle ORM Queries"| DB
```

---

## 📦 Directory & Service Breakdown

---

### 1. ⚙️ `sangsakala-api` (Backend Core API)
- **Tech Stack**: Bun Runtime, Hono Web Framework, Drizzle ORM, Postgres.js, Zod, JWT (`jsonwebtoken`), Bcryptjs.
- **Port Default**: `4000`
- **Entry Point**: [`sangsakala-api/src/index.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/index.ts)
- **Kunci Environment (`.env`)**:
  - `PORT=4000`
  - `DATABASE_URL=postgresql://postgres:***@localhost:5432/sangsakala`
  - `JWT_SECRET`, `MASTER_PIN`, `QR_SECRET`
  - `SOCKET_URL=http://localhost:3002`
  - `WABOT_URL=https://wabot.sangsakala.com/webhook-kirim`
  - `WABOT_API_KEY=SANGSAKALA_RAHASIA_123`

#### 📋 Detail Endpoint & Fungsi Utama:
| Module/File | Method & Path | Fungsi & Logika Bisnis |
| :--- | :--- | :--- |
| `routes/auth.ts` | `POST /auth/login` | Login admin dengan username/password, return JWT token. |
| | `POST /auth/verify-pin` | Verifikasi PIN panitia lapangan (Runner, Data Entry, Absen, Master). |
| `routes/register.ts` | `POST /register` | Pendaftaran atlet publik, kalkulasi total biaya, pembuatan Order ID & nomor unik. |
| | `GET /register/categories` | Mengambil daftar kategori turnamen yang aktif & kuotanya. |
| `routes/payments.ts` | `GET /payments/list` | Menampilkan antrean bukti pembayaran yang perlu diverifikasi bendahara. |
| | `POST /payments/verify` | Approve/Reject pembayaran tiket. Jika approve, trigger kirim e-tiket via WhatsApp. |
| | `POST /payments/checkout` | Menerbitkan sesi DOKU Checkout untuk pendaftaran event (HMAC-SHA256 signature). |
| | `POST /payments/kta-checkout` | Menerbitkan sesi DOKU Checkout untuk pendaftaran KTA baru (Rp 125.000) atau perpanjangan (Rp 80.000). |
| | `POST /payments/bundle-checkout` | Menerbitkan sesi DOKU Checkout bundling tiket event + perpanjangan KTA. |
| | `POST /payments/doku-notify` | Webhook notifikasi pembayaran DOKU dengan verifikasi HMAC timing-safe digest. |
| | `GET /payments/check-doku/:invoiceNumber` | Polling status pembayaran DOKU real-time dari payment gateway. |
| `routes/kta.ts` | `GET /kta/verify/:ktaNumber` | Verifikasi validitas nomor KTA anggota FESPATI secara live. |
| | `GET /kta/search` | Pencarian anggota KTA berdasarkan nomor KTA atau nama. |
| | `POST /kta/register` | Pendaftaran KTA baru oleh anggota masyarakat. |
| | `POST /kta/renew` | Pengajuan perpanjangan masa aktif KTA (maksimal 1 tahun untuk anggota biasa). |
| | `POST /kta/my-status` | Cek status KTA pribadi dengan nomor KTA + nomor WhatsApp terdaftar. |
| | `GET /kta/admin/list` | Panitia: Daftar seluruh permohonan dan anggota KTA dengan filter status. |
| | `GET /kta/admin/:id` | Panitia: Detail lengkap data anggota KTA. |
| | `POST /kta/admin/:id/activate` | Panitia: Approval aktivasi resmi KTA setelah konfirmasi pusat (custom role & masa aktif). |
| | `POST /kta/admin/:id/reject` | Panitia: Penolakan permohonan KTA disertai alasan. |
| | `POST /kta/admin/:id/suspend` | Panitia: Suspend/pembekuan keanggotaan KTA. |
| | `POST /kta/admin/create` | Panitia: Tambah manual data anggota KTA historis tanpa pembayaran. |
| `routes/absen.ts` | `POST /absen/scan` | Scan QR code atlet di meja registrasi venue, mencatat kehadiran & stempel waktu. |
| | `GET /absen/stats` | Rekap kehadiran atlet per kategori secara langsung. |
| `routes/queue.ts` | `POST /queue/upload` | Runner upload foto lembar skor fisik dari bantalan ke server (`/uploads`). |
| | `GET /queue/pending` | Operator data-entry mengambil antrean foto scorecard yang belum diinput. |
| | `POST /queue/complete` | Menandai antrean foto selesai dikerjakan & melepaskan lock socket. |
| `routes/scores.ts` | `POST /scores/input` | Simpan skor panahan multi-target face (`RING_6`, `RING_5`, `MEGA_MENDUNG`, `RING_PUTA`, `PUTA`) dalam database transaction. Auto-kalkulasi peringkat dan evaluasi tie-breaker kumulatif (`R1 + R2 + ...`), dynamic winner switching, serta auto-advancement pemenang bracket aduan ke match lanjutan dan perebutan juara 3. |
| | `GET /scores/participant` | Mengambil matriks seluruh rambahan peserta dengan dukungan multi-babak dinamis (Kualifikasi, Eliminasi, dan Aduan 1v1). |
| | `GET /scores/live/:kategori` | Mengambil leaderboard live ranking kualifikasi/eliminasi. |
| | `POST /scores/shootoff` | Input nilai babak shoot-off (adu 1 anak panah terdekat ke pusat) jika seri. |
| `routes/admin/stages.ts` | `POST /admin/stages/toggle` | Mengunci atau membuka tahap (Kualifikasi -> Eliminasi -> Aduan -> UPP). |
| `routes/admin/gbt-kualifikasi.ts` | `POST /admin/gbt/generate` | Auto-generate alokasi Gelombang, Bantalan, Target (G-BT) untuk kualifikasi. |
| | `GET /admin/category-sheet/:categoryId` | Data lengkap spreadsheet (biodata, G-BT, kualifikasi, eliminasi, aduan, stage lock status, target face). |
| `routes/admin/gbt-aduan.ts` *(Controller modular didukung `src/services/`)* | `POST /admin/gbt/aduan/generate`, `POST /admin/gbt/aduan/draft`, `POST /admin/gbt/aduan/publish`, `POST /admin/gbt/aduan/release-juara/:categoryId` | Kelola bagan sistem gugur 2 (Final Langsung), 4 (SF), 8 (QF), 16 (1/8), 32 (1/16), didukung `aduanBracketService.ts` dan `aduanCertificateService.ts`. |
| | `POST /admin/gbt/aduan/matches/:matchId/finalize-early` | Sahkan match aduan lebih awal (misal 1 rambahan) dan tetapkan pemenang tanpa pending (via `aduanFinalizeService.ts`). |
| | `POST /admin/gbt/aduan/categories/:catId/finalize-final` | Sahkan kedua match final sekaligus (Emas & Juara 3) dan kunci podium ke participantCategories (via `aduanFinalizeService.ts`). |
| | `POST /admin/gbt/aduan/categories/:catId/reseed` | Susun ulang bagan aduan babak pertama dari hasil peringkat Eliminasi/Kualifikasi (via `aduanBracketService.ts`). |
| | `POST /admin/gbt/aduan/sync-certificates` | Sinkronisasi nomor surat sertifikat aduan dengan isolasi ketat `eventId` (via `aduanCertificateService.ts`). |
| `routes/admin/broadcast.ts` | `POST /admin/broadcast/wa` | Kirim pengumuman serentak ke seluruh WhatsApp atlet / nomor terdaftar. |
| `routes/finance/auth.ts` | `POST /api/finance/auth/login`, `POST /api/finance/auth/switch-context` | Login multi-role (`org_admin`, `approver`, `treasurer`, `applicant`, `auditor`) dan switch konteks organisasi. |
| `routes/finance/income.ts` | `GET /api/finance/income`, `POST /api/finance/income/manual` | Daftar riwayat pemasukan dan pencatatan kas/bank manual. |
| | `POST /api/finance/income/sync-registrations` | **[Idempotent Sync]** Sinkronisasi otomatis transaksi pendaftaran peserta turnamen (DOKU Gateway & LUNAS) ke pembukuan dan rekening bank organisasi. |
| `routes/finance/organizations.ts` | `GET /api/finance/organizations/all`, `POST /api/finance/organizations`, `GET /api/finance/organizations/accounts`, `POST /api/finance/organizations/accounts` | Manajemen multi-organisasi, master rekening kas/bank, dan event assignment. |
| `routes/finance/expenses.ts` | `GET /api/finance/expenses`, `POST /api/finance/expenses`, `POST /api/finance/expenses/:id/decision`, `POST /api/finance/expenses/:id/pay` | Pengajuan belanja panitia, approval hierarkis ketua, dan eksekusi pembayaran kasir. |
| `routes/finance/reports.ts` | `GET /api/finance/reports/summary`, `GET /api/finance/reports/cash-flow` | Ringkasan eksekutif saldo, arus kas net, pagu anggaran, dan burn rate. |

---

### 2. ⚡ `sangsakala-socket` (Realtime WebSocket Server)
- **Tech Stack**: Node.js, Express, Socket.io, In-memory state & JSON persistence (`state.json`, `dlq.json`).
- **Port Default**: `3002`
- **Entry Point**: [`sangsakala-socket/server.js`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-socket/server.js)

#### 📋 Detail Event WebSocket & API:
| Event / Endpoint | Type | Keterangan & Alur Kerja |
| :--- | :--- | :--- |
| `lock_item` | Client ➔ Server | Operator data entry mulai menginput antrean `queueId`. Redis melakukan `SETNX` atomik. Jika berhasil, broadcast `item_locked` agar operator lain tidak tabrakan. |
| `lock_denied` | Server ➔ Client | Bounce-back ke klien jika antrean sudah didahului oleh panitia lain pada sepersekian milidetik. |
| `unlock_item` | Client ➔ Server | Operator membatalkan/menutup form input. Redis `DEL`, lalu broadcast `item_unlocked`. |
| `disconnect` | Internal Socket | Jika koneksi operator putus/browser tertutup, otomatis melepaskan seluruh lock aktif operator tersebut. |
| `set_global_state` | Client ➔ Server | **[Auth Protected]** Komandan lapangan mengganti rambahan aktif (misal `Rambahan 2`) atau mengubah mode panggung. Wajib menyertakan PIN master, secret, atau token JWT Admin. |
| `global_state_changed` | Server ➔ Broadcast | Seluruh UI runner dan data entry otomatis update ke rambahan yang diset serentak. |
| `POST /clear-cache` | HTTP REST API | Dipanggil oleh `sangsakala-api`. Server langsung memancarkan event `livescore_updated` dan `stages_updated` ke seluruh display penonton tanpa jeda. |
| `new_queue_item` | Client ➔ Broadcast | Runner submit foto baru, notifikasi bunyi & muncul di dashboard operator data entry. |
| `send_push_notification` | Client ➔ Broadcast | **[Auth Protected]** Mengirim broadcast alert modal/toast darurat ke seluruh tablet panitia di lapangan. Wajib otentikasi Admin. |
| `force_logout_all` | Client ➔ Broadcast | **[Auth Protected]** Memaksa kick logout seluruh sesi panitia di lapangan. Wajib otentikasi Admin. |

---

### 3. 💬 `sangsakala-wabot` (WhatsApp Automation Service)
- **Tech Stack**: Node.js, Express, `whatsapp-web.js` (Puppeteer Chrome headless), `qrcode-terminal`.
- **Port Default**: `3000` (atau via reverse proxy / webhook)
- **Entry Point**: [`sangsakala-wabot/index.js`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-wabot/index.js)

#### 📋 Detail Fungsi & Handler:
| Method / Event | Path / Trigger | Keterangan |
| :--- | :--- | :--- |
| `POST /webhook-kirim` | REST Endpoint | Menerima payload `{ nomor, pesan, file }` terlindungi header `x-api-key`. Mendukung kirim teks maupun file dokumen PDF/tiket bergambar (Base64). |
| `client.on("qr")` | Terminal Event | Generate terminal QR Code untuk linking perangkat WhatsApp pertama kali. |
| `client.on("message_create")` | Inbound WA | Respon auto command bot di WA: `!ping` (test koneksi) dan `!wagid` (mengambil ID grup WhatsApp `@g.us` untuk broadcast panitia). |

---

### 4. 🎛️ `sangsakala-admin` (Master Panitia Dashboard)
- **Tech Stack**: Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide Icons, Socket.io Client, Sonner, XLSX.
- **Port Default**: `3005`
- **Routing Pages (`app/`)**:
  - `/` (`app/page.tsx`): Ringkasan status operasional turnamen, metrik kuota, total skor, & status koneksi WebSocket.
  - `/login`: Form autentikasi panitia pusat dengan JWT.
  - `/gbt`: Visualisasi dan konfigurasi plotting target lapangan (Gelombang - Bantalan - Target).
  - `/bracket`: Visual diagram eliminasi & bagan aduan head-to-head (1/16, QF, SF, Bronze, Gold).
  - `/participants`: Manajemen data peserta, import/export Excel, perubahan kategori.
  - `/queue`: Monitoring live antrean foto lembar skor yang sedang diproses.
  - `/recap`: Laporan rekapitulasi poin akhir dan penentuan juara 1, 2, 3.
  - `/print`: Cetak massal nomor dada (ID Card atlet), piagam/sertifikat resmi, serta scoring sheet FESPATI (Kualifikasi, Eliminasi, dan Aduan 1v1 dengan filter babak & format G-BT standar).
  - `/settings`: Pengaturan konfigurasi event, batas kuota, harga pendaftaran, dan nomor rekening.

---

### 5. 🎯 `score-viewer` (Scoreboard, Absen & Input Lapangan)
- **Tech Stack**: Next.js 16 (App Router), React 19, Framer Motion, HTML5 QR Code Scanner, React PDF Renderer, Socket.io Client.
- **Port Default**: `3000`
- **Routing Pages (`app/`)**:
  - `/` (`app/page.tsx`): **Live Scoreboard Proyektor**; tabel leaderboard otomatis berganti halaman/animasi, menampilkan peringkat kualifikasi dan bagan aduan secara real-time.
  - `/runner`: **Portal Kamera Runner Lapangan**; form foto lembar skor di bantalan dengan kompresi gambar sebelum diupload ke API.
  - `/data-entry`: **Portal Operator Transkripsi**; antrean split-screen dengan filter otomatis & deteksi tahapan dinamis (Kualifikasi, Eliminasi, Aduan 1v1) serta proteksi Socket lock.
  - `/absen`: **Portal Scanner QR Absensi**; menggunakan kamera perangkat/barcode scanner fisik untuk registrasi ulang peserta.
  - `/validasi-pembayaran`: Halaman verifikasi cepat pembayaran via nomor order/PIN.
  - `/controller`: Kontrol jarak jauh untuk Komandan Lapangan mengatur rambahan aktif.

---

### 6. 🌐 `sangsakala-web` (Portal Publik & Pendaftaran)
- **Tech Stack**: Next.js 16 (App Router), React 19, React Hook Form, Zod Validator, Shadcn UI / Base UI, Tailwind CSS v4, Lucide Icons, Sonner.
- **Port Default**: `3003`
- **Routing Pages (`src/app/`)**:
  - `/` (`src/app/page.tsx`): Beranda resmi kejuaraan panahan, countdown event, highlight sponsor, rundown acara, sambutan founder, dan showcase video.
  - `/events`: Katalog agenda turnamen, detail regulasi, panduan perlombaan, syarat usia per divisi, dan unduhan THB resmi.
  - `/events/[slug]`: Detail agenda turnamen individual dengan informasi kuota, kategori, dan tombol registrasi.
  - `/checkout/registration`: Formulir multi-step registrasi atlet (Individu & Kolektif/Klub) dengan engine validasi KTA FESPATI real-time.
  - `/checkout/review`: Ringkasan tagihan, verifikasi data pendaftar, dan badge status seleksi SELEKCAB.
  - `/checkout/success`: Konfirmasi pemesanan, invoice ID, petunjuk transfer/payment gateway DOKU, dan generator pesan konfirmasi WhatsApp admin.
  - `/donasi`: Form dukungan donatur/sponsor kegiatan untuk program Yayasan.
  - `/about`: Dossier profil platform Sangsakala.com dan profil badan hukum Yayasan Waluya Rahmat Insani Nusantara.
  - `/sambutan`: Dispatch dan keynote resmi dari Founder/Initiator Sangsakala.
  - `/terms-and-conditions`, `/privacy-policy`, `/refund-policy`: Dokumen legalitas resmi berdesain Tactical UI, mencakup kepatuhan DOKU Payment Gateway, standar UU PDP No. 27/2022, dan aturan non-refundable event panahan.

#### 🏹 Sistem Verifikasi KTA & Klasifikasi Jalur SELEKCAB vs Scoring Day:
Modul ini bertugas menyaring pendaftar event gabungan (seperti *Scoring Day dan SELEKCAB FESPATI Garut 2026*) agar hanya anggota resmi dan aktif yang dapat masuk ke penjaringan atlet daerah:
- **Sumber Data Anggota**: Diekstrak dari `docs/anggota fespati garut.xls` menjadi database lokal `src/lib/data/fespati-garut-members.json` (163 anggota: 32 Aktif s.d. 31/10/2026, 131 Berakhir s.d. 31/05/2023).
- **Engine Verifikasi (`src/lib/kta.ts`)**: Fungsi `checkKta(inputKta, inputName)` melakukan normalisasi karakter, validasi nomor 10 digit, dan pencocokan nama berbasis fuzzy/substring.
- **Klasifikasi Jalur Kepesertaan**:
  1. 🟢 **KTA Aktif & Nama Cocok**: Masuk jalur **`SELEKCAB & SCORING DAY`** (berhak mengikuti seleksi atlet kontingen Kab. Garut).
  2. 🟡 **KTA Terdaftar tetapi Status BERAKHIR**: Diakui sebagai anggota FESPATI Garut, namun dialihkan ke jalur **`SCORING DAY ONLY`** (tidak masuk evaluasi/penjaringan SELEKCAB kecuali memperpanjang KTA).
  3. 🔴 **KTA Tidak Terdaftar / Fiktif**: Ditampilkan peringatan penolakan merah, disertai tombol interaktif **`[ ✕ Hapus No. KTA & Lanjut sebagai Peserta Scoring Day ]`** yang otomatis mengganti input menjadi `-` agar pendaftar umum tidak terblokir namun dilarang mengisi KTA palsu.
  4. ⚠️ **Nama Tidak Sesuai KTA**: Ditampilkan peringatan mismatch oranye disertai tombol cepat **`[ ✏️ Samakan Nama Jadi "[Nama Resmi di KTA]" ]`** untuk memudahkan auto-koreksi nama atlet.
- **Proteksi MultiStepForm (`src/components/registration/MultiStepForm.tsx`)**:
  - Tombol **Lanjut** terkunci dan menampilkan error toast jika nomor KTA invalid atau nama tidak cocok (berlaku untuk pendaftaran Individu pada Step 2 dan Kolektif pada Step 3).
  - Data pesanan diperkaya dengan atribut `selekcabStatus: "SELEKCAB" | "SCORING_DAY"` dan `ktaStatus: "AKTIF" | "BERAKHIR" | "NON_KTA"`.
- **Checkout Review & WhatsApp Message**:
  - Halaman review menampilkan badge visual eligibilitas atlet.
  - Pesan konfirmasi WhatsApp ke admin menyertakan Nomor KTA dan status seleksi pendaftar secara transparan.

---

### 7. 💳 `sangsakala-finance` (Financial Management & Audit Dashboard)
- **Tech Stack**: Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide React, Sonner Toast.
- **Port Default**: `3006` (Internal) / Reverse Proxy Nginx: `https://keuangan.sangsakala.com`
- **Tujuan Utama**: Single Source of Truth (SSOT) tata kelola keuangan turnamen FESPATI, segregasi peran multi-tier (`org_admin`, `approver`, `treasurer`, `applicant`, `auditor`), real-time sync pembayaran tiket registrasi peserta, approval belanja panitia, antrean pencairan Siap Bayar (*Ready to Pay*), dan pembukuan jurnal double-entry otomatis.
- **Fitur Utama**:
  - `/` (Ringkasan): Saldo kas riil, arus kas net, burn rate pagu anggaran, notifikasi aksi pending approval ketua dan antrean siap bayar bendahara.
  - `/income`: Penerimaan kas terpadu (tiket peserta turnamen, sponsorship, donasi), tombol Sinkronisasi Pendaftaran atomik, 4 kartu ringkasan metrik, filter kategori, pencarian terpadu, dan pagination.
  - `/accounts`: Master rekening bank resmi & kas tunai, pantau saldo riil, tambah/edit rekening, dan linking event.
  - `/organizations`: Master pengelolaan multi-organisasi, assignment event aktif lintas lembaga, dan context switching Platform Super Admin.
  - `/expenses`: Formulir pengajuan belanja seksi acara/logistik/konsumsi, pagu validation, dan invoice upload.
  - `/approval`: Antrean otorisasi pengajuan dana oleh Ketua Pelaksana / Penanggung Jawab (*No Self-Approval*).
  - `/ready-to-pay`: Antrean pencairan dana oleh Bendahara hanya untuk pengajuan yang telah disetujui (*Nominal Guard: Paid <= Approved*).
  - `/journals`: Buku besar akuntansi double-entry (Debit/Kredit) dan audit trail transaksi.

---

## ⚡ Inter-Service Communication Cheat-Sheet

| Dari Service | Menuju Service | Protokol | Deskripsi Aksi / Event |
| :--- | :--- | :--- | :--- |
| `sangsakala-web` | `sangsakala-api` | HTTP REST | Submit form registrasi peserta & upload bukti bayar |
| `score-viewer` | `sangsakala-api` | HTTP REST | Validasi PIN operator, submit antrean foto, simpan nilai rambahan |
| `score-viewer` | `sangsakala-socket` | WebSocket | `lock_item`, `unlock_item`, dengarkan `livescore_updated` |
| `sangsakala-admin` | `sangsakala-socket` | WebSocket | Broadcast `set_global_state`, trigger `push_notification` |
| `sangsakala-api` | `sangsakala-socket` | HTTP POST | Memanggil `/clear-cache` untuk menembakkan event `livescore_updated` |
| `sangsakala-api` | `sangsakala-wabot` | HTTP POST | Memanggil `/webhook-kirim` dengan header `x-api-key` |
| `sangsakala-admin` | `sangsakala-api` | HTTP REST | Konfigurasi kategori, approval pembayaran, lock/publish bagan |

---

## 🚀 Perintah Operasional Lokal

Semua service sudah diatur dalam file batch di root untuk kemudahan eksekusi:

- **Menjalankan Seluruh Service**:
  ```powershell
  .\start-local.bat
  ```
  *(Menjalankan `sangsakala-api`, `sangsakala-socket`, `sangsakala-admin`, `score-viewer`, dan `sangsakala-web` melalui Bun/Next.js)*

- **Menghentikan Seluruh Service**:
  ```powershell
  .\stop-local.bat
  ```

- **Sinkronisasi Database VPS ke Lokal**:
  ```powershell
  .\scripts\db\sync_db_from_vps.ps1
  ```
