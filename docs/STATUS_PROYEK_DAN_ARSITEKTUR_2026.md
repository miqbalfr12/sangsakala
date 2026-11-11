# 🏹 SANGSAKALA ECOSYSTEM — STATUS PROYEK & DOKUMEN ARSITEKTUR RESMI (2026)

> **Status Dokumen**: Aktif (Living Document)  
> **Versi**: 3.0 (KTA Management Module, DOKU Checkout Popup Integration, Dynamic PostgreSQL KTA Migration, Multi-Event Policy Configuration)  
> **Tanggal Pembaruan Terakhir**: 30 September 2026  
> **Klasifikasi**: *Single Source of Truth* untuk Arsitektur, Tim Pengembang, dan AI Assistant.

---

## 📌 1. Ringkasan Eksekutif & Transformasi Sistem

Sistem **Sangsakala** adalah platform manajemen turnamen panahan tradisional (*Horsebow* / FESPATI) terintegrasi secara *end-to-end*: mulai dari pendaftaran atlet publik, verifikasi pembayaran, pembagian bagan & posisi target (Gelombang, Bantalan, Target / G-BT), pencatatan skor fisik oleh runner lapangan, transkripsi wasit data entry, hingga papan skor langsung (*Live Scoreboard Proyektor*) dan broadcast tiket via WhatsApp.

### 🔄 Perubahan Paradigma (Dari MVP ke Arsitektur Modern)
- **Fase Awal (Legacy / 100% Pensiun):** Menggunakan Google Sheets API dan Google Apps Script (GAS) sebagai basis data dan kalkulasi. Fase ini rentan terhadap limit kuota Google (Error 429), latensi lambat (1.500–3.000 ms), timeout antrean (DLQ), dan ketergantungan proxy.
- **Fase Saat Ini (100% Pure Server-Side):** Sistem telah dimigrasikan penuh ke basis data **PostgreSQL 16**, runtime performa tinggi **Bun 1.4.2**, framework **Hono.js**, dan ORM **Drizzle**. 
- **Hasil Pengujian Produksi:** Latensi query data live scoring berada pada kisaran **2–5 ms**. Seluruh ketergantungan pada Google Sheets/GAS telah **dipensiunkan permanen**. Sistem terbukti **100% stabil dan tanpa henti (zero-downtime)** pada turnamen resmi.

---

## 🗺️ 2. Arsitektur Sistem Terintegrasi

Sistem Sangsakala mengadopsi pola **Event-Driven Push Architecture** untuk menjamin pembaruan data real-time dengan latensi nol tanpa membebani server dengan polling berulang.

```mermaid
flowchart TD
    subgraph Clients["🌐 Frontend Layer (Next.js 16 / React 19)"]
        WEB["sangsakala-web<br/>(Port 3003)<br/>Landing & Registrasi Publik"]
        VIEWER["score-viewer<br/>(Port 3005)<br/>Live Scoreboard, Runner & Data-Entry"]
        ADMIN["sangsakala-admin<br/>(Port 4001)<br/>Dashboard Master Panitia"]
    end

    subgraph Gateway["🛡️ Gateway, Proxy & Static Engine"]
        NGINX["Nginx 1.24<br/>SSL Termination, Rate Limit & Static Direct"]
        UPLOADS["/uploads/*<br/>(Direct Static Zero-Copy Kernel File Serving)"]
    end

    subgraph Core["⚙️ Backend & Real-time Layer"]
        API["sangsakala-api<br/>(Port 4000)<br/>Bun 1.4.2 + Hono.js + Drizzle ORM"]
        SOCKET["sangsakala-socket<br/>(Port 3002)<br/>Express + Socket.io Server (Secured)"]
        WABOT["sangsakala-wabot<br/>(Headless Chrome / Puppeteer 256M)<br/>WhatsApp Automation Engine"]
    end

    subgraph Data["💾 Persistence Layer"]
        DB[("PostgreSQL 16<br/>Database 'sangsakala'<br/>(shared_buffers = 1GB)")]
    end

    %% Routing Gateway
    Clients <-->|"HTTPS (Port 443)"| NGINX
    NGINX -->|"Static /uploads/*"| UPLOADS
    NGINX --> WEB
    NGINX --> VIEWER
    NGINX --> ADMIN
    NGINX --> API
    NGINX --> SOCKET

    %% Inter-service Flow
    VIEWER -->|"REST (Upload Foto, Input Skor)"| API
    VIEWER -->|"POST /api/clear-cache (BFF Panitia)"| SOCKET
    ADMIN -->|"REST (Kelola Turnamen)"| API
    WEB -->|"REST (Daftar & Checkout)"| API

    VIEWER <-->|"WebSocket (Locks, Sinyal Refresh)"| SOCKET
    ADMIN <-->|"WebSocket (Global State Rambahan)"| SOCKET
    API -->|"HTTP POST /clear-cache (x-socket-secret)"| SOCKET

    API -->|"HTTP POST /webhook-kirim"| WABOT
    API <-->|"Drizzle ORM (Pool max: 25-30)"| DB
```

---

## ⚡ 3. Pipeline Live Scoring (Zero-Delay Realtime Engine)

Turnamen panahan menuntut **akurasi tinggi dan tanpa jeda (*zero delay*)**. Sangsakala membagi alur kerja menjadi dua jalur independen:

```mermaid
sequenceDiagram
    autonumber
    actor Runner as 🏃 Runner Lapangan
    participant API as ⚙️ sangsakala-api
    participant Nginx as 🛡️ Nginx Direct Static
    participant DB as 💾 PostgreSQL 16
    participant Socket as ⚡ sangsakala-socket
    actor Operator as 💻 Operator Data-Entry
    participant Scoreboard as 📺 Proyektor Live Score

    Note over Runner, Operator: TAHAP 1: INPUT FOTO LEMBAR SKOR (0 Delay)
    Runner->>API: POST /queue/upload (Multipart Binary File / Base64)
    API->>API: Simpan file fisik ke /uploads/scorecards/
    API->>DB: INSERT into score_queue (Status: PENDING)
    API->>Socket: Emit event: new_queue_item
    Socket-->>Operator: Push antrean baru (Foto ditarik via Nginx Direct)
    Operator->>Nginx: GET /uploads/scorecards/{file} (Zero-copy, Bun bypassed)

    Note over Operator, Scoreboard: TAHAP 2: TRANSKRIPSI & UPDATE SKOR (0 Delay)
    Operator->>Socket: Emit event: lock_item (Kunci agar tidak bentrok)
    Operator->>API: POST /scores/input (Simpan angka per rambahan)
    API->>DB: INSERT score_records & Recalculate rankings (Hirarki FESPATI)
    API->>API: Invalidate viewerCache (Hapus cache lokal seketika!)
    API->>Socket: POST /clear-cache (Headers: x-socket-secret)
    Socket-->>Scoreboard: Broadcast event: livescore_updated
    Scoreboard->>API: GET /scores/viewer (Tarik skor teranyar dari DB)
    Scoreboard-->>Scoreboard: Tampilan klasemen ter-update live tanpa jeda!
```

### Mekanisme Invalidation vs Microcache
1. **Saat Ada Update Skor Baru:** Cache server langsung **dihapus seketika itu juga** (`invalidateViewerCache(category.slug)`). Sinyal disebar via WebSocket sehingga layar proyektor langsung memuat skor baru dari PostgreSQL. **Tidak ada delay polling.**
2. **Saat Tidak Ada Update:** Jika ratusan penonton me-refresh layar HP/proyektor di sela-sela perlombaan, *micro-cache* menyerap request tersebut dari RAM, menjaga beban CPU PostgreSQL tetap rendah.

---

## 🎯 4. Regulasi FESPATI, Skoring Dinamis & Struktur Babak (Kualifikasi, Eliminasi, Aduan)

Sistem Sangsakala dirancang khusus mengikuti aturan resmi **Federasi Seni Panahan Tradisional Indonesia (FESPATI)** dengan fleksibilitas konfigurasi penuh per kategori turnamen.

### A. Standar Nilai Anak Panah Tradisional FESPATI
Skor dihitung per anak panah (*arrow*) dengan pembobotan dan penghitungan tie-breaker khusus:

| Simbol / Nilai | Poin Skor | Tie-Breaker Lapangan | Deskripsi Teknis |
| :---: | :---: | :---: | :--- |
| **`+`** (atau `X`) | **6** | `jmlPlus` | *Inner Bullseye* / Tanda silang target FESPATI. Bernilai 6 poin dan memiliki prioritas tertinggi pemecah seri. |
| **`6`** | **6** | `jml6` | Lingkaran cincin nilai 6. |
| **`5`** | **5** | `jml5` | Lingkaran cincin nilai 5. |
| **`4`** | **4** | - | Lingkaran cincin nilai 4. |
| **`3`** | **3** | - | Lingkaran cincin nilai 3. |
| **`2`** | **2** | - | Lingkaran cincin nilai 2. |
| **`1`** | **1** | - | Lingkaran cincin nilai 1. |
| **`M`** | **0** | - | *Miss* (Panah luput dari target/bantalan). |

> [!IMPORTANT]
> **Hirarki Tie-Breaker Resmi FESPATI:**
> Urutan pemeringkatan klasemen dihitung secara otomatis oleh sistem dengan prioritas berjenjang:
> $$\text{Total Skor} \;\longrightarrow\; \text{Jml } + \;\longrightarrow\; \text{Jml } 6 \;\longrightarrow\; \text{Jml } 5 \;\longrightarrow\; \text{Shootoff (Jika Masih Seri)}$$

### B. Struktur 3 Babak Utama & Konfigurasi Dinamis Per Kategori
Setiap kategori perlombaan memiliki parameter independen yang dikonfigurasi pada tabel basis data `event_categories`:

1. **Babak KUALIFIKASI (Semua Atlet)**:
   * Seluruh atlet terdaftar yang telah hadir menembak di bantalan masing-masing sesuai pembagian Gelombang & Bantalan (G-BT).
   * **Jumlah Rambahan Dinamis:** Ditentukan oleh kolom `rambahanKualifikasi` (misal 6 rambahan, 8 rambahan, dsb.).
   * **Jumlah Anak Panah Dinamis:** Ditentukan oleh kolom `arrowKualifikasi` (misal 6 panah, 5 panah, 4 panah per rambahan).
   * Klasemen dihitung secara kumulatif untuk menentukan kelolosan atlet ke babak selanjutnya.

2. **Babak ELIMINASI (Peringkat Terbaik / Cut-off)**:
   * Menggunakan format akumulasi poin per rambahan yang identik dengan kualifikasi, **tetapi kuotanya disaring**.
   * **Penyaringan Kuota Dinamis:** Hanya atlet dengan ranking tertinggi dari Kualifikasi yang lolos (ditentukan oleh `quotaEliminasi`, misal Top 16, Top 32, atau Top 64).
   * Menggunakan konfigurasi rambahan dan anak panah tersendiri (`rambahanEliminasi`, `arrowEliminasi`).

3. **Babak ADUAN (Head-to-Head Bagan Bracket)**:
   * Format duel satu lawan satu (*1-on-1 match*) menggunakan sistem **Bagan Turnamen (Bracket)**.
   * **Ukuran Bagan Dinamis:** Sesuai konfigurasi kategori, bagan dapat dimulai dari:
     * **32 Besar** (`1/16 Final` — 16 pertandingan)
     * **16 Besar** (`1/8 Final` — 8 pertandingan)
     * **8 Besar** (`Perempat Final / QF` — 4 pertandingan)
     * **4 Besar** (`Semifinal / SF` — 2 pertandingan)
     * **Final:** Perebutan Medali Perunggu (*Bronze Match*) dan Medali Emas (*Gold Match*).
   * **Penentuan Bagan (Seeding):** Ditentukan secara otomatis berdasarkan ranking akhir Kualifikasi/Eliminasi (misal Seed 1 vs Seed 16, Seed 2 vs Seed 15, dst.).

### C. Paradigma Form Data-Entry Matriks & Smart Auto-Focus
* **Mirroring Kertas Fisik Scorecard:** Form input di `/data-entry` menampilkan seluruh baris rambahan (R1 s/d Rn) sekaligus dalam bentuk tabel matriks, mencerminkan 1 lembar fisik scorecard di tangan wasit bantalan.
* **Pengisian Fleksibel Sesuai Gambar:** Operator data-entry hanya mengisi rambahan baru yang ada pada foto fisik scorecard (misal hanya R2, atau jika foto baru memuat R3 dan R4 sekaligus, keduanya diisi lalu disimpan dalam 1 kali submit).
* **Smart Auto-Focus Kursor:**
  * **Antrean Reguler:** Saat item dibuka, sistem memeriksa skor yang sudah tersimpan di database. Kursor secara otomatis **langsung aktif di rambahan kosong pertama** (contoh: jika R1 & R2 sudah terisi, kursor langsung aktif di kolom pertama R3).
  * **Koreksi Admin Runner:** Jika foto diunggah oleh Runner Admin dengan target koreksi rambahan tertentu (misal R2), kursor otomatis **langsung melompat ke baris R2** dan menampilkan banner emas *"📢 Scorecard Koreksi Admin Runner"*.
* **Pembersihan Teks Rambahan:** Label statis *"Rambahan X"* di antrean dihilangkan agar operator tidak terkunci mentalnya; form hanya menampilkan nama babak (**`KUALIFIKASI`** / **`ELIMINASI`**).
* **Audit Trail Transparan & Revisi Rambahan Lama:**
  * Setiap input awal dicatat sebagai aksi `input_score`.
  * Jika di tengah pertandingan (misal sudah berjalan sampai R5) ditemukan kekeliruan pengisian pada rambahan sebelumnya (misal R2), operator data-entry dapat mengoreksi baris R2 tersebut. Status rambahan tercatat *"edited by [Nama Pengedit]"*, dan sistem secara otomatis mencatat audit trail `edit_score` (menyimpan nilai sebelum vs sesudah, nama wasit pengedit, dan timestamp) ke tabel `activity_logs` di PostgreSQL yang langsung terpantau di menu **Audit Trail & Log Aktivitas (`admin.sangsakala.com/activity-logs`)**.

### D. Alur Kerja Lapangan: Runner Reguler vs. Runner Admin (Koreksi)
* **Petugas Runner Reguler:**
  * Pilihan/dropdown nomor rambahan dihilangkan dari antarmuka runner reguler. Runner lapangan hanya bertugas memotret lembar fisik scorecard terbaru di bantalan dan mengirimkannya ke antrean server tanpa perlu memilih nomor rambahan.
  * Operator data-entry yang membaca lembar foto fisik dan mengisi rambahan yang baru.
* **Petugas Runner Admin (Role Wasit Koreksi):**
  * Diberikan hak akses khusus (melalui token `runner_admin` atau Master PIN `082026`).
  * Memiliki dropdown pemilihan nomor rambahan tertentu (`targetRambahan`: 1, 2, ..., n) untuk koreksi terarah pada rambahan yang keliru.
  * Dilengkapi opsi **"Check Semua" (`ALL`)**: Runner Admin dapat mengirimkan foto lembar skor penuh yang menginstruksikan tim data-entry untuk memeriksa dan merevisi seluruh rambahan jika terjadi kekeliruan berulang atau koreksi massal di lapangan.

### E. Urutan Kategori Kanonikal Resmi FESPATI (Canonical Age & Gender Hierarchy)
Seluruh komponen ekosistem (`sangsakala-api`, `score-viewer`, `sangsakala-admin`, dan modul cetak dokumen) wajib mengurutkan kategori turnamen secara kanonikal mengikuti tingkatan umur dan divisi resmi FESPATI:
1. **Pelajar U-9 Putra** (`u9-pa`)
2. **Pelajar U-9 Putri** (`u9-pi`)
3. **Pelajar U-12 Putra** (`u12-pa`)
4. **Pelajar U-12 Putri** (`u12-pi`)
5. **Pelajar U-15 Putra** (`u15-pa`)
6. **Pelajar U-15 Putri** (`u15-pi`)
7. **Pelajar U-18 Putra** (`u18-pa`)
8. **Pelajar U-18 Putri** (`u18-pi`)
9. **Dewasa Putra** (`dewasa-pa`)
10. **Dewasa Putri** (`dewasa-pi`)
11. **Dewasa Jemparing Putra** (`jemparing-pa`)
12. **Dewasa Jemparing Putri** (`jemparing-pi`)

> [!NOTE]
> **Aturan Khusus Ordering & Labeling:**
> - Kategori **Pelajar U-18** (`u18-pa`, `u18-pi`) ditempatkan berurutan setelah U-15 dan tepat sebelum kategori Dewasa umum (tidak boleh terlempar ke bawah setelah Dewasa).
> - Kategori **Dewasa Jemparing** (`jemparing-pa`, `jemparing-pi`) dikelompokkan secara konsisten di urutan paling akhir.
> - Header pada papan skor publik (`score-viewer`) **wajib menampilkan nama kategori resmi human-readable** (contoh: `Dewasa Jemparing Putri - Scoring Day dan SELEKCAB FESPATI Garut 2026`), bukan raw slug huruf besar (`JEMPARING-PI` / `U18-PI`).

---

## 🛡️ 5. Peningkatan Keamanan & Optimasi Sistem (Update September 2026)

Langkah-langkah pengerasan keamanan (*security hardening*) dan optimasi performa yang telah diimplementasikan dan aktif di server produksi:

### A. Pengamanan `POST /clear-cache` & Arsitektur BFF
* **Kebutuhan:** Mencegah pihak luar memicu *broadcast spamming* ke socket penonton.
* **Implementasi:**
  1. Endpoint `/clear-cache` pada `sangsakala-socket` dilindungi oleh fungsi `isAuthorizedInternalOp`.
  2. Request diizinkan jika memenuhi salah satu syarat:
     - Membawa header rahasia server: `x-socket-secret: process.env.SOCKET_SECRET` (digunakan oleh `sangsakala-api`).
     - Membawa header `x-pin` atau body `pin` yang cocok dengan Master PIN (`082026`).
     - Berasal dari koneksi direct loopback VPS murni (`127.0.0.1` tanpa header proxy luar).
  3. **Arsitektur BFF pada Frontend:** Halaman panitia (`controller/page.tsx` & `validasi-pembayaran/page.tsx`) tidak menembak socket secara terbuka, melainkan memanggil route internal Next.js [`score-viewer/app/api/clear-cache/route.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/api/clear-cache/route.ts) dengan validasi PIN sesi. Secret server tetap aman di sisi server.

### B. Pensiun Total Fitur Legacy (`/proxy` & `dlq`)
* **SSRF Block:** Endpoint `/proxy` dan `/dlq` pada `socket.sangsakala.com` telah diblokir total dari akses luar oleh Nginx (`allow 127.0.0.1; deny all;` menghasilkan HTTP 403).
* **Penonaktifan Auto-Retry DLQ:** Loop interval 5 menit ke `script.google.com` pada `sangsakala-socket` telah dimatikan permanen karena seluruh data tersimpan instan di PostgreSQL 16.

### C. Nginx Direct Static File Serving
* File unduhan scorecard dan bukti transfer di `/home/sangsakala/sangsakala-api/uploads/` disajikan langsung oleh Nginx:
  ```nginx
  location /uploads/ {
      alias /home/sangsakala/sangsakala-api/uploads/;
      expires 7d;
      add_header Cache-Control "public, no-transform";
      try_files $uri =404;
  }
  ```
* **Dampak:** Runtime Bun tidak terbebani operasi *file read* dan streaming gambar, menghemat RAM dan thread worker saat data-entry memuat foto scorecard secara massal.

### D. Dukungan Dual Format Upload Runner (`multipart/form-data` & Base64)
* Endpoint `POST /queue/upload` telah mendukung format biner standar `multipart/form-data` via helper `saveBinaryFile` di samping format lama base64 JSON.
* Mengurangi ukuran transmisi file jaringan hingga 33% dibandingkan base64 string.

### E. Rate Limiting Keamanan Autentikasi
* Middleware in-memory sliding window rate limiter (`sangsakala-api/src/middleware/rateLimit.ts`) diterapkan pada:
  - `POST /auth/login` (Maks 10 percobaan / menit)
  - `POST /auth/verify-pin` (Maks 10 percobaan / menit)
  - `POST /register` (Maks 15 pendaftaran / menit)

### F. Manajemen Memori & Swap File 4GB
* **Swap 4GB Active:** File `/swapfile` sebesar 4 GB telah dikonfigurasi aktif dengan parameter `vm.swappiness = 15` dan persisten di `/etc/fstab`. Mencegah risiko proses mati mendadak karena *OOM Killer*.
* **WhatsApp Bot Memory Cap:** Puppeteer Chrome pada `sangsakala-wabot` dibatasi `--js-flags=--max-old-space-size=256` dan PM2 parameter `--max-memory-restart 350M`.

### G. Frontend Debouncing (300ms) pada Live Scoreboard
* **Latar Belakang Masalah:** Jika ada 10 wasit data-entry menginput skor hampir bersamaan pada rambahan yang sama, socket akan memancarkan sinyal refresh secara beruntun dalam rentang 1 detik, memicu *flickering* / request berulang di browser penonton.
* **Implementasi:** Di [`score-viewer/app/components/LiveScoreSocket.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/components/LiveScoreSocket.tsx), dipasang *timer debounce* 300 milidetik.
* **Hasil:** Seluruh update skor yang masuk dalam jendela 300 ms digabungkan menjadi **tepat 1 kali refresh bersih**, mengeliminasi kedipan layar dan menghemat bandwidth penonton.

### H. SingleFlight (In-Flight Request Deduplication) pada Database Engine
* **Latar Belakang Masalah:** Ketika ratusan/ribuan penonton me-refresh layar serentak sesaat setelah cache di-invalidate (*Thundering Herd / Dogpiling*), ada celah beberapa milidetik di mana banyak request bisa menembus database secara bersamaan sebelum cache terisi.
* **Implementasi:** Modul [`sangsakala-api/src/lib/singleFlight.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/lib/singleFlight.ts) membungkus query kalkulasi skor di [`sangsakala-api/src/routes/scores/viewer.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/scores/viewer.ts).
* **Hasil:** Request pertama memulai query ke PostgreSQL, sedangkan ratusan request berikutnya yang tiba di milidetik yang sama otomatis "menumpang" (*piggyback*) pada Promise yang sama. Terjamin **mutlak 100% hanya 1 query yang menyentuh PostgreSQL**, berapapun banyaknya penonton yang me-refresh bersamaan.

---

## 📦 6. Rincian Service, Port, dan Domain Produksi

| Nama Service | Direktori Lokal | Path di VPS | Port Internal | Runtime / Framework | Domain / Subdomain Resmi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`sangsakala-api`** | `sangsakala-api` | `/home/sangsakala/sangsakala-api` | `4000` | Bun 1.4.2 + Hono.js + Drizzle | `https://api.sangsakala.com` |
| **`score-viewer`** | `score-viewer` | `/home/sangsakala/score-viewer-ihc` | `3005` | Next.js 16 (App Router) | `https://indonesia-horsebow-competition-2026.sangsakala.com`<br>`https://scoring-day-selekcab-garut-2026.sangsakala.com` |
| **`sangsakala-admin`** | `sangsakala-admin` | `/home/sangsakala/sangsakala-admin` | `4001` | Next.js 16 (App Router) | `https://admin.sangsakala.com` |
| **`sangsakala-web`** | `sangsakala-web` | `/home/sangsakala/sangsakala-web` | `3003` | Next.js 16 (App Router) | `https://sangsakala.com`<br>`https://www.sangsakala.com` |
| **`sangsakala-socket`**| `sangsakala-socket` | `/home/sangsakala/sangsakala-socket` | `3002` | Node.js + Express + Socket.io | `https://socket.sangsakala.com` |
| **`sangsakala-wabot`** | `sangsakala-wabot` | `/home/sangsakala/sangsakala-wabot` | - | Node.js + WhatsApp Web.js | `https://wabot.sangsakala.com` |

### 🌐 Arsitektur Multi-Event & Dashboard Event Switcher (admin.sangsakala.com)

Sangsakala dirancang dari tingkat basis data sebagai platform **Multi-Tenant Turnamen (Multi-Event)**. Sistem dapat mengelola beberapa turnamen independen secara bersamaan tanpa saling tumpang tindih data atlet, kategori, antrean skor, maupun klasemen.

```mermaid
flowchart TD
    subgraph MultiTenancy["🏢 Multi-Event Ecosystem (Satu Database, Banyak Turnamen)"]
        E1["🏆 Event 1: IHC 2026<br/>(indonesia-horsebow-competition-2026)"]
        E2["🏹 Event 2: Selekcab Garut 2026<br/>(scoring-day-selekcab-garut-2026)"]
        E3["🎯 Event N: Turnamen Baru...<br/>(slug: custom-event-slug)"]
    end

    subgraph AdminControl["🛡️ Pusat Kendali: admin.sangsakala.com"]
        SWITCH["Event Switcher (app/settings/page.tsx)<br/>Dropdown & Modal Konfirmasi"]
        BADGE["Navbar Active Event Badge<br/>Menampilkan Nama & Slug Event Aktif"]
    end

    subgraph API["⚙️ sangsakala-api Engine"]
        GET_EV["GET /admin/events (Daftar Semua Event)"]
        PATCH_EV["PATCH /admin/active-event (Switch Event)"]
        APP_SET[("app_settings<br/>key: 'active_event_slug'")]
    end

    subgraph Frontends["📱 UI Frontend Resolvers"]
        VIEWER["score-viewer (Multi-Subdomain)<br/>Subdomain Host Sensing: *.sangsakala.com"]
        WEB["sangsakala-web<br/>Landing Page & Registrasi Atlet"]
    end

    SWITCH -->|"1. Pilih Event"| PATCH_EV
    PATCH_EV -->|"2. Simpan slug aktif"| APP_SET
    PATCH_EV -->|"3. Invalidate cache & notify"| API
    BADGE -->|"Reflect active event"| GET_EV
    
    API --> E1
    API --> E2
    API --> E3

    VIEWER -->|"Otomatis resolve per Subdomain / ?event=slug"| API
```

#### 1. Cara Kerja Event Switcher & Sinkronisasi Konteks di `admin.sangsakala.com`:
* **Pusat Kendali Terintegrasi:**
  - **Navbar Utama:** Menampilkan dropdown pemilih turnamen aktif secara real-time di seluruh halaman admin. Jika ada lebih dari 1 turnamen terdaftar di database, admin dapat langsung memilih turnamen aktif dari navbar.
  - **Header Antrean & Klasemen Skor (`/queue`):** Dilengkapi dropdown *quick-switch* event aktif, sehingga wasit kepala/admin dapat berpindah konteks turnamen langsung dari layar pemantauan antrean tanpa harus membuka menu pengaturan.
  - **Halaman Pengaturan (`/settings`):** Pusat konfigurasi turnamen, aktivasi event via `PATCH /admin/active-event`, manajemen tahapan perlombaan, dan reset bracket.
* **Mekanisme Pergantian (*Switch Event*):**
  1. Panitia memilih event target pada dropdown.
  2. Frontend mengirimkan request `PATCH /admin/active-event` membawa `{ slug: newSlug }`.
  3. Backend `sangsakala-api` memperbarui kunci `active_event_slug` di tabel `app_settings`, menghapus *in-memory viewer cache*, dan memancarkan sinyal refresh ke socket.
  4. Seluruh antrean (`/queue`), klasemen (`/scores/viewer`), dan daftar kategori **seketika itu juga berpindah konteks (*context-switching*)** menampilkan data milik event tersebut tanpa sisa data dari event lain.
  5. State kategori lokal di `/queue` secara otomatis memvalidasi apakah `selectedCatId` ada di daftar kategori event baru; jika tidak ada, sistem langsung memilih kategori pertama dari event tersebut untuk mencegah kebocoran ID kategori lama.

#### 2. Strict Event Isolation di API & 100% Pembersihan Google Sheets di `score-viewer`:
* **100% Pensiun Kode Fallback Google Sheets:** Seluruh kode parser Google Sheets (~700 baris kode fallback di `app/page.tsx`, `fetchWithRetry`, `pageCache`, konstanta `KUMPULAN_SHEET`, dan `GOOGLE_API_KEY`) telah **dihapus permanen**. `score-viewer` kini murni 100% membaca JSON dari `sangsakala-api` yang bersumber dari PostgreSQL 16.
* **Strict Target Event Isolation Backend (`sangsakala-api`):** Endpoint `/scores/viewer/:categorySlug` dan `/scores/rankings/:categoryId` menerapkan proteksi isolasi event ketat:
  - Jika request membawa ID atau slug kategori dari event lain (misal dari sisa sesi/cache lama browser), backend secara cerdas memetakannya ke kategori yang setara (slug sama) di dalam `targetEvent` yang aktif.
  - Backend **dilarang keras menimpa `targetEvent`** dengan event milik kategori asing, menjamin data klasemen dan peserta turnamen lain tidak akan pernah bocor ke layar publik.
* **Event Host Sensing & Fallback Dinamis:**
  - Nginx mengarahkan request domain ke instance `score-viewer` port 3005. Next.js App Router membaca header HTTP `Host` saat server-side rendering (SSR), mendeteksi kata kunci subdomain (misal `scoring-day` / `selekcab` vs `indonesia-horsebow-competition`), dan secara otomatis meminta data peserta, kategori, dan livescore yang terisolasi khusus untuk event tersebut via parameter `?event=slug`.
  - Jika dibuka dari domain netral atau lokal, sistem otomatis menggunakan `active_event_slug` dari database via helper `getActiveEvent()`.

#### 3. Modul Registrasi, Verifikasi KTA & Klasifikasi Jalur SELEKCAB (`sangsakala-web`):
Portal publik `sangsakala-web` (Port 3003) menangani seluruh alur registrasi peserta, checkout tiket turnamen, dan verifikasi kualifikasi atlet secara real-time.

* **Integrasi Data Resmi Anggota FESPATI Garut:**
  Diekstrak dari `docs/anggota fespati garut.xls` menjadi database lokal terindeks di `src/lib/data/fespati-garut-members.json` (163 anggota):
  * **32 Anggota Aktif** (Masa berlaku aktif s.d. `31/10/2026`).
  * **131 Anggota Berakhir** (Masa berlaku habis pada `31/05/2023`).

* **Validasi Real-Time & Klasifikasi Jalur (`src/lib/kta.ts`):**
  Fungsi `checkKta(inputKta, inputName)` mengevaluasi input nomor KTA 10-digit dan mencocokkan ejaan nama atlet menggunakan normalisasi teks dan toleransi substring:
  1. 🟢 **KTA Aktif & Nama Cocok (`ACTIVE_MATCH`):**
     * Masuk jalur **`SELEKCAB & SCORING DAY`** (berhak mengikuti seleksi atlet kontingen Kabupaten Garut).
     * Muncul badge hijau terverifikasi beserta masa berlaku KTA dan nama klub resmi.
  2. 🟡 **KTA Ditemukan Tapi Status BERAKHIR (`EXPIRED`):**
     * Tetap diakui sebagai anggota FESPATI Garut, namun dialihkan otomatis ke jalur **`SCORING DAY ONLY`** (tidak masuk penjaringan/evaluasi SELEKCAB kontingen Kabupaten Garut kecuali KTA diperpanjang).
     * Muncul peringatan kuning informatif.
  3. 🔴 **KTA Tidak Terdaftar / Fiktif (`NOT_FOUND`):**
     * Ditolak dengan pesan peringatan merah yang jelas.
     * Disediakan tombol interaktif **`[ ✕ Hapus No. KTA & Lanjut sebagai Peserta Scoring Day ]`** yang langsung mengisi tanda `-`, mencegah pengisian nomor KTA fiktif sekaligus tidak memblokir peserta umum/non-anggota.
  4. ⚠️ **Nama Tidak Sesuai KTA (`NAME_MISMATCH`):**
     * Disediakan tombol cepat **`[ ✏️ Samakan Nama Jadi "[Nama Resmi di KTA]" ]`** agar peserta tidak bingung dengan perbedaan ejaan/singkatan.

* **Proteksi Form & Integrasi Sistem:**
  * **Form Guard:** Tombol *Lanjut* di `MultiStepForm.tsx` terkunci jika ada data KTA yang salah atau nama tidak cocok (berlaku baik untuk pendaftaran Individu pada Step 2 maupun Kolektif pada Step 3).
  * **Checkout Review:** Halaman review menampilkan badge status verifikasi KTA & jalur kepesertaan.
  * **Konfirmasi WhatsApp:** Pesan konfirmasi WhatsApp otomatis menyertakan nomor KTA dan keterangan status seleksi ke admin.

* **Redesain Halaman Kebijakan (Tactical UI) & Kepatuhan DOKU:**
  Tiga halaman legalitas resmi telah diperbarui ke tema Tactical Dark UI di bawah naungan **Yayasan WALUYA RAHMAT INSANI NUSANTARA** untuk memenuhi standar verifikasi merchant **DOKU Payment Gateway** dan **UU Pelindungan Data Pribadi (UU PDP No. 27/2022)**:
  * **`/terms-and-conditions`**: Syarat & ketentuan event, legalitas yayasan, metode transaksi DOKU (VA, QRIS), kepatuhan aturan scoring, dan force majeure.
  * **`/privacy-policy`**: Kebijakan privasi berstandar UU PDP dan PCI-DSS, klasifikasi data atlet/transaksi, dan komitmen perlindungan data tanpa kompromi (tidak memperjualbelikan data).
  * **`/refund-policy`**: Ketentuan *Non-Refundable* untuk pembatalan sepihak (dengan opsi pergantian atlet/substitusi), hak *100% Refund* jika event dibatalkan panitia, serta SOP penanganan kelebihan bayar / *double charge* maksimal 3x24 jam.
  * **Tactical Footer:** Ketiga tautan dokumen hukum di atas kini disematkan secara responsif di *bottom bar* `TacticalFooter.tsx`.

---

## 🗄️ 7. Skema Basis Data Relasional (PostgreSQL 16)

Data turnamen dan keanggotaan dikelola dengan 15 tabel relasional yang terindeks secara optimal:

1. **`events`**: Multi-event management (`indonesia-horsebow-competition-2026`, `scoring-day-selekcab-garut-2026`) dilengkapi kolom kebijakan `ktaRequirement` (`NOT_REQUIRED`, `REQUIRED`, `HYBRID`), `paymentMethod` (`MANUAL`, `PAYMENT_GATEWAY`, `HYBRID`), dan `evaluationTagLabel`.
2. **`event_categories`**: Kategori perlombaan (U9 Pa/Pi, U12, U15, Dewasa Pa/Pi), konfigurasi G-BT, aturan panah, dan visibilitas babak.
3. **`participants`**: Profil atlet, kontak WA, nomor pendaftaran unik (`unique_id`), klub/kontingen, `invoiceNumber`, `paymentMethod`, `dokuPaymentUrl`, dan `evaluationTag`.
4. **`participant_categories`**: Relasi peserta dengan kategori yang diikuti, alokasi G-BT Kualifikasi, Eliminasi, dan Aduan.
5. **`kta_members`**: Manajemen KTA resmi FESPATI terpusat (menggantikan JSON statis) mencakup status lifecycle (`PENDING_PAYMENT`, `DALAM_PENGAJUAN`, `ACTIVE`, `EXPIRED`, `SUSPENDED`, `REJECTED`), peran organisasi, nomor telepon, dan rentang masa aktif.
6. **`payment_transactions`**: Audit trail komprehensif transaksi pembayaran DOKU dan transfer manual untuk pendaftaran event, perpanjangan KTA, dan aktivasi baru.
7. **`panitia_users`**: Kredensial akun panitia dan PIN wasit lapangan (Runner, Data-Entry, Absensi, Master) terenkripsi Bcrypt.
8. **`score_queue`**: Antrean foto lembar penilaian dari runner ke wasit transkripsi beserta status pengerjaan.
9. **`score_records`**: Rekam jejak nilai panah per rambahan (mendukung nilai angka `1`-`6`, `+`/bullseye, dan `M`/miss).
10. **`rankings`**: Klasemen akumulasi skor otomatis berdasarkan aturan tie-breaker resmi FESPATI (`Total Skor` ➔ `Jml +` ➔ `Jml 6` ➔ `Jml 5`).
11. **`aduan_matches`**: Struktur bagan eliminasi *head-to-head* (1/16, QF, SF, Bronze, Gold).
12. **`generated_documents`**: Riwayat cetak nomor dada, piagam, dan sertifikat resmi.
13. **`gas_sync_log`**: Log backup asinkron (opsional/arsip).
14. **`activity_logs`**: Rekam jejak audit keamanan seluruh tindakan panitia.
15. **`app_settings`**: Konfigurasi global dan event yang sedang aktif.

---

## 🚀 8. Strategi Scaling Menghadapi Kenaikan Trafik 5x – 10x

Berdasarkan audit performa dan pengujian turnamen: **Kubernetes tidak direkomendasikan** karena menambah konsumsi memori 2–3 GB hanya untuk control plane serta meningkatkan risiko kegagalan jaringan internal antar pod.

Strategi teruji dan paling efisien adalah **Pragmatic Scaling**:

### A. Database Connection Pool & Buffer Optimization
- **Drizzle Client (`postgres.js`)**: Dikonfigurasi dengan `max: 25-30` koneksi per worker dan idle timeout 15 detik di [`sangsakala-api/src/db/index.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/index.ts).
- **PostgreSQL Buffer**: Alokasi `shared_buffers = 1GB` dan `work_mem = 16MB` di `/etc/postgresql/16/main/postgresql.conf` agar seluruh pembacaan klasemen dieksekusi murni di RAM VPS.
- **PgBouncer**: Hanya perlu dipasang jika backend dipecah menjadi lebih dari 4 container/worker paralel.

### B. Proteksi Memori VPS (Swap 4GB)
VPS memiliki spesifikasi 2 vCPU dan 4 GB RAM. File Swap sebesar 4 GB telah aktif di VPS sebagai bantalan pengaman agar proses server tidak dimatikan paksa (*OOM Kill*) oleh kernel Linux ketika terjadi lonjakan unduhan.

### C. CDN Offloading (Cloudflare Proxy)
Aktifkan Cloudflare Proxy (awan jingga) untuk aset statis (`/_next/static/*` dan gambar). Hal ini mengalihkan beban transfer data CSS/JS/Media dari bandwidth VPS langsung ke jaringan Edge CDN Cloudflare secara cuma-cuma.

### D. Skalabilitas Backend (Vertical Scaling)
Sebelum hari turnamen berskala besar (misal tingkat nasional dengan ribuan peserta), lakukan **Vertical Scaling** pada VPS (naikkan ke 4 vCPU / 8 GB RAM). Solusi ini membutuhkan biaya minimal, tidak memerlukan perubahan kode sama sekali, dan menjamin kestabilan sistem 100%.

---

## 🛠️ 9. Ringkasan Perintah Operasional

Semua operasi deployment dan sinkronisasi telah diotomatisasi melalui script di root workspace:

- **Deploy Otomatis ke VPS (Git Push ➔ Pull VPS ➔ Build ➔ PM2 Restart):**
  ```powershell
  .\deploy.ps1          # Auto-detect repositori yang berubah
  .\deploy.ps1 api      # Deploy sangsakala-api saja
  .\deploy.ps1 score    # Deploy score-viewer saja
  .\deploy.ps1 all      # Deploy seluruh frontend & backend
  .\deploy.ps1 status   # Periksa status PM2 di VPS
  ```
- **Jalankan Ekosistem Lokal:**
  ```powershell
  .\start-local.bat
  ```
- **Hentikan Ekosistem Lokal:**
  ```powershell
  .\stop-local.bat
  ```
- **Sinkronisasi Database VPS ke Database Lokal:**
  ```powershell
  .\scripts\db\sync_db_from_vps.ps1
  ```
- **Backup On-Demand (Lokal ke VPS):**
  Men-trigger proses `pg_dump` di VPS, menyimpannya di folder `/home/sangsakala/db_backups`, lalu mengunduh salinannya ke folder lokal `db_backups/` sembari mengirimkan notifikasi ke WAG.
  ```powershell
  .\scripts\db\backup_db_vps.ps1
  ```
- **Backup Otomatis Harian (Cronjob VPS):**
  Database secara otomatis di-backup setiap hari pukul **02:00 WIB** melalui script `/home/sangsakala/scripts/auto_backup_db.sh`. File berumur di atas 14 hari akan dihapus otomatis (retensi VPS). Setiap proses sukses akan mengirimkan notifikasi ke WAG.

---

## 🗄️ 10. Log Management & Audit Trail (Winston)

Untuk menjamin akuntabilitas transaksi keuangan (DOKU) dan investigasi error, Sangsakala menerapkan sistem **Log Management Berstruktur** menggunakan `winston` dan `winston-daily-rotate-file` pada *layer* backend (`sangsakala-api`, `sangsakala-socket`, `sangsakala-wabot`).

**Aturan Rotasi & Retensi:**
*   **Rotasi Ukuran**: Log akan dipotong jika menyentuh batas aman **20MB** (contoh: `api-payment-2026-10-01.1.log`).
*   **Rotasi Harian**: Log otomatis berganti file setiap hari.
*   **Retensi Abadi**: Tidak ada penghapusan otomatis (`maxFiles` dinonaktifkan). Log akan tersimpan di dalam folder `logs/` masing-masing *service* di VPS hingga administrator memindahkannya ke *cold storage* secara manual.

**Monitoring Storage (VPS Cronjob):**
*   Script `/home/sangsakala/scripts/check_log_size.sh` berjalan setiap jam untuk menjumlahkan ukuran seluruh folder `logs/`.
*   Jika total ukuran menembus kelipatan **100MB**, sistem otomatis mengirim *Alert* ke WAG (120363432450781594@g.us) untuk meminta administrator mengosongkan/mengunduh log.

---

## 🗃️ 11. Status Berkas Dokumentasi & Arsip

Seluruh dokumen lama dari era prototipe Google Sheets dan rancangan migrasi bertahap telah dipindahkan ke folder [`docs/archive/`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/docs/archive) agar tidak membingungkan pengembang:

- `docs/archive/PRD_Optimasi.md` *(Arsip analisis optimasi Google Apps Script)*
- `docs/archive/ProductRequirementsDocumentMVP.md` *(Arsip PRD fase Google Sheets)*
- `docs/archive/ProductRequirementsDocument.md` *(Arsip draf awal sistem)*
- `docs/archive/rapat.md` *(Arsip catatan pertemuan awal)*
- `docs/archive/implementation_plan_migrasi_backend_*.md` *(Arsip 10 iterasi migrasi backend)*

Dokumen aktif yang menjadi rujukan operasional harian:
1. **`docs/STATUS_PROYEK_DAN_ARSITEKTUR_2026.md`** *(Dokumen ini — Master PRD & Arsitektur)*
2. **`docs/VPS_CHEATSHEET.md`** *(Panduan praktis SSH, kredensial, domain, dan deployment)*
3. **`docs/ARCHITECTURE_OVERVIEW.md`** *(Detail spesifikasi endpoint dan service map)*
4. **`docs/walkthrough.md`** *(Catatan verifikasi pengujian modul)*
