# 🏹 SANGSAKALA ECOSYSTEM — MASTER ARCHITECTURE BLUEPRINT

> **Status Dokumen**: Aktif (Living Master Architecture)  
> **Klasifikasi**: *Single Source of Truth* Arsitektur Sistem, Komunikasi Antar-Layanan, dan Panduan Multi-Project  
> **Terakhir Diperbarui**: Oktober 2026  
> **Target Audiens**: System Architect, Fullstack Engineers, DevOps/SRE, dan AI Coding Agents

---

## 📌 1. Ringkasan Eksekutif & Lanskap Sistem

**Sangsakala** adalah ekosistem manajemen turnamen panahan tradisional (*Horsebow* / Federasi Seni Panahan Tradisional Indonesia — FESPATI) terpadu berskala nasional dan multi-event. Sistem ini mencakup siklus operasional perlombaan secara *end-to-end*:

1. **Prapelaksanaan**: Pendaftaran publik, verifikasi nomor KTA resmi anggota FESPATI secara real-time, validasi pembayaran, alokasi bagan dan plotting Gelombang, Bantalan, Target (G-BT).
2. **Pelaksanaan Lapangan**: Perekaman kehadiran via QR-code venue, pengambilan foto lembar skor oleh runner lapangan, transkripsi data skor oleh wasit data-entry dengan sistem *distributed locking*, serta eliminasi/aduan head-to-head.
3. **Pascaperlombaan & Audiens**: Papan skor live (*Live Scoreboard*) dengan animasi otomatis pada layar proyektor venue dan gawai penonton, rekapitulasi penentuan medali, cetak sertifikat/ID card massal, serta broadcast notifikasi WhatsApp otomatis.

---

## 🏛️ 2. Konteks Evolusi: Dari Monolit Legacy Sheet ke Pure Server-Side

Berdasarkan audit dokumen referensi lama dan direktori [`/archive`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/archive):

### Fase 1: MVP Berbasis Google Sheets & Apps Script (Pensiun Total / Terarsip)
- **Arsip**: Berkas di [`archive/Appscript/`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/archive/Appscript) (`GenerateScoringSheet.js`, `ScoreViewerAPI.js`, `TemplateScoringSystem.js`, dsb.) dan [`docs/archive/`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/docs/archive).
- **Karakteristik**: Google Sheets diperlakukan sebagai basis data dan kalkulator skor, dengan Google Apps Script (GAS) sebagai webhook API.
- **Kelemahan Fatal**: Kuota Google Sheets API sering mengalami limitasi (HTTP 429), latensi pembacaan tinggi (1.500 ms – 3.000 ms), timeout antrean (DLQ), dan ketergantungan proxy yang rentan gagal di tengah perlombaan besar.

### Fase 2: Transisi & Migrasi Bertahap (Terarsip)
- **Arsip**: Berkas di [`archive/scripts/`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/archive/scripts), [`archive/patches/`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/archive/patches), dan [`archive/data-temp/`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/archive/data-temp).
- **Karakteristik**: 10 fase migrasi bertahap dari skrip penyinkron manual, SQL batch generator, hingga patch aduan.

### Fase 3: Modern Pure Server-Side Architecture (Status Aktif Saat Ini)
- Basis data relasional terpusat **PostgreSQL 16** dengan optimasi `shared_buffers = 1GB`.
- Runtime backend ultra-cepat **Bun 1.4.2** dengan framework **Hono.js** dan **Drizzle ORM**.
- Latensi query skor terpangkas menjadi **2–5 ms** dengan teknik *SingleFlight query deduplication*.
- **Target Arsitektur**: Sistem **berdiri sendiri 100% di atas PostgreSQL**, tanpa ketergantungan Google Sheets/Apps Script sebagai sumber kebenaran. Folder `/archive` murni berstatus arsip historis dan tidak lagi dipanggil oleh kode aktif.
- **Status migrasi real per audit terakhir**: Masih ada sisa kode yang **memanggil Google secara aktif** (bukan hanya warisan nama fungsi) di beberapa sub-project — ini adalah fallback/jalur sekunder, bukan sumber kebenaran utama (PostgreSQL tetap primer di seluruh jalur kritis). Rincian lengkap, status per titik, dan rencana pemusnahan bertahap ada di §6.F (Status Migrasi & Rencana Pemusnahan GAS) dan [`INTEGRATION_FLOW.md`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/INTEGRATION_FLOW.md) butir E.

---

## 🗺️ 3. Peta 7 Sub-Project Utama

Ekosistem Sangsakala terdiri dari **7 sub-project independen** yang terkoordinasi dalam pola microservice/multi-service:

```
Sangsakala/
├── sangsakala-api/      # [1] Core Backend API & Persistence Layer
├── sangsakala-socket/   # [2] Realtime WebSocket & Distributed Mutex Engine
├── sangsakala-admin/    # [3] Master Control & Administrative Dashboard
├── score-viewer/        # [4] Live Scoreboard, Runner Camera & Data-Entry Portal
├── sangsakala-web/      # [5] Public Portal, Event Calendar & Registration Gateway
├── sangsakala-wabot/    # [6] WhatsApp Headless Notification Daemon
└── sangsakala-finance/  # [7] Integrated Event Financial Management & Control Portal
```

### Tabel Rangkuman Spesifikasi Sub-Project

| No | Sub-Project | Versi SemVer | Peran & Tanggung Jawab Utama | Tech Stack | Port Internal | Path di VPS | Domain / Subdomain Resmi |
|:---|:---|:---:|:---|:---|:---:|:---|:---|
| **1** | **`sangsakala-api`** | `v2.95.2` | Backend Core & Business Logic: Auth (Role-Aware Compound PIN & Finance JWT), Universal Multi-Target Face Scoring Engine, Modul Keuangan Terpadu (Event Financial Management & Control System / `fin_*` 12 tabel), Database Bracket Auto-Advancement, validasi skor FESPATI/Tradisional, antrean OCR/foto scorecard, alokasi G-BT, early finalize match & podium locking, multi-event isolation, DOKU Checkout Payment Gateway & Webhook engine, Manajemen Database KTA FESPATI, dan koneksi PostgreSQL 16 SSOT. | Bun 1.4.2, Hono.js, Drizzle ORM, Postgres.js, Zod, JWT, Crypto HMAC-SHA256 | `4000` | `/home/sangsakala/sangsakala-api` | `https://api.sangsakala.com` |
| **2** | **`sangsakala-socket`** | `v2.11.7` | Realtime Engine & Concurrency Locker: Mengelola lock pengisian skor (`lock_item`/`unlock_item`) dengan **Redis Mutex**, memancarkan event `livescore_updated`, dan sinkronisasi state timeline tahapan (tanding, aduan, upp, sertifikat). Dilengkapi async 5-tier admin authorization guard. | Node.js, Express, Socket.io, Redis | `3002` | `/home/sangsakala/sangsakala-socket` | `https://socket.sangsakala.com` |
| **3** | **`sangsakala-admin`** | `v2.62.7` | Dashboard Panitia Master: Event Switcher multi-turnamen, manajemen peserta/kategori, bagan aduan & auto-advance, early match/final podium finalizer, re-seeding bagan dari eliminasi, adaptive multi-target validation keypads & physical keyboard filter, isolated scorecard verification di queue & category-sheet modal (terisolasi eventId & eventSlug), approval pembayaran tiket & KTA, cetak dokumen, dan audit log. | Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide | `4001` *(local: 3005)* | `/home/sangsakala/sangsakala-admin` | `https://admin.sangsakala.com` |
| **4** | **`score-viewer`** | `v2.53.9` | Display Audiens & Portal Lapangan: Papan skor proyektor live (animasi otomatis & host-sensing), portal upload foto runner bantalan (`/runner`) bebas rambahan, workstation transkripsi wasit (`/data-entry`) dengan Smart Auto-Focus & Batch Multi-Rambahan Simultaneous Input & anti-data-loss, scan kehadiran (`/absen`), portal controller tanpa toggle usang `allowRunnerManualRambahan`. | Next.js 16 (App Router), React 19, Framer Motion, HTML5 QR, BFF API | `3005` *(local: 3000)* | `/home/sangsakala/score-viewer-ihc` | `https://indonesia-horsebow-competition-2026.sangsakala.com`<br>`https://scoring-day-selekcab-garut-2026.sangsakala.com` |
| **5** | **`sangsakala-web`** | `v2.33.4` | Portal Publik, Gateway Registrasi & Kalkulator Turnamen: Landing page turnamen resmi, kalender kejuaraan, multi-step checkout pendaftaran atlet (Individu & Klub) dengan DOKU Checkout POPUP modal, Portal KTA FESPATI mandiri (registrasi baru, perpanjangan, bundling checkout), kepatuhan hukum DOKU/UU PDP, serta Kalkulator Waktu & Logistik Turnamen FESPATI (`/kalkulator` - Status Alpha / Purwarupa Pra-Turnamen) berbasis THB 2026 7 kategori resmi lengkap dengan visualisasi Gantt timeline, jadwal kronologis, estimasi kebutuhan target face, dan honor wasit. | Next.js 16 (App Router), React 19, React Hook Form, Zod, Base UI, DOKU Jokul Checkout JS | `3003` | `/home/sangsakala/sangsakala-web` | `https://sangsakala.com`<br>`https://www.sangsakala.com` |
| **6** | **`sangsakala-wabot`** | `v2.9.21` | Automasi WhatsApp: Daemon pengirim tiket QR otomatis, verifikasi pembayaran, panggilan giliran bertanding, dan broadcast pengumuman darurat via WhatsApp Web headless. | Node.js, Express, `whatsapp-web.js` (Puppeteer Chrome) | Headless / Webhook | `/home/sangsakala/sangsakala-wabot` | `https://wabot.sangsakala.com` |
| **7** | **`sangsakala-finance`** | `v2.1.0` | Portal Keuangan & Kontrol Anggaran Terpadu: Otorisasi berjenjang (Approver, Treasurer, Applicant, Auditor), antrean Ready-to-Pay Bendahara, pengajuan pengadaan & fee wasit/panitia, monitor pagu budget vs aktual, jurnal akuntansi double-entry, rekonsiliasi bank, dan audit trail immutable. | Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide | `4002` *(local: 3006)* | `/home/sangsakala/sangsakala-finance` | `https://keuangan.sangsakala.com` |

---

## ⚡ 4. Metode Komunikasi Antar-Project (Inter-Service Communication)

Sistem menerapkan komunikasi hibrida yang terbagi menjadi beberapa saluran protokol:

```mermaid
flowchart TD
    subgraph Clients["🌐 User & Operator Interfaces"]
        WEB["sangsakala-web<br/>(Port 3003)"]
        VIEWER["score-viewer<br/>(Port 3005)"]
        ADMIN["sangsakala-admin<br/>(Port 4001)"]
        FINANCE["sangsakala-finance<br/>(Port 4002)"]
    end

    subgraph ReverseProxy["🛡️ Nginx 1.24 Reverse Proxy & Static Engine"]
        NGINX["Nginx Gateway (Port 443 / SSL)"]
        STATIC["/uploads/* (Zero-Copy Disk Serving)"]
    end

    subgraph CoreBackend["⚙️ Core Application Tier"]
        API["sangsakala-api<br/>(Port 4000 - Bun/Hono)"]
        SOCKET["sangsakala-socket<br/>(Port 3002 - Socket.io)"]
        WABOT["sangsakala-wabot<br/>(Puppeteer WhatsApp)"]
    end

    subgraph DataTier["💾 Persistence Tier"]
        DB[("PostgreSQL 16<br/>Database 'sangsakala'")]
    end

    %% Client Ingress via Nginx
    WEB & VIEWER & ADMIN -->|"HTTPS (Port 443)"| NGINX
    NGINX -->|"Proxy Pass :3003"| WEB
    NGINX -->|"Proxy Pass :3005"| VIEWER
    NGINX -->|"Proxy Pass :4001"| ADMIN
    NGINX -->|"Proxy Pass :4000"| API
    NGINX -->|"WebSocket Upgrade :3002"| SOCKET
    NGINX -->|"Direct Static Bypass"| STATIC

    %% Inter-service HTTP REST
    WEB -->|"REST (Kategori, Register, Bukti Bayar)"| API
    ADMIN -->|"REST (CRUD Event, Stage, G-BT, Approval)"| API
    VIEWER -->|"REST (Upload Foto, Submit Nilai, Absen)"| API
    VIEWER -->|"GET /uploads/scorecards/* (Foto)"| STATIC

    %% Realtime WebSocket
    VIEWER <-->|"WebSocket (lock_item, unlock_item, livescore_updated)"| SOCKET
    ADMIN <-->|"WebSocket (set_global_state, push_notification)"| SOCKET

    %% Server-to-Server Internal Triggers
    API -->|"HTTP POST /clear-cache (Header: x-socket-secret)"| SOCKET
    VIEWER -.->|"Next.js Internal BFF POST /api/clear-cache"| SOCKET
    API -->|"HTTP POST /webhook-kirim (Header: x-api-key)"| WABOT

    %% Database Connection
    API <-->|"Drizzle ORM Pool (max: 25, idle_timeout: 15s, port 5432)"| DB
```

### Rincian Protokol Komunikasi:

### A. Komunikasi Sinkron: HTTP REST (JSON & Multipart)
1. **Frontend ke API**:
   - `sangsakala-web` ➡️ `sangsakala-api`:
     - Registrasi Event & Kategori: `GET /register/categories`, `POST /register`, `POST /register/dashboard-data`.
     - DOKU Checkout Gateway: `POST /payments/checkout` (event only), `POST /payments/kta-checkout` (KTA registration/renewal only), `POST /payments/bundle-checkout` (event + KTA bundling), `GET /payments/check-doku/:invoiceNumber`.
     - Portal KTA Anggota: `GET /kta/verify/:ktaNumber`, `GET /kta/search`, `POST /kta/register`, `POST /kta/renew`, `POST /kta/my-status`.
   - `sangsakala-admin` ➡️ `sangsakala-api`:
     - Autentikasi & Pengaturan: `POST /auth/login`, `PATCH /admin/active-event`, `GET /admin/events`, `PATCH /admin/events/:id` (konfigurasi KTA & payment gateway event).
     - Alur Babak & G-BT: `PATCH /admin/stages/:id`, `POST /admin/stages/batch` (toggle visibilitas babak), `POST /admin/gbt/autopack/:categoryId` (auto-pack kualifikasi), `POST /admin/gbt/{eliminasi,aduan}/draft` + `.../publish` (penerbitan bagan eliminasi/aduan).
     - Manajemen KTA Panitia: `GET /kta/admin/list`, `GET /kta/admin/:id`, `POST /kta/admin/:id/activate` (approval resmi + role + custom masa aktif), `POST /kta/admin/:id/reject`, `POST /kta/admin/:id/suspend`, `POST /kta/admin/create` (input data anggota historis).
   - `score-viewer` ➡️ `sangsakala-api`: Verifikasi Master/Field PIN via `POST /auth/verify-pin`, unggah foto lembar skor bantalan biner via `POST /queue/upload` (dengan logika **Queue Supersede Opsi A** untuk memperbarui foto pada antrean pending tanpa duplikasi), input transkripsi matriks skor via `POST /scores/input`, dan pelepasan antrean foto tidak jelas via `POST /queue/:id/skip`.
2. **Gateway Webhook Eksternal (DOKU ke API)**:
   - DOKU Payment Engine ➡️ `sangsakala-api`: `POST /payments/doku-notify`.
   - Signature dihitung menggunakan HMAC-SHA256 (`Client-Id`, `Request-Id`, `Request-Timestamp`, `Request-Target`, Digest SHA256 dari raw body string) dan diverifikasi menggunakan `crypto.timingSafeEqual`.
   - Mengubah status transaksi, mengaktifkan pendaftaran/KTA, dan memicu notifikasi WhatsApp fire-and-forget.
3. **Direct Static Zero-Copy Bypass**:
   - Operator data-entry pada `score-viewer` memuat foto scorecard beresolusi tinggi langsung dari Nginx via path `/uploads/scorecards/{file}`. Request ini **tidak membebani runtime Bun atau API**, menghasilkan penghematan CPU/RAM drastis.
4. **Zero-Downtime Maintenance Fallback & Chunk Resilience**:
   - Nginx dilengkapi direct error fallback (`error_page 502 503 504 /maintenance.html;`) yang menyajikan halaman mandiri futuristik bertema Sangsakala dengan animasi radar SVG dan auto-reconnect engine. Saat proses PM2 melakukan reload atau cold start, pengunjung baru tidak akan melihat layar default 502 Nginx.
   - Pipeline deploy (`deploy.ps1`) menggunakan *graceful rolling reload* (`pm2 reload`) dan mempertahankan aset statis `.next` selama proses build berlangsung, mengeliminasi fenomena *Flash of Unstyled Content (FOUC)* / "HTML pure".
   - Frontend Next.js dilengkapi `ChunkErrorListener` untuk menangkap `ChunkLoadError` saat hash rilis berganti di tengah navigasi aktif pengguna, menampilkan toast pembaruan dan melakukan soft-reload otomatis.

### B. Komunikasi Asinkron & Realtime: WebSocket (Socket.io)
1. **Distributed Mutex / Item Locking (via Redis)**:
   - Operator data-entry membuka antrean foto: Client mengirim event `lock_item` membawa `queueId` dan identitas operator.
   - Server `sangsakala-socket` melakukan registrasi penguncian mutlak menggunakan perintah atomik **Redis `SETNX`**. 
   - Jika berhasil, server membroadcast `item_locked` ke seluruh browser operator lain agar antrean tidak tertabrak. Jika gagal, mengirim sinyal bounce-back `lock_denied`.
   - Saat submit/selesai atau koneksi terputus: Socket server melepas status lock di Redis dan membroadcast event `unlock_item`. Kunci juga dijamin anti-nyangkut menggunakan Redis Auto-Expire (TTL).
2. **Push Sinyal Refresh Skor**:
   - Ketika skor baru tersimpan di database, `sangsakala-api` memicu socket server. Socket membroadcast event `livescore_updated` ke seluruh display `score-viewer`.
   - Papan skor live dilengkapi *300ms debounce* untuk mencegah flickering jika banyak wasit menginput skor secara bersamaan.
3. **Sinkronisasi Babak & Alur Progressive Scorecard**:
   - Komandan lapangan mengendalikan status tahapan acara (Tanding, Aduan, UPP, Sertifikat) via event `set_global_state`.
   - **Runner Bebas Rambahan (No Rambahan Lock)**: Runner di lapangan tidak lagi diatur atau dikunci oleh rambahan global socket (`allowRunnerManualRambahan` telah resmi dipensiunkan dan dihapus dari antarmuka Controller). Runner bebas memindai QR atlet dan memotret lembar skor fisik (baik 1 rambahan maupun beberapa rambahan sekaligus) kapan saja.
   - **Smart Auto-Focus & Pre-fill di Meja Data-Entry**: Saat antrean foto dibuka, workstation data-entry otomatis memuat skor yang sudah ada (*pre-filled* dari backend), mendeteksi rambahan kosong pertama (`firstUnfilledRambahan`), dan langsung mengarahkan fokus aktif ke kotak panah rambahan tersebut.
   - **Batch Multi-Rambahan Simultaneous Input**: Wasit meja data-entry tidak dibatasi hanya mengisi satu rambahan per submit. Wasit dapat mengisi dan memodifikasi beberapa rambahan sekaligus dalam satu tampilan antarmuka (`rambahansPayload: { rambahan: number; scores: string[] }[]`), lalu mengirimkannya dalam satu kali submit atomik ke API.
   - **Pelepasan Antrean Foto Buram (Skip Queue)**: Jika foto lembar skor buram, terpotong, atau tidak terbaca, operator dapat menekan tombol `[📷 Foto Buram / Lewati]` (`POST /api/skip-queue`) untuk melepaskan antrean tanpa risiko menyimpan angka keliru atau merusak data yang telah tersimpan.

### C. Server-to-Server Internal Triggers (Webhook / Micro-Call)
1. **API ke Socket (`POST /clear-cache`)**:
   - Dilindungi header `x-socket-secret`. API memberi instruksi ke socket server untuk memancarkan sinyal invalidasi cache ke seluruh audiens dan display proyektor.
2. **Next.js Server / API ke WhatsApp Bot (`POST /webhook-kirim`)**:
   - Dilindungi header `x-api-key`. Server Action (`sangsakala-web`) maupun `sangsakala-api` mengirimkan payload pesan secara *asynchronous* (fire-and-forget) untuk menerbitkan e-tiket QR pendaftar, tagihan pembayaran, atau notifikasi darurat. Hal ini mencegah *blocking* atau kegagalan sistem jika layanan WA sedang offline.
3. **BFF Internal Route (`score-viewer/app/api/clear-cache`)**:
   - Komponen internal panitia memanggil route Next.js server-side, yang kemudian meneruskan request ke `sangsakala-socket` dengan secret environment yang aman tanpa terekspos ke browser client.

### D. Basis Data Persistensi (PostgreSQL 16)
- Seluruh persistensi data dipusatkan di database `sangsakala` (PostgreSQL 16).
- **Registry DDL Resmi**: Seluruh riwayat perintah migrasi DDL (`ALTER TABLE`, `ADD COLUMN`, `SET DEFAULT`) dicatat secara kronologis di [`docs/DATABASE_SCHEMA_MIGRATIONS.md`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/docs/DATABASE_SCHEMA_MIGRATIONS.md).
- **16 tabel** terdefinisi di [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts) (Drizzle ORM, driver `postgres.js`). Seluruh kolom status/tipe berupa `text()` biasa dengan daftar nilai didokumentasikan sebagai komentar inline — **bukan** `pgEnum` native, sehingga tidak ada constraint tingkat database yang menegakkan nilai; validasi murni di layer aplikasi (Zod/TypeScript).
  - `events`: Multi-tenant turnamen dengan kolom `ktaRequirement` (`NOT_REQUIRED` | `REQUIRED` | `HYBRID`), `paymentMethod` (`MANUAL` | `PAYMENT_GATEWAY` | `HYBRID`), dan `evaluationTagLabel`. Penegakan UI pendaftaran otomatis membatasi opsi (PAYMENT_GATEWAY hanya menampilkan DOKU, MANUAL hanya transfer manual, HYBRID menyediakan kedua opsi).
  - `event_categories`: Kategori lomba FESPATI per event, menyimpan konfigurasi G-BT (gelombang/bantalan/target), format pertandingan (jumlah anak panah & rambahan per babak), kuota kelolosan, visibilitas tab live viewer, serta `price` per kategori (`default 185000`).
  - `participants`: Data atlet, klub, koordinator, `orderId`, dan `evaluationTag`. **Tidak** menyimpan status pembayaran — status pembayaran per kategori ada di `participant_categories`.
  - `participant_categories`: Tabel pivot peserta↔kategori. Menampung `paymentStatus` (`PENDING` | `MENUNGGU_VALIDASI` | `LUNAS` | `DITOLAK` | `REVISI_BUKTI`), `isFreePass`, kehadiran (`hadir`, `fotoAbsenUrl`), serta seluruh posisi lapangan G-BT untuk tiga babak (Kualifikasi, Eliminasi, Aduan) termasuk `juaraLabel`.

    > **Catatan status dua lapis**: `SEBAGIAN_LUNAS` **bukan** nilai kolom `payment_status` di database. Status ini dihitung on-the-fly di level respons order (`sangsakala-api/src/routes/register.ts`, fungsi evaluasi order) dari kondisi `totalLunas > 0 && totalBelumBayar > 0`, lalu dirender di dashboard (`score-viewer/app/dashboard/_components/ParticipantDashboard.tsx`, `CollectiveDashboard.tsx`). Query langsung ke `participant_categories.payment_status` tidak akan pernah menghasilkan baris `SEBAGIAN_LUNAS` — hanya lima nilai persisted di atas.
  - `panitia_users`: Akun & PIN (bcrypt) panitia lapangan dengan `role` (`master` | `runner` | `data-entry` | `absen` | `validasi`).
  - `rankings`: Klasemen hasil kalkulasi tie-breaker FESPATI per kategori, termasuk state shootoff.
  - `aduan_matches`: Bracket eliminasi/aduan head-to-head.
  - `kta_members`: Manajemen KTA resmi FESPATI dengan status lifecycle (`PENDING_PAYMENT` → `DALAM_PENGAJUAN` → `ACTIVE` / `EXPIRED` / `SUSPENDED` / `REJECTED`), jenis keanggotaan `memberRole` (`ANGGOTA` | `KETUA` | `SEKRETARIS_UMUM` | `PENGURUS`), dan tanggal berlaku.
  - `payment_transactions`: Audit log seluruh transaksi DOKU dan manual. `transactionType` bernilai `EVENT_REGISTRATION` | `KTA_ACTIVATION` | `KTA_RENEWAL` | `BUNDLE` | `BUNDLE_NEW` | `BUNDLE_RENEWAL` (ditentukan otomatis di `payments.ts`: `BUNDLE` jika order berisi campuran pendaftaran baru + perpanjangan, `BUNDLE_NEW`/`BUNDLE_RENEWAL` jika homogen). Bundling KTA otomatis mendeteksi peserta baru (+Rp 125.000) vs perpanjangan KTA kadaluwarsa (+Rp 80.000), serta mengirim notifikasi tembusan langsung ke WAG Pengurus KTA (`120363428855563202@g.us`).
  - `score_records` & `score_queue`: Matriks nilai panah per rambahan dan antrean transkripsi lembar skor fisik.
  - `generated_documents`: Riwayat penerbitan dokumen cetak (sertifikat/ID card) massal.
  - `activity_logs`: Audit trail perubahan data oleh panitia.
  - `app_settings`: Konfigurasi aplikasi global (maintenance mode, dsb).
  - `gas_sync_log`: Log sisa integrasi Google Apps Script era legacy. Lihat §6.F (Status Migrasi & Rencana Pemusnahan GAS) — tabel ini tetap ada selama proses migrasi bertahap berjalan.
- **Connection Pool**: `src/db/index.ts` menyetel `postgres(connectionString, { max: 25, idle_timeout: 15 })` — **sudah diterapkan** (sebelumnya default driver `postgres.js` tanpa tuning, max 10 koneksi).
- Query caching via modul `SingleFlight` (`src/lib/singleFlight.ts`) untuk mencegah fenomena *dogpiling / thundering herd* — diterapkan pada `GET /scores/viewer/:categorySlug` (`src/routes/scores/viewer.ts`), `GET /scores/rankings/:categoryId` dan `GET /scores/stages` (`src/routes/scores/stages.ts`). Endpoint `viewer` dilengkapi in-memory cache TTL 3 detik; endpoint `rankings` dan `stages` murni SingleFlight dedup tanpa TTL cache.

---

## 🔄 5. Alur Data Utama: Pipeline Live Scoring & Validasi Wasit (Zero-Delay)

Sistem menerapkan arsitektur *high-concurrency live scoring* dengan dua jalur pemasukan data: jalur operasional lapangan (Runner & Data-Entry) dan jalur verifikasi admin/juri (`sangsakala-admin`).

### A. Pipeline Operasional Lapangan: Runner ➔ Data-Entry ➔ Proyektor

```mermaid
sequenceDiagram
    autonumber
    actor Runner as 🏃 Runner Lapangan
    participant Nginx as 🛡️ Nginx Gateway
    participant API as ⚙️ sangsakala-api
    participant Socket as ⚡ sangsakala-socket
    actor Operator as 💻 Operator Data-Entry
    participant DB as 💾 PostgreSQL 16
    participant Board as 📺 Live Scoreboard (Proyektor)

    %% Langkah 1: Runner Bebas Rambahan
    Runner->>API: POST /queue/upload (Foto Scorecard Fisik, bebas rambahan)
    API->>API: Queue Supersede (Update pending jika re-upload)
    API->>API: Simpan file fisik ke /uploads/scorecards/
    API->>DB: INSERT / UPDATE score_queue (status: 'PENDING')
    API->>Socket: Emit event 'new_queue_item'
    Socket-->>Operator: Push antrean baru ke workstation transkripsi

    %% Langkah 2: Mutex Lock & Smart Auto-Focus
    Operator->>Socket: Emit 'lock_item' (Redis Mutex Lock dengan TTL)
    Socket-->>Operator: Broadcast 'item_locked' (Cegah operator lain buka item sama)
    Operator->>Nginx: GET /uploads/scorecards/{filename} (Direct Static Zero-Copy)
    Nginx-->>Operator: File gambar beresolusi tinggi dimuat instan
    Operator->>API: GET /participant-scores (Tarik riwayat skor atlet)
    API-->>Operator: Pre-fill skor lama & firstUnfilledRambahan
    Note over Operator: Smart Auto-Focus langsung aktif ke rambahan kosong pertama

    %% Langkah 3: Batch Multi-Rambahan Submission
    Note over Operator: Operator dapat mengisi beberapa rambahan sekaligus (Batch Multi-Rambahan)
    Operator->>API: POST /scores/input (rambahansPayload: 1 s.d N rambahan)
    API->>DB: BEGIN Transaction (Pessimistic Lock / UPSERT score_records)
    API->>DB: Recalculate rankings (Hierarki 5 Target Face FESPATI)
    API->>DB: Evaluasi Aduan Bracket (Cumulative SUM & Auto-Advance jika aduan)
    API->>DB: UPDATE score_queue (status: 'COMPLETED')
    API->>DB: COMMIT Transaction
    API->>API: Invalidate in-memory viewerCache
    API->>Socket: POST /clear-cache (Header: x-socket-secret, eventSlug)
    Socket-->>Operator: Emit 'item_unlocked'

    %% Langkah 4: Real-time Live Scoreboard
    Socket-->>Board: Broadcast event 'livescore_updated' (dengan eventSlug filter)
    Note over Board: Debounce 300ms aktif mencegah flicker
    Board->>API: GET /scores/viewer (Tarik ranking terbaru)
    API->>API: SingleFlight Deduplication (Hanya 1 query ke DB)
    API->>DB: Query ranking kalkulasi
    DB-->>API: Data ranking terkini
    API-->>Board: JSON live score
    Board-->>Board: Render klasemen teranyar di proyektor venue & HP penonton
```

### B. Pipeline Verifikasi & Koreksi Wasit Admin (`sangsakala-admin`)
Jika terdapat sanggahan wasit, koreksi panah fisik, atau audit lembar skor:
1. **Akses Verifikasi Terpadu**: Wasit/Admin membuka antrean scorecard (`/queue`) atau lembar kategori (`/category-sheet`).
2. **Isolasi Event & Babak**: Modal validasi (`ScoreValidationModal` untuk Kualifikasi/Eliminasi, `AduanValidationModal` untuk Aduan) menyertakan `eventId` dan `eventSlug` secara eksplisit, mencegah kontaminasi lintas event.
3. **Penyimpanan Terpadu**: Form validasi mengirimkan nilai koreksi ke `POST /scores/input` pada backend yang sama. Backend mengeksekusi *pessimistic locking* dan langsung mengkalkulasi ulang klasemen secara instan serta memicu socket invalidasi cache.

---

## 🎯 6. Regulasi Bisnis FESPATI & Multi-Event Isolation

### A. Regulasi Skoring Kanonikal FESPATI & Multi-Target Face Scoring Engine
Sistem menerapkan kalkulasi nilai panahan secara baku dan adaptif terhadap 5 jenis sasaran (`event_categories.target_face_type`):

1. **`RING_6` (FESPATI Standard Target Face)**:
   - Nilai: `+` (Inner Bullseye = 6 poin), `6`, `5`, `4`, `3`, `2`, `1`, `M` (0).
   - Hierarki Tie-Breaker:
     $$\text{Total Poin} \;\longrightarrow\; \text{Jumlah } + \;\longrightarrow\; \text{Jumlah } 6 \;\longrightarrow\; \text{Jumlah } 5 \;\longrightarrow\; \text{Shootoff}$$
2. **`RING_5` (Tradisional Standard Target Face)**:
   - Nilai: `+` (Inner Bullseye = 5 poin), `5`, `4`, `3`, `2`, `1`, `M` (0).
   - Hierarki Tie-Breaker:
     $$\text{Total Poin} \;\longrightarrow\; \text{Jumlah } + \;\longrightarrow\; \text{Jumlah } 5 \;\longrightarrow\; \text{Jumlah } 4 \;\longrightarrow\; \text{Shootoff}$$
3. **`MEGA_MENDUNG` (10 Poin Jemparingan)**:
   - Nilai: `10`, `9`, `8`, `7`, `6`, `5`, `4`, `3`, `2`, `1`, `M` (0) tanpa inner `+`.
   - Hierarki Tie-Breaker:
     $$\text{Total Poin} \;\longrightarrow\; \text{Jumlah } 10 \;\longrightarrow\; \text{Jumlah } 9 \;\longrightarrow\; \dots \;\longrightarrow\; \text{Shootoff}$$
4. **`RING_PUTA` (2 Poin)**:
   - Nilai: `2`, `1`, `M` (0).
   - Hierarki Tie-Breaker:
     $$\text{Total Poin} \;\longrightarrow\; \text{Jumlah } 2 \;\longrightarrow\; \text{Jumlah } 1 \;\longrightarrow\; \text{Shootoff}$$
5. **`PUTA` (Binary Hit/Miss 1 Poin)**:
   - Nilai: `1` (Hit), `M` (Miss).
   - Hierarki Tie-Breaker:
     $$\text{Total Poin} \;\longrightarrow\; \text{Shootoff}$$

#### Siklus Evaluasi Babak Aduan Dinamis (Reactive Winner Switching & Auto-Advance)
- **Kumulatif `SUM` SQL Transaksional**: Nilai kedua atlet diakumulasikan secara real-time dari seluruh rambahan aktif dalam database transaction.
- **Proteksi Input Parsial**: Jika baru satu atlet yang memasukkan skor, pertandingan berstatus `ONGOING` dan sistem **tidak memutus sepihak** kemenangan.
- **Dynamic Winner Switching**: Saat skor rambahan berikutnya atau koreksi masuk dan membalikkan keadaan total, `winnerId` otomatis berpindah dan bracket lanjutan dimutakhirkan.
- **Bracket Auto-Advancement**: Pemenang babak perempatfinal/semifinal otomatis memajukan atlet ke babak selanjutnya (`aduan_matches.participantAId` / `participantBId`). Di babak Semifinal, pemenang maju ke Final Emas dan atlet yang kalah otomatis di-route ke match Perebutan Juara 3.
- **Early Finalize & Podium Lock**:
  - `POST /admin/gbt/aduan/matches/:matchId/finalize-early`: Mengesahkan match yang selesai lebih awal (misal hanya 1 rambahan) dan menolak status pending.
  - `POST /admin/gbt/aduan/categories/:catId/finalize-final`: Mengesahkan kedua match final sekaligus dan mengunci ranking podium (Juara 1, 2, 3, 4) ke tabel `rankings`.
- **Aduan Re-Seeding dari Eliminasi**:
  - `POST /admin/gbt/aduan/categories/:catId/reseed`: Menyusun ulang bagan aduan babak pertama berdasarkan peringkat terkini Eliminasi jika kategori memiliki babak eliminasi.
- **Cross-Stage Scorecard Isolation**:
  - Antrean scorecard (`app/queue/page.tsx`) mengisolasi ketat modal aduan dari foto kualifikasi saat rambahan diklik (`switchModalRambahan`), serta menyediakan validasi scorecard langsung dari Tab Aduan (Bagan).

### B. Urutan Kategori Kanonikal (Age & Gender Hierarchy)
Seluruh komponen UI wajib mengurutkan kategori berdasarkan tingkatan usia resmi FESPATI:
1. `u9-pa` (Pelajar U-9 Putra) & `u9-pi` (Putri)
2. `u12-pa` (Pelajar U-12 Putra) & `u12-pi` (Putri)
3. `u15-pa` (Pelajar U-15 Putra) & `u15-pi` (Putri)
4. `u18-pa` (Pelajar U-18 Putra) & `u18-pi` (Putri)
5. `dewasa-pa` (Dewasa Putra) & `dewasa-pi` (Putri)
6. `jemparing-pa` (Dewasa Jemparing Putra) & `jemparing-pi` (Putri)

### C. Multi-Event Strict Isolation
- Basis data mendukung multi-tenant turnamen (`events` table).
- `sangsakala-admin` menyediakan switcher turnamen via `PATCH /admin/active-event`.
- `score-viewer` menggunakan *Subdomain Host Sensing* (`*.sangsakala.com`) dan query `?event=slug` agar data skor turnamen satu tidak pernah bocor ke layar turnamen lain.

### D. Event-Specific Participant Tagging (Evaluasi & Penjaringan)
- Untuk mengakomodasi event dengan format khusus (contoh: `scoring-day-selekcab-garut-2026`), sistem mendukung sistem *Tag Evaluasi*.
- Peserta dapat bertanding dalam kategori yang sama secara bersama-sama, namun dibedakan statusnya melalui kolom `evaluationTag` (misal: "SELEKCAB"). 
- Tag ini mempermudah panitia dan pelatih untuk menyortir atau memantau atlet mana saja yang masuk dalam daftar evaluasi/penjaringan kontingen, terpisah dari peserta reguler.

### E. Manajemen KTA FESPATI & Gateway Pembayaran DOKU (Checkout Popup)
1. **Kebijakan KTA Per Turnamen (`ktaRequirement`)**:
   - `NOT_REQUIRED`: Pendaftaran terbuka bebas untuk umum tanpa validasi nomor KTA.
   - `REQUIRED`: Hanya anggota dengan nomor KTA valid & berstatus aktif (`ACTIVE`) yang dapat menyelesaikan pendaftaran.
   - `HYBRID`: Pendaftaran terbuka untuk umum. Peserta yang memasukkan nomor KTA aktif secara otomatis disematkan `evaluationTag` sesuai label turnamen (contoh: `"SELEKCAB"`).
2. **Struktur Biaya & Aturan Validitas KTA**:
   - **Pembuatan KTA Baru**: **Rp 125.000**.
   - **Perpanjangan KTA**: **Rp 80.000**.
   - **Limitasi Masa Perpanjangan**:
     - Anggota Biasa: Maksimal perpanjangan **1 tahun (12 bulan)**.
     - Pimpinan Cabang/Pengurus (Ketua Umum & Sekretaris Umum): Bebas disesuaikan oleh administrator sesuai SK kepengurusan.
   - **Peran Keanggotaan (`memberRole`)**: `ANGGOTA` | `KETUA` | `SEKRETARIS_UMUM` | `PENGURUS` (`sangsakala-api/src/db/schema.ts`).
   - **Siklus Status KTA**: `PENDING_PAYMENT` ➔ `DALAM_PENGAJUAN` (setelah lunas bayar) ➔ `ACTIVE` (diapprove oleh Panitia/Pengcab FESPATI setelah verifikasi pusat) / `REJECTED` / `SUSPENDED` / `EXPIRED`.
3. **Mekanisme DOKU Checkout Popup**:
   - Menggunakan modal in-page Jokul Checkout (`loadJokulCheckout(url)`).
   - Pengguna tetap berada pada antarmuka Sangsakala tanpa dialihkan paksa (no redirect lock).
   - URL pembayaran tersimpan pada tabel `participants` (`dokuPaymentUrl`) dan `payment_transactions`, sehingga peserta dapat membuka kembali popup dari dashboard peserta / halaman invoice.
   - Notifikasi WhatsApp instan dikirim via `sangsakala-wabot` membawa tautan pembayaran saat invoice terbit.
   - **Guard anti-invoice-usang**: `POST /payments/checkout` dan `POST /payments/bundle-checkout` memvalidasi `existingTx.amount === payableAmount` sebelum menyajikan ulang sesi invoice `WAITING_PAYMENT` yang masih ada, mencegah penerbitan ulang tautan pembayaran dengan nominal yang sudah usang.
   - **Guard anti-kurang-bayar/kelebihan-bayar** (`fulfillEventRegistrationPayment` di `sangsakala-api/src/routes/payments/fulfillment.ts` — dipecah dari monolith `payments.ts` sejak v2.85.0): jika nominal yang benar-benar dibayar (dari webhook DOKU atau auto-reconciliation) lebih kecil dari sisa tagihan aktual saat itu, pelunasan otomatis dibatalkan dan WAG panitia menerima notifikasi "PEMBAYARAN KURANG — PERLU TINDAKAN PANITIA". Jika nominal lebih besar, pelunasan tetap dijalankan (peserta tidak dirugikan) namun WAG panitia menerima notifikasi "KELEBIHAN BAYAR TERDETEKSI" untuk rekonsiliasi manual. Guard ini menutup risiko invoice DOKU lama (`WAITING_PAYMENT`, berlaku 2 jam) yang tetap bisa dibayar meski sisa tagihan order sudah berubah karena pelunasan parsial manual oleh panitia.
4. **Bundling Registrasi Event + Perpanjangan KTA**:
   - Peserta event yang masa aktif KTA-nya hampir habis atau sudah kedaluwarsa dapat memilih opsi perpanjangan langsung pada formulir checkout registrasi (+Rp 80.000).
   - Sistem menerbitkan invoice gabungan dengan `transactionType` bernilai `BUNDLE` (campuran baru + perpanjangan dalam satu order), `BUNDLE_NEW` (seluruhnya pendaftaran baru), atau `BUNDLE_RENEWAL` (seluruhnya perpanjangan) — ditentukan otomatis di `sangsakala-api/src/routes/payments/checkout.ts`. Invoice ini secara otomatis melunasi pendaftaran event sekaligus memperpanjang/mengaktifkan KTA saat pembayaran berhasil.
5. **Tembusan Laporan Otomatis ke WAG Pengurus**:
   - Setiap pembayaran KTA berhasil terverifikasi, backend `sangsakala-api` (`fulfillKtaPayment`) memicu pengiriman pesan tembusan secara *fire-and-forget* ke WhatsApp Group Pengurus FESPATI Garut (`120363428855563202@g.us`).
   - Laporan menyertakan rincian lengkap pendaftar (Nama, No KTA/Status Pengajuan, Asal Klub, WhatsApp, Nominal, Channel DOKU, dan Waktu Pembayaran) beserta tautan langsung ke dashboard panitia `https://admin.sangsakala.com/kta` untuk proses approval.

### F. Status Migrasi & Pemusnahan Total GAS (Google Apps Script / Sheets)

> **Keputusan arsitektur**: Sangsakala **100% murni menggunakan PostgreSQL 16 + Bun Hono sebagai satu-satunya Single Source of Truth (SSOT)**. Seluruh ketergantungan, dual-write, fallback CSV/Google API, dan proxy Google Apps Script telah dimusnahkan secara tuntas dari seluruh sub-project.

**Status per sub-project (Pasca Pemusnahan Total 2026):**

| Sub-Project | Status | Catatan Implementasi |
|:---|:---:|:---|
| `sangsakala-admin` | ✅ Bersih | Tombol & handler UI sinkronisasi spreadsheet di settings, participants, dan sync-log telah dicabut permanen. |
| `sangsakala-wabot` | ✅ Bersih | 100% menggunakan PostgreSQL via API & database polling. Tidak ada panggilan Google. |
| `sangsakala-web` | ✅ Bersih | Selesai dimigrasikan: `submitToGoogleSheets()` diganti `submitRegistration()` di `submitOrder.ts`, `donation`, dan `review`. 100% direct ke `sangsakala-api`. |
| `sangsakala-api` | ✅ Bersih | Seluruh pemanggilan `enqueueGasSync()` dicabut. File worker `gas-sync.worker.ts`, `src/lib/gas.ts`, dan skrip migrasi `migrate-sheet.ts` diarsipkan ke `/archive/scripts/gas/`. Endpoint `/admin/sync-*` dinonaktifkan (HTTP 410 Gone). |
| `score-viewer` | ✅ Bersih | Seluruh fallback Google Sheets CSV/API (`dashboard-data`, `timeline`, `update-wilayah`, `input-score`, `pending-validations`, `get-score-queue`, `runner-history`, `athlete-scores`, `collective-scores`, `absen-scanner`, `validate-payment`) telah dicabut total. Murni direct ke `sangsakala-api`. |
| `sangsakala-socket` | ✅ Bersih | Endpoint `GET /proxy` dipensiunkan (HTTP 410 Gone). Mekanisme `memoryCache`, `KUMPULAN_SHEET`, dan debounced Google pre-warm logic di `scheduleRefresh` dicabut. Emit live score langsung disiarkan instan. |

**Status Pelaksanaan 4 Tahap Pemusnahan (SELESAI 100%):**

1. **Tahap 1 — Pembersihan Kosmetik & Dual-Write [SELESAI 100%]**
   - [x] Rename `submitToGoogleSheets()` → `submitRegistration()` di `sangsakala-web` (3 file kode + `ARCH_sangsakala-web.md`).
   - [x] Hapus pemanggilan dual-write dan import `enqueueGasSync` di seluruh route `sangsakala-api` (16 file rute bersih, `ARCH_sangsakala-api.md` diperbarui).
2. **Tahap 2 — Nonaktifkan Jalur Live Fetch Google & UI Admin [SELESAI 100%]**
   - [x] `sangsakala-admin`: Hapus seluruh tombol dan handler sinkronisasi di `settings/page.tsx`, `participants/page.tsx`, dan `sync-log/page.tsx`.
   - [x] `sangsakala-api`: Nonaktifkan `POST /admin/sync-panitia`, `/admin/sync-participants`, `/admin/sync-sheet` mengembalikan HTTP 410 Gone, bersihkan konstanta Master Spreadsheet.
3. **Tahap 3 — Pembersihan Fallback di Score Viewer & Socket Proxy [SELESAI 100%]**
   - [x] `score-viewer`: Cabut seluruh fallback Google Sheets di 11 route BFF (`dashboard-data`, `timeline`, `update-wilayah`, `input-score`, `pending-validations`, `get-score-queue`, `runner-history`, `athlete-scores`, `collective-scores`, `absen-scanner`, `validate-payment`).
   - [x] `sangsakala-socket`: Cabut `GET /proxy` (HTTP 410 Gone), bersihkan `memoryCache`, `KUMPULAN_SHEET`, dan Google pre-warm di `scheduleRefresh`.
4. **Tahap 4 — Pembersihan Akhir & Pengarsipan Skrip [SELESAI 100%]**
   - [x] Pindahkan `src/lib/gas.ts`, `src/workers/gas-sync.worker.ts`, dan `src/db/migrate-sheet.ts` ke `archive/scripts/gas/`.
   - [x] Hapus import disabled worker di `sangsakala-api/src/index.ts`.
   - [x] Sinkronisasi seluruh dokumen arsitektur ekosistem.

---

## 🚀 7. Infrastruktur, Deployment & Lingkungan Eksekusi

### A. Struktur Multi-Repositori Git
Root workspace `Sangsakala` **bukan** repositori git tunggal. Terdapat **6 repositori mandiri** dengan konfigurasi branch resmi:
- `sangsakala-web` ➡️ Branch **`main`**
- `score-viewer` ➡️ Branch **`master`** (Folder di VPS: `/home/sangsakala/score-viewer-ihc`)
- `sangsakala-admin` ➡️ Branch **`master`**
- `sangsakala-api` ➡️ Branch **`master`**
- `sangsakala-socket` ➡️ Branch **`master`**
- `sangsakala-wabot` ➡️ Branch **`master`** (Nama proses PM2: `wabot-backend`)

### B. Alur Deployment Otomatis (`deploy.ps1`)
Untuk menjaga konsistensi deployment, gunakan script PowerShell di root workspace:
```powershell
.\deploy.ps1            # Deteksi otomatis repo yang berubah -> Git push -> VPS pull, build & restart
.\deploy.ps1 api        # Deploy sangsakala-api saja
.\deploy.ps1 score      # Deploy score-viewer saja
.\deploy.ps1 all        # Deploy seluruh frontend & backend
.\deploy.ps1 status     # Cek tabel status PM2 di VPS
```

---

## 📚 8. Referensi Dokumen Terkait

- [`docs/STATUS_PROYEK_DAN_ARSITEKTUR_2026.md`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/docs/STATUS_PROYEK_DAN_ARSITEKTUR_2026.md) — Dokumen detail operasional turnamen, alur revisi wasit, audit trail, dan optimasi kernel.
- [`docs/ARCHITECTURE_OVERVIEW.md`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/docs/ARCHITECTURE_OVERVIEW.md) — Katalog spesifikasi API endpoint lengkap dan rincian form.
- [`docs/VPS_CHEATSHEET.md`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/docs/VPS_CHEATSHEET.md) — Panduan praktis koneksi SSH, kredensial, one-liner deploy manual, backup & restore database.
- [`AGENTS.md`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/AGENTS.md) — Standar Operasional Prosedur (SOP) wajib bagi agen AI saat memodifikasi kode atau arsitektur.
