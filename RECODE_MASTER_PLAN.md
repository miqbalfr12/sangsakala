# 🏛️ SANGSAKALA ECOSYSTEM: RECODE & CLEAN ARCHITECTURE MASTER PLAN
> **Klasifikasi**: Enterprise Monorepo Rewrite & Domain Architecture Specification  
> **Tanggal Penyusunan**: Rabu, 11 November 2026 (WIB)  
> **Penyusun**: Principal Software Architect & Tech Lead Ekosistem Sangsakala (bersama Kang Iqbal)  
> **Status Dokumen**: 📋 MASTER BLUEPRINT & DE-FACTO DOMAIN SPECIFICATION (APPROVED FOR IMPLEMENTATION)  
> **Prinsip Utama**: *"Refactor by Extraction, NOT Reinvention"* — Zero Functional Regression  

---

## 📑 DAFTAR ISI EKSEKUTIF
1. [Executive Summary & Mandat Arsitektur](#1-executive-summary--mandat-arsitektur)
2. [Baseline Git Commit Snapshot & Pre-Implementation Gap Analysis Protocol](#2-baseline-git-commit-snapshot--pre-implementation-gap-analysis-protocol)
3. [Invarian Bisnis Mutlak & Aturan Hukum Turnamen (Unbreakable Domain Rules)](#3-invarian-bisnis-mutlak--aturan-hukum-turnamen-unbreakable-domain-rules)
4. [Daftar Logika Tersembunyi (Discovered Domain Invariants)](#4-daftar-logika-tersembunyi-discovered-domain-invariants)
5. [Arsitektur Target: Turborepo + Bun Workspaces Monorepo](#5-arsitektur-target-turborepo--bun-workspaces-monorepo)
6. [Spesifikasi Shared Packages (@sangsakala/*)](#6-spesifikasi-shared-packages-sangsakala)
7. [Blueprint Dekomposisi 7 Service Utama (Zero Regression)](#7-blueprint-dekomposisi-7-service-utama-zero-regression)
8. [Blueprint Perampingan 10 Berkas Monolitik Terbesar](#8-blueprint-perampingan-10-berkas-monolitik-terbesar)
9. [High-Concurrency, Performance, & Security Hardening](#9-high-concurrency-performance--security-hardening)
10. [Strategi Database PostgreSQL 16 & Drizzle ORM](#10-strategi-database-postgresql-16--drizzle-orm)
11. [Testing Strategy (Vitest Test Matrix)](#11-testing-strategy-vitest-test-matrix)
12. [Roadmap Eksekusi Bertahap & Zero-Downtime Cutover Plan](#12-roadmap-eksekusi-bertahap--zero-downtime-cutover-plan)
13. [Kesimpulan & Rekomendasi Tindak Lanjut](#13-kesimpulan--rekomendasi-tindak-lanjut)

---

## 1. Executive Summary & Mandat Arsitektur

### 1.1 Latar Belakang & Visi Recode
Ekosistem Sangsakala telah tumbuh dari sistem kompetisi panahan sederhana berbasis Google Sheets / GAS menjadi platform manajemen turnamen panahan tradisional (*Horsebow & Jemparingan*) dan keuangan multi-organisasi yang melayani ribuan atlet di tingkat regional maupun nasional (seperti *Indonesia Horsebow Competition / IHC 2026* dan *Scoring Day & Selekcab FESPATI Garut 2026*).

Meskipun sistem telah 100% beralih ke PostgreSQL 16 SSOT dan Bun runtime, evolusi bertahap selama puluhan turnamen menyisakan hutang teknis (*technical debt*) yang signifikan:
1. **Pemisahan 7 Repositori Terpisah (Multi-Repo Overhead)**: Duplikasi kode kalkulator skor, tipedata TypeScript yang tidak sinkron, dependensi pihak ketiga yang versinya saling bertabrakan, serta siklus rilis yang terfragmentasi.
2. **File Monolitik Raksasa**: Terdapat komponen UI dan route handler yang membengkak hingga **3.000 baris kode** dalam satu berkas tunggal, mencampurkan presentasi UI, otentikasi PIN, mutasi database, dan kalkulasi skor lokal.
3. **Logika Bisnis yang Tersembunyi (Implicit Domain Invariants)**: Puluhan penanganan kasus khusus lapangan (penanganan atlet BYE, toleransi salah ketik nama KTA, formula alokasi G-BT, lock ranking shootoff, kalkulasi umur pelajar) tersebar di berbagai layer kode tanpa dokumentasi terpusat.

### 1.2 Tujuan Utama Recode
- **Konsolidasi ke Turborepo Monorepo** dengan `bun workspaces` sebagai package manager dan build orchestrator tunggal.
- **Ekstraksi Engine Murni `@sangsakala/engine`**: Seluruh aturan skor polimorfik, keypad, dan tie-breaker diisolasi menjadi pustaka murni TypeScript tanpa dependensi (*zero-dependency*), dapat dijalankan di Bun, Node, browser, maupun worker. Mendukung 7 profil sasaran resmi (FESPATI, Jemparingan, Puta, Zhamby) dan profil kustom.
- **Modernisasi Framework Standar Enterprise**:
  - Backend API: **Hono.js v4** berjalan di atas **Bun Engine** (menggantikan controller heterogen).
  - Frontend Applications: **Next.js 16 (v16.4.5, React 19, Tailwind CSS v4)**.
  - Testing Engine: **Vitest** dengan target test coverage 100% untuk modul kalkulasi kompetisi.
- **Zero Functional Regression**: Menjaga 100% alur kerja panitia, wasit, runner, atlet, bendahara, dan penonton live score tanpa mengubah satu pun logika matematis yang sudah teruji di lapangan.

---

## 2. Baseline Git Commit Snapshot & Pre-Implementation Gap Analysis Protocol

> [!IMPORTANT]
> Master Plan ini disusun dan dimutakhirkan pada **Rabu, 11 November 2026 (WIB)** berdasarkan audit mendalam terhadap branch aktif dan commit HEAD di 7 repositori produksi (termasuk rilis FORMASPROV 2026).

### 2.1 Baseline Git Commit Snapshot

Berikut adalah matriks snapshot repositori resmi yang menjadi acuan mutlak dokumen ini:

| # | Repositori | Versi Saat Ini | Branch Aktif | Commit SHA-1 (HEAD) | Deskripsi Rilis Terakhir |
|:---:|:---|:---:|:---:|:---|:---|
| **1** | `sangsakala-api` | **v2.97.0** | `master` | `4f582601e8d9f30e90e3f7daec197cdf7b55598b` | `chore(release): v2.97.0 - feat(scoring): add ZHAMBY target face type and exhibition categories for FORMASPROV 2026` |
| **2** | `sangsakala-web` | **v2.38.8** | `main` | `7272b1e8005e0ead12eb5cb9bd1b9afaedb72dc9` | `chore(release): v2.38.8 - feat(event): separate registration actions and bank info for exhibition categories` |
| **3** | `score-viewer` | **v2.56.18** | `master` | `675b712de5addf1c15c99e5f1424fe963b0a16c7` | `chore(release): v2.56.18 - feat(scoring): support ZHAMBY target face and exhibition category badges` |
| **4** | `sangsakala-admin` | **v2.64.3** | `master` | `65b38203123e99aff14f6eb775a603163e7a82b9` | `chore(release): v2.64.3 - feat(settings): add event lock draft control and bypass token generator` |
| **5** | `sangsakala-socket` | **v2.11.8** | `master` | `4ac6cc8b14f3fab788220b7fad9cbcd02ab53f36` | `chore(release): v2.11.8 - fix(security): remove backdoor pin 082026, cleanup memory timers, and drop dead src files` |
| **6** | `sangsakala-finance` | **v2.4.1** | `master` | `3428f5e0f78404cb0033a3160ec7e015d51674dc` | `chore(release): v2.4.1 - fix(pwa): tactical pwa install banner with chamfer and light dark theme` |
| **7** | `sangsakala-wabot` | **v2.9.24** | `master` | `897c6389bf63362078426b32edcf4b9056ab1c4f` | `chore(release): v2.9.24 - fix(security): restrict exec to monitoring whitelist and sanitize file exfiltration paths` |

### 2.2 Pre-Implementation Gap Analysis Protocol (SOP Delta Audit)
Jika eksekusi recode dilakukan di kemudian hari (misalnya satu atau beberapa bulan ke depan), tim insinyur **WAJIB** menjalankan protokol audit delta perubahan berikut sebelum menulis satu baris kode migrasi pun:

#### Langkah 1: Pengecekan Delta Commit per Repositori
Jalankan perintah berikut untuk melihat seluruh commit yang masuk setelah baseline snapshot 11 November 2026:

```bash
# 1. API
cd /home/sangsakala/sangsakala-api
git fetch origin
git log --oneline --graph 987bdb51ea211c818a0efe9a2c4926f39e8872ac..HEAD

# 2. Web Portal
cd /home/sangsakala/sangsakala-web
git fetch origin
git log --oneline --graph 9688c948fe2b8ea29abdbb423ba0aa9ced0dfead..HEAD

# 3. Score Viewer
cd /home/sangsakala/score-viewer
git fetch origin
git log --oneline --graph dfc968d0acdf809a3e4b7f70abf8b5a9ad27b446..HEAD

# 4. Admin Command Center
cd /home/sangsakala/sangsakala-admin
git fetch origin
git log --oneline --graph 65b38203123e99aff14f6eb775a603163e7a82b9..HEAD

# 5. Socket Server
cd /home/sangsakala/sangsakala-socket
git fetch origin
git log --oneline --graph 4ac6cc8b14f3fab788220b7fad9cbcd02ab53f36..HEAD

# 6. Finance
cd /home/sangsakala/sangsakala-finance
git fetch origin
git log --oneline --graph 3428f5e0f78404cb0033a3160ec7e015d51674dc..HEAD

# 7. WhatsApp Bot
cd /home/sangsakala/sangsakala-wabot
git fetch origin
git log --oneline --graph 897c6389bf63362078426b32edcf4b9056ab1c4f..HEAD
```

#### Langkah 2: Inspeksi Statistik Perubahan File (Diff Stat)
Jika ditemukan commit baru di atas baseline, periksa file mana saja yang mengalami modifikasi:
```bash
git diff --stat 987bdb51ea211c818a0efe9a2c4926f39e8872ac..HEAD
```

#### Langkah 3: Skema Database Gap Inspection
Periksa apakah ada migrasi baru pada skema database:
```bash
git diff 987bdb51ea211c818a0efe9a2c4926f39e8872ac..HEAD -- src/db/schema.ts
```
Jika `src/db/schema.ts` mengalami penambahan kolom atau relasi baru, perbarui bab skema database pada master plan ini sebelum memulai migrasi Drizzle monorepo.

#### Langkah 4: Triage Perubahan Logika Bisnis
Jika ditemukan modifikasi pada berkas kritis seperti `src/lib/scoring.ts`, `src/lib/aduanAdvance.ts`, `src/lib/gbt.ts`, atau `src/lib/kta.ts`:
1. Buat catatan perubahan (*delta change note*).
2. Tambahkan unit test baru di Vitest yang mereplikasi perilaku commit baru tersebut.
3. Laporkan ke Kang Iqbal untuk otorisasi apakah logika baru tersebut dipertahankan atau merupakan perbaikan bug temporer.

---

## 3. Invarian Bisnis Mutlak & Aturan Hukum Turnamen (Unbreakable Domain Rules)

### 3.1 Aturan Skor Polimorfik & 7 Profil Sasaran Resmi
Sistem Sangsakala **TIDAK BOLEH** mengasumsikan aturan skor hanya untuk `RING_6`. Sistem telah mendukung secara polimorfik 7 profil target face yang memiliki validasi input, keypad, rentang skor, dan hierarki tie-breaker yang berbeda secara fundamental:

```
                                       [Target Face Profiles]
                                                 |
    +--------------+---------------+-------+-----+-------+---------------+---------------+---------------+
    |              |               |                     |               |               |               |
 [RING_6]       [RING_5]    [MEGA_MENDUNG]           [BANDULAN]      [RING_PUTA]      [PUTA]          [ZHAMBY]
 FESPATI Std   Tradisional   Jemparingan Mod        Jemparingan Trad   Ring Puta    Puta Statis     HBA / Atu Std
 1..6, (+)     1..5, (+)        1..10                   1..2            1..2          0..1            0..1 (M/1)
 (+) = 6 pts   (+) = 5 pts     Tanpa (+)              Tanpa (+)       Tanpa (+)     Tanpa (+)       Tanpa (+)
```

#### Rincian Aturan Matematis 7 Target Face:
1. **`RING_6` (FESPATI Standar Horsebow)**:
   - Nilai Sasaran: `1` s/d `6`.
   - Inner Bullseye (`+` / `X`): bernilai **6 poin** (masuk ke akumulasi total skor dan menambah hitungan `jmlPlus`).
   - *Invarian Kritis*: Input `+` **TIDAK BOLEH** menambah `jml6`. `jmlPlus` dan `jml6` adalah dua metrik pemecah seri yang terpisah.
   - **Hierarki Tie-Breaker**: Total Poin $\rightarrow$ Jml $(+)$ $\rightarrow$ Jml $6$ $\rightarrow$ Jml $5$ $\rightarrow$ Shoot-Off.
2. **`RING_5` (Tradisional 5 Ring)**:
   - Nilai Sasaran: `1` s/d `5`.
   - Inner Bullseye (`+` / `X`): bernilai **5 poin** (masuk ke akumulasi total skor dan menambah hitungan `jmlPlus`).
   - **Hierarki Tie-Breaker**: Total Poin $\rightarrow$ Jml $(+)$ $\rightarrow$ Jml $5$ $\rightarrow$ Jml $4$ $\rightarrow$ Shoot-Off.
3. **`MEGA_MENDUNG` (Jemparingan Mataraman Modern)**:
   - Nilai Sasaran: `1` s/d `10`.
   - Tanpa Inner Bullseye (`+` tidak berlaku; jika diinput diperlakukan sebagai angka `10`).
   - **Hierarki Tie-Breaker**: Total Poin $\rightarrow$ Jml $10$ $\rightarrow$ Jml $9$ $\rightarrow$ Jml $8$ $\rightarrow$ Jml $7$ $\rightarrow$ Jml $6$ $\rightarrow$ Shoot-Off.
4. **`BANDULAN` (Jemparingan Bandulan Tradisional / Molo)**:
   - Nilai Sasaran: `2` (Kepala / Merah) dan `1` (Badan / Putih), `M` / `0` (Meleset).
   - Tanpa Inner Bullseye (`+`).
   - **Hierarki Tie-Breaker**: Total Poin $\rightarrow$ Jml $2$ (Merah) $\rightarrow$ Jml $1$ (Putih) $\rightarrow$ Shoot-Off.
5. **`RING_PUTA` (Puta Lingkaran Ring)**:
   - Nilai Sasaran: `2` (Ring Dalam) dan `1` (Ring Luar), `M` / `0` (Miss).
   - Tanpa Inner Bullseye (`+`).
   - **Hierarki Tie-Breaker**: Total Poin $\rightarrow$ Jml $2$ $\rightarrow$ Jml $1$ $\rightarrow$ Shoot-Off.
6. **`PUTA` (Puta Tradisional Statis / Manuk-manukan)**:
   - Nilai Sasaran: `1` (Hit / Kena) dan `0` (Miss / Meleset).
   - **Hierarki Tie-Breaker**: Total Hit (Poin) $\rightarrow$ Shoot-Off.
7. **`ZHAMBY` (Horseback Archery / Zhamby Atu & Eksibisi)**:
   - Nilai Sasaran: `1` (Hit / Kena Sasaran) dan `M` / `0` (Miss / Meleset).
   - Tanpa Inner Bullseye (`+` otomatis dikonversi menjadi `1`).
   - Digunakan pada babak sasaran bergerak panahan berkuda (HBA) dan divisi eksibisi FORMASPROV / IHC.
   - **Hierarki Tie-Breaker**: Total Hit (Jml 1) $\rightarrow$ Shoot-Off (0 atau 1).

### 3.2 Alur Kompetisi & Kategori Resmi
1. **Urutan Kanonikal Kategori (Kanonikal Order)**:
   Seluruh tabel, dropdown, navigasi tab, dan live scoreboard wajib mematuhi urutan kanonikal berikut:
   $$\text{U-9 PA} \rightarrow \text{U-9 PI} \rightarrow \text{U-12 PA} \rightarrow \text{U-12 PI} \rightarrow \text{U-15 PA} \rightarrow \text{U-15 PI} \rightarrow \text{U-18 PA} \rightarrow \text{U-18 PI} \rightarrow \text{Dewasa PA} \rightarrow \text{Dewasa PI} \rightarrow \text{Jemparingan PA} \rightarrow \text{Jemparingan PI} \rightarrow \text{Official}$$
2. **Kategori Eksibisi (Exhibition Categories & Badging)**:
   - Kategori yang ditandai dengan flag `isExhibition: true` (seperti kategori eksibisi FORMASPROV / HBA) wajib menampilkan badge penanda `[EKSIBISI]` di score viewer HUD dan switcher kategori (`CategorySwitcher.tsx`).
   - Pendaftaran peserta untuk kategori eksibisi memiliki instruksi rekening tujuan dan alur verifikasi panitia tersendiri di portal publik (`EventRegistrationCard.tsx`).
3. **Tahapan Pertandingan Turnamen**:
   - **Kualifikasi**: Akumulasi seluruh rambahan resmi (umumnya 6 rambahan $\times$ 6 panah = 36 panah).
   - **Eliminasi**: Pemeringkatan 32/16/8 besar terbaik hasil kualifikasi.
   - **Aduan (Head-to-Head 1-on-1)**: Sistem gugur dengan bagan dinamis (Babak 1/16 $\rightarrow$ 1/8 $\rightarrow$ Perempat Final $\rightarrow$ Semifinal $\rightarrow$ Final Emas & Perebutan Juara 3).
   - **Podium**: Penetapan gelar resmi: Juara 1 (Emas), Juara 2 (Perak), Juara 3 (Perunggu), dan Peringkat 4.

### 3.3 Database & Runtime Mutlak
- **PostgreSQL 16 via Drizzle ORM**: 100% Single Source of Truth (SSOT). Dilarang keras menulis atau menyinkronkan data ke Google Apps Script (GAS) / Google Sheets. Seluruh tabel dan schema migration dikontrol secara deklaratif.
- **Bun Engine Runtime**: Server API, script migrasi, dan worker wajib berjalan secara native di atas Bun Engine demi kecepatan I/O dan eksekusi TypeScript tanpa kompilasi intermediate.

### 3.4 Isolasi Multi-Event & Host Sensing
- Aplikasi publik (`sangsakala-web`, `score-viewer`) wajib membaca HTTP header `host` dan mencocokkan domain/subdomain secara dinamis:
  - `indonesia-horsebow-competition-2026.sangsakala.com` $\rightarrow$ Event ID / Slug IHC 2026.
  - `scoring-day-selekcab-garut-2026.sangsakala.com` $\rightarrow$ Event ID / Slug Selekcab Garut 2026.
  - Fallback via URL query parameter: `?event=slug-event` untuk keperluan testing/QA.

### 3.5 Optimasi Kinerja High-Concurrency Lapangan
- **SingleFlight Deduplication**: Mencegah thundering herd pada database saat ratusan penonton me-refresh layar live score secara bersamaan.
- **Static File Direct Access Nginx**: File gambar scorecard (`/uploads/scorecards/`) dan etiket disajikan langsung oleh web server Nginx via direct zero-copy disk reading tanpa melewati process loop backend.
- **WebSocket Broadcast Debounce 300ms**: Event pembaruan skor dari meja entri data di-debounce selama 300ms di lapisan `sangsakala-socket` sebelum di-broadcast ke publik untuk menghindari flooding koneksi mobile.

---

## 4. Daftar Logika Tersembunyi (Discovered Domain Invariants)

> [!CAUTION]
> Bab ini adalah inventarisasi **logika bisnis de-facto** yang ditemukan di dalam kode sumber saat ini. Seluruh logika di bawah ini lahir dari evaluasi nyata di lapangan turnamen dan **DILARANG DIHAPUS ATAU DIUBAH CARA KERJANYA** selama recode.

### 🧩 4.1 Logika Alokasi G-BT (Gelombang, Bantalan, Target)
- **Lokasi Kode Sumber**: [`sangsakala-api/src/lib/gbt.ts:24-95`](file:///home/sangsakala/sangsakala-api/src/lib/gbt.ts#L24-L95)
- **Logika Lapangan**:
  1. *Perhitungan Slot*: Kapasitas per gelombang dihitung dengan rumus:
     $$\text{Kapasitas Gelombang} = \text{maxBantalan} \times \text{targetPerBantalan}$$
     Gelombang dihitung dari $\lfloor \text{index} / \text{Kapasitas} \rfloor + \text{startGelombang}$. Bantalan dihitung dari $\lfloor (\text{index} \bmod \text{Kapasitas}) / \text{targetPerBantalan} \rfloor + \text{startBantalan}$. Huruf target diambil dari urutan indeks `['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']`.
  2. *Preservasi Manual Override (`isGbtKualManual`)*: Jika panitia sudah menggeser atau menetapkan nomor G-BT peserta secara manual di dashboard admin, fungsi `autoPackCategoryGBT` **TIDAK BOLEH** menimpa slot tersebut. Slot manual dimasukkan ke dalam `occupiedSlots` (Set), dan algoritma auto-pack akan melompati nomor slot tersebut ke slot kosong berikutnya.
  3. *Official Non-Tanding Exemption*: Kategori official (`isOfficial === true` atau nama mengandung `"official"`) secara otomatis dikosongkan nomor bantalan tembaknya (`gbtKualLabel = "-"`, `gelombang = null`, `bantalan = null`, `target = null`).
  4. *Urutan Hak Antrean G-BT*: Alokasi G-BT didasarkan secara ketat pada urutan lunas pembayaran:
     `ORDER BY paymentSeq ASC, paymentVerifiedAt ASC, createdAt ASC, id ASC`.

### 🧩 4.2 Geometri Bagan Eliminasi & Rute Kenaikan (Bracket Advancement Feeder)
- **Lokasi Kode Sumber**: [`sangsakala-api/src/lib/aduanAdvance.ts:16-118`](file:///home/sangsakala/sangsakala-api/src/lib/aduanAdvance.ts#L16-L118)
- **Logika Lapangan**:
  1. *Ukuran Bagan Didukung*: Sistem mendukung bagan ukuran 2, 4, 8, 16, dan 32 atlet.
  2. *Rute Perebutan Juara 3 (Bronze Match)*: Pada babak Semifinal, atlet yang **kalah** tidak langsung tereliminasi dari sistem, melainkan otomatis dimasukkan ke dalam pertandingan Perebutan Juara 3 (Bronze Match):
     - Bagan 32: Kalah di M29 $\rightarrow$ Loser ke M31 Slot A; Kalah di M30 $\rightarrow$ Loser ke M31 Slot B. Pemenang melaju ke Final Emas (M32).
     - Bagan 16: Kalah di M13 $\rightarrow$ Loser ke M15 Slot A; Kalah di M14 $\rightarrow$ Loser ke M15 Slot B. Pemenang melaju ke Final Emas (M16).
     - Bagan 8: Kalah di M5 $\rightarrow$ Loser ke M7 Slot A; Kalah di M6 $\rightarrow$ Loser ke M7 Slot B. Pemenang melaju ke Final Emas (M8).
     - Bagan 4: Kalah di M1 $\rightarrow$ Loser ke M3 Slot A; Kalah di M2 $\rightarrow$ Loser ke M3 Slot B. Pemenang melaju ke Final Emas (M4).
  3. *Auto-Advance Transaksional*: Fungsi `autoAdvanceAduanBracket()` mengeksekusi mutasi slot di dalam transaksi database PostgreSQL (`txClient`) untuk menjamin konsistensi bagan saat banyak pertandingan selesai simultan.

### 🧩 4.3 Penyelesaian Awal & Kemenangan BYE (Early Finalize & Walkover)
- **Lokasi Kode Sumber**: [`sangsakala-api/src/services/aduanFinalizeService.ts:30-140`](file:///home/sangsakala/sangsakala-api/src/services/aduanFinalizeService.ts#L30-L140)
- **Logika Lapangan**:
  1. *Early Finalize*: Wasit/admin dapat mengesahkan pertandingan selesai sebelum seluruh rambahan maksimal selesai (misalnya saat skor sudah tidak terkejar atau lawan menyatakan mundur/WO).
  2. *Penanganan BYE (Tanpa Lawan)*: Jika salah satu atlet tidak memiliki lawan di babak pertama (karena kuota ganjil atau diskualifikasi), sistem otomatis menetapkan status `"DONE"`, `evalReason = "Menang BYE (Tanpa Lawan)"`, dan memajukan atlet yang ada ke babak berikutnya tanpa memerlukan input skor panah.
  3. *Lock Rambahan Final*: `finalizedRambahan` dicatat berdasarkan rambahan tertinggi yang telah dimainkan oleh kedua atlet (`Math.max(recA.maxRambahan, recB.maxRambahan)`).
  4. *Label Gelar Juara*: Pada babak pamungkas, fungsi `finalizeFinalRoundPodium()` secara otomatis menetapkan string gelar di tabel `participantCategories`:
     - Pemenang Final Emas: `"Juara 1 (Emas)"`
     - Yang kalah Final Emas: `"Juara 2 (Perak)"`
     - Pemenang Juara 3: `"Juara 3 (Perunggu)"`
     - Yang kalah Juara 3: `"Peringkat 4"`

### 🧩 4.4 Evaluasi Shoot-Off Lapangan & Kriteria Panah Terdekat (Penyelarasan Kanonikal Engine & UI)
- **Lokasi Kode Sumber**: [`sangsakala-api/src/routes/admin/shootoff.ts:70-170`](file:///home/sangsakala/sangsakala-api/src/routes/admin/shootoff.ts#L70-L170), [`sangsakala-api/src/lib/scoring.ts:380-430`](file:///home/sangsakala/sangsakala-api/src/lib/scoring.ts#L380-L430), [`packages/engine/src/tie-breaker/shootoff.ts`](file:///home/sangsakala/sangsakala/packages/engine/src/tie-breaker/shootoff.ts), [`sangsakala-admin/app/gbt/components/ShootoffModal.tsx`](file:///home/sangsakala/sangsakala-admin/app/gbt/components/ShootoffModal.tsx)
- **Logika Lapangan & Penyelarasan Sistem**:
  1. *Syarat Terjadinya Shoot-Off*: Shoot-off **HANYA** terjadi jika Total Poin DAN seluruh rincian panah pemecah seri (seperti `jmlPlus`, `jml6`, `jml5` pada `RING_6`, atau `jml2`, `jml1` pada `BANDULAN`) bernilai **identik sama**. Jika salah satu atlet unggul pada salah satu metrik anak panah, sistem **WAJIB** otomatis menetapkan pemenang/peringkat tanpa shoot-off.
  2. *Pembedaan Tiga Tahapan Shoot-Off*:
     - **Kualifikasi (Multi-Peserta)**: Format kompetisi akumulasi rambahan seluruh peserta. Jika terjadi seri mutlak pada peringkat tertentu (misal peringkat 9..12), seluruh atlet yang seri masuk ke dalam satu grup Shoot-Off multi-peserta (`tiedGroups`). Wasit menginput skor 1 panah masing-masing atlet, dan sistem secara otomatis mengurutkan peringkat definitif menggunakan fungsi engine `resolveTiedGroupRankings()`.
     - **Eliminasi (Multi-Peserta Cut-Off)**: Format kompetisi akumulasi rambahan sesi eliminasi (strukturnya sama persis dengan kualifikasi). Sering terjadi pada batas krusial kelolosan (misal perebutan tiket terakhir 16 besar atau 8 besar). Format Shoot-Off grup multi-peserta identik dengan kualifikasi dan disimpan ke tabel `rankings` dengan `tahap = "ELIMINASI"`.
     - **Aduan / Bracket (Head-to-Head 1 vs 1)**: Format bagan turnamen gugur (1/8 Final, 1/4 Final, Semifinal, Bronze Match, dan Final). Terjadi jika skor match seri (misal skor set 5-5 atau total skor identik). Shoot-off berupa duel 1 panah antara Atlet A vs Atlet B. Pemenang ditentukan oleh skor panah tertinggi, atau jika sama ditentukan oleh *Closest to Center* (`shootoffClosest: 'A' | 'B'`). Pemenang otomatis maju (*auto-advance*) ke babak aduan berikutnya di bagan.
  3. *Polimorfisme Nilai Panah Shoot-Off di 7 Target Face*:
     - Nilai dan opsi panah shoot-off **WAJIB POLIMORFIK** mengikuti tipe sasaran dan dilarang keras di-hardcode ke Ring 6:
       * **`RING_6`**: Opsi `0 (M)`, `1` s/d `6`, `+ (Center)`. Simbol `+` bernilai 6 poin dan memiliki prioritas pemecah seri di atas angka 6 biasa.
       * **`RING_5`**: Opsi `0 (M)`, `1` s/d `5`, `+ (Center)`. Simbol `+` bernilai 5 poin dan memiliki prioritas pemecah seri di atas angka 5 biasa.
       * **`MEGA_MENDUNG`**: Opsi `0 (M)`, `1` s/d `10`. Nilai tertinggi adalah 10 (tanpa simbol `+`).
       * **`BANDULAN`**: Opsi `0 (M)`, `1 (Putih)`, `2 (Merah)`.
       * **`RING_PUTA`**: Opsi `0 (M)`, `1 (Luar)`, `2 (Dalam)`.
       * **`PUTA`**: Opsi `0 (M)`, `1 (Kena)`.
       * **`ZHAMBY`**: Opsi `0 (M)`, `1`, `2`, `3`, `5`.
     - Nilai dikonversi secara kanonikal melalui `parseNumericShootoff(raw, targetFaceType)` di `@sangsakala/engine`.
  4. *Pembaruan Antarmuka Modal Admin (`apps/admin`)*:
     - Menggantikan *hack* lokal angka `100` (`parseVal`) di modal lama dengan fungsi kanonikal engine.
     - Pilihan dropdown input panah shoot-off otomatis beradaptasi sesuai `targetFaceType`.
     - Menyediakan fitur *Auto-Assign Ranks* instan saat skor atau centang *Closest to Center* diubah, namun **tetap mempertahankan tombol intervensi manual (Manual Rank Swap)** untuk wasit lapangan jika terjadi diskualifikasi atau keputusan dewan wasit juri.

### 🧩 4.5 Verifikasi KTA & Toleransi Fuzzy Nama Atlet
- **Lokasi Kode Sumber**: [`sangsakala-web/src/lib/kta.ts:40-140`](file:///home/sangsakala/sangsakala-web/src/lib/kta.ts#L40-L140), [`sangsakala-api/src/lib/kta-status.ts:1-60`](file:///home/sangsakala/sangsakala-api/src/lib/kta-status.ts#L1-L60)
- **Logika Lapangan**:
  1. *Toleransi Input Kosong / Strip*: Input KTA bernilai `"-"`, `"--"`, `"0"`, atau kosong tidak dianggap error, melainkan diklasifikasikan sebagai `"EMPTY_OR_DASH"`, peserta sah bertanding di kategori umum (Non-Selekcab).
  2. *Fuzzy Matching Singkatan Nama*: Nama atlet yang diinput diizinkan memiliki toleransi singkatan terhadap nama resmi di kartu KTA (misalnya "M. Farhan" vs "Muhammad Farhan"). Verifikasi menggunakan normalisasi lowercase, penghapusan karakter khusus, serta *bidirectional substring inclusion*:
     ```typescript
     const isNameMatch = normInput.includes(normMember) || normMember.includes(normInput);
     ```
  3. *Penanganan KTA Expired*: Atlet dengan status KTA kadaluarsa (*EXPIRED*) tetap diizinkan menyelesaikan pendaftaran dan bertanding di turnamen terbuka, namun sistem menandai `eligibleSelekcab = false` dan memunculkan badge peringatan agar mengurus perpanjangan ke pengcab.

### 🧩 4.6 Formula Harga & Biaya Bundle KTA Server-Side
- **Lokasi Kode Sumber**: [`sangsakala-web/src/app/actions/submitOrder.ts:65-115`](file:///home/sangsakala/sangsakala-web/src/app/actions/submitOrder.ts#L65-L115)
- **Logika Lapangan**:
  1. *Perhitungan Ulang Harga Server-Side*: Frontend client dilarang mempercayai nilai total tagihan yang dikirim oleh browser pengguna. Server Action menghitung ulang total harga secara independen:
     $$\text{Total Tagihan} = \sum \text{Harga Kategori Atlet} + \sum \text{Biaya Bundle KTA}$$
  2. *Matriks Biaya KTA*:
     - Pembuatan KTA Baru (`bundleType === "NEW"`): **Rp 125.000**
     - Perpanjangan KTA (`bundleType === "RENEWAL"`): **Rp 80.000**
  3. *Format ID Unik Peserta*: ID Peserta selalu diawali dengan prefix `P-` diikuti oleh 6 karakter alfanumerik acak huruf kapital: `P-XXXXXX` (misal: `P-7K9M2A`).

### 🧩 4.7 Validasi Keamanan Magic Bytes Upload File
- **Lokasi Kode Sumber**: [`sangsakala-api/src/lib/storage.ts:10-50`](file:///home/sangsakala/sangsakala-api/src/lib/storage.ts#L10-L50)
- **Logika Lapangan**:
  Sistem menolak ekstensi yang dikirim oleh nama file client dan menginspeksi *magic bytes* secara biner sebelum menyimpan ke disk:
  - **JPEG**: Bytes `[0xFF, 0xD8, 0xFF]` $\rightarrow$ Ekstensi `.jpg`
  - **PNG**: Bytes `[0x89, 0x50, 0x4E, 0x47]` $\rightarrow$ Ekstensi `.png`
  - **PDF**: Bytes `[0x25, 0x50, 0x44, 0x46]` (`%PDF-`) $\rightarrow$ Ekstensi `.pdf`
  - **WebP**: Bytes `[0x52, 0x49, 0x46, 0x46]` (`RIFF`) & `[0x57, 0x45, 0x42, 0x50]` (`WEBP`) $\rightarrow$ Ekstensi `.webp`
  - Batas ukuran mutlak: Maksimal **5 MB** (`5 * 1024 * 1024` bytes).
  - Nama file di-generate secara acak menggunakan UUID v4: `${crypto.randomUUID()}${safeExt}` untuk mencegah path traversal dan Stored XSS.

### 🧩 4.8 Distributed Mutex Lock pada Entri Skor
- **Lokasi Kode Sumber**: [`sangsakala-socket/server.js:50-130`](file:///home/sangsakala/sangsakala-socket/server.js#L50-L130)
- **Logika Lapangan**:
  - Untuk mencegah dua operator meja menginput lembar skor (*scorecard*) yang sama dalam waktu bersamaan, sistem menerapkan mekanisme lock atomik pada ID antrean (`queueId`).
  - Menggunakan Redis `SETNX` dengan auto-expire 120 detik. Jika Redis offline, sistem otomatis beralih (*graceful fallback*) ke `memLocks` (in-memory Map) dengan timeout `setTimeout` yang terlindungi dari pelepasan prematur (*anti-premature release guard*).

### 🛡️ 4.9 Logika Event Draft Lock & Token Cookie Bypass
- **Lokasi Kode Sumber**: [`score-viewer/app/components/EventLockOverlay.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/components/EventLockOverlay.tsx), [`sangsakala-api/src/routes/events/index.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/events/index.ts), [`sangsakala-admin/app/settings/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/settings/page.tsx)
- **Logika Lapangan**:
  1. *Proteksi Event Pra-Publikasi*: Event dengan status `draft` atau flag `isLocked: true` di database dilindungi secara ketat agar bagan eliminasi dan data peserta tidak bocor ke publik atau bot perayap (*search crawler*).
  2. *Overlay Kunci Taktis*: Pengunjung publik pada subdomain event akan dihalangi oleh modal `EventLockOverlay` yang meminta kode verifikasi bypass.
  3. *Tiga Mekanisme Bypass Sah*:
     - **Cookie Admin Panitia**: Memiliki cookie `sangsakala_admin_token` (panitia yang sudah login di domain induk `.sangsakala.com`).
     - **URL Query Parameter**: Akses link khusus dengan parameter `?bypass=<secret_token>`.
     - **Persistent Client Cookie**: Verifikasi kode bypass yang valid menyimpan cookie domain-wide `.sangsakala.com` bernama `event_bypass_${slug}` dengan masa aktif 7 hari (SameSite=Lax, Secure).

### 🎯 4.10 Logika Kategori Eksibisi & Isolasi Alur Registrasi
- **Lokasi Kode Sumber**: [`sangsakala-web/src/components/EventRegistrationCard.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-web/src/components/EventRegistrationCard.tsx), [`score-viewer/app/components/CategorySwitcher.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/components/CategorySwitcher.tsx), [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts)
- **Logika Lapangan**:
  1. *Badging Eksibisi di Scoreboard*: Pada switcher kategori di `score-viewer`, kategori dengan `isExhibition: true` menampilkan tag warna khusus `[EKSIBISI]` agar atlet dan penonton dapat membedakan divisi resmi kejurda/formasprov dengan nomor ekshibisi pengenalan.
  2. *Pemisahan Aksi Pendaftaran*: Di portal publik `sangsakala-web`, tombol pendaftaran untuk kategori eksibisi dipisahkan dari tombol pendaftaran kategori reguler untuk mencegah salah transfer biaya pendaftaran.
  3. *Instruksi Rekening Khusus*: Jika kategori eksibisi memiliki rekening atau PIC khusus, sistem merender nomor rekening bank panitia eksibisi secara terisolasi tanpa mencampurnya dengan rekening bendahara utama turnamen.

---

## 5. Arsitektur Target: Turborepo + Bun Workspaces Monorepo

### 5.1 Struktur Direktori Monorepo Terpadu
Struktur monorepo baru menyatukan 7 repositori terpisah menjadi satu kesatuan yang rapi di bawah workspace Bun, dilengkapi dengan sentralisasi script otomatisasi dan tata kelola governance AI yang terstandarisasi:

```
# [Di Luar Repository / Root Host]:
# /home/sangsakala/RECODE_MASTER_PLAN.md (Living Temporary Roadmap - Tersimpan di luar Git)

sangsakala/                                    # Root Repository Monorepo
├── .cursorrules                       # Rules AI Cursor IDE
├── .gitignore                         # Strict Guard: sangsakala.pem, db_backups/, logs/, archive/, .env*
├── AGENTS.md                          # Mandatory AI SOP & Directives (Gen-3 Canonical Governance)
├── CLAUDE.md                          # Claude Directives with clean relative links
├── ecosystem.config.cjs               # PM2 Process Orchestrator untuk 7 apps
├── turbo.json                         # Turborepo Pipeline Orchestrator
├── package.json                       # Bun Workspaces Root Config
├── bunfig.toml                        # Bun Runtime Configuration
├── README.md
├── .github/
│   └── workflows/
│       └── ci.yml                     # Vitest, Typecheck, & Linter otomatis (CI Quality Gate)
├── docs/                              # Dokumentasi Arsitektur Ekosistem Terpusat
│   ├── MASTER_ARCHITECTURE.md
│   ├── INTEGRATION_FLOW.md
│   ├── DATABASE_SCHEMA_MIGRATIONS.md
│   └── SEMANTIC_VERSIONING.md
├── scripts/                           # Sentralisasi Seluruh Script Otomatisasi
│   ├── local/                         # Script eksekusi dari laptop developer (Windows PowerShell & Batch)
│   │   ├── deploy.ps1                 # Deployment otomatis (Lokal -> GitHub -> VPS + WA Alert)
│   │   ├── version.ps1                # SemVer release & versioning helper di PowerShell
│   │   ├── start-local.bat            # Local development runner (Windows)
│   │   └── stop-local.bat             # Local dev termination (Windows)
│   └── vps/                           # Script pemeliharaan & cron di VPS Production (Linux Bash)
│       ├── version.sh                 # Versioning, git push & notify helper di VPS
│       ├── auto_backup_db.sh          # Cron daily backup PostgreSQL 16 (02:00 WIB + WA Alert)
│       └── check_log_size.sh          # Cron hourly log size storage monitor (+ WA Alert)
├── apps/
│   ├── api/                           # [Ex sangsakala-api] Hono.js on Bun Engine (Port VPS: 4000)
│   ├── web/                           # [Ex sangsakala-web] Next.js 16 Portal & Registrasi (Port VPS: 3003)
│   ├── viewer/                        # [Ex score-viewer] Next.js 16 Tactical HUD Live Score (Port VPS: 3005)
│   ├── admin/                         # [Ex sangsakala-admin] Next.js 16 Command Center (Port VPS: 4001)
│   ├── finance/                       # [Ex sangsakala-finance] Next.js 16 Keuangan & LPJ (Port VPS: 4002)
│   ├── socket/                        # [Ex sangsakala-socket] Bun Engine Realtime Server (Port VPS: 3002)
│   └── wabot/                         # [Ex sangsakala-wabot] WhatsApp Automation Gateway (Port: 3000)
├── packages/
│   ├── engine/                        # [Ex fespati-engine] Zero-dependency Pure TypeScript Scoring Engine (@sangsakala/engine)
│   │   ├── src/
│   │   │   ├── target-faces/          # 7 Polimorfik Strategy (Ring 6, Ring 5, Mega Mendung, Bandulan, Ring Puta, Puta, Zhamby)
│   │   │   ├── tie-breaker/           # Algoritma pemecah seri & evaluator shoot-off
│   │   │   ├── bracket/               # Geometri aduan 32, 16, 8, 4 & feeder placement
│   │   │   ├── gbt/                   # Slot calculator gelombang & bantalan
│   │   │   ├── categories/            # Canonical order & filter simulasi
│   │   │   └── index.ts
│   │   ├── tests/                     # 100% Vitest Unit Tests
│   │   └── package.json
│   ├── types/                         # Shared TypeScript Interfaces, Enums, DTOs & Drizzle Schema
│   │   ├── src/
│   │   │   ├── database/              # Drizzle ORM Schema SSOT (PostgreSQL 16)
│   │   │   ├── tournament.ts          # Tipe data event, target face, rambahan, ranking
│   │   │   ├── bracket.ts             # Tipe data match, slot, round
│   │   │   ├── finance.ts             # Tipe data 6-role RBAC, jurnal, akun
│   │   │   ├── socket-events.ts       # Kontrak event WebSocket
│   │   │   └── index.ts
│   │   └── package.json
│   ├── ui/                            # Shared Tactical HUD Components & Tailwind System
│   │   ├── src/
│   │   │   ├── components/            # TacticalOutline, ChamferButton, ScrambleText, Keypad
│   │   │   ├── styles/                # Tailwind v4 theme definitions
│   │   │   └── index.ts
│   │   └── package.json
│   ├── config-typescript/             # Shared tsconfig.json (base, next, node)
│   └── config-tailwind/               # Shared PostCSS & Tailwind configurations
└── README.md
```

#### 📊 Matriks Alokasi Port Resmi & Port Pengujian Dev 735X

Berdasarkan konfigurasi reverse proxy Nginx live di VPS (`/etc/nginx/sites-available/`) dan skrip start `package.json` produksi, port produksi tetap berjalan melayani turnamen. Untuk pengujian dev monorepo secara paralel (shadow testing) tanpa mematikan layanan live, dialokasikan blok port **`735X`**:

| # | Service / App | Direktori Monorepo | Port Produksi | Port Dev (735X) | Akses Langsung IP Dev | Subdomain Dev HTTPS (Nginx) | Runtime Engine |
|:---:|:---|:---|:---:|:---:|---|---|:---|
| **1** | `apps/api` | `apps/api` | **`4000`** | **`7350`** | `http://103.175.220.11:7350` | `https://dev-api.sangsakala.com` | Bun Engine (Hono) |
| **2** | `apps/viewer` | `apps/viewer` | **`3005`** | **`7351`** | `http://103.175.220.11:7351` | `https://dev-score.sangsakala.com` | Next.js 16 (Bun) |
| **3** | `apps/admin` | `apps/admin` | **`4001`** | **`7352`** | `http://103.175.220.11:7352` | `https://dev-admin.sangsakala.com` | Next.js 16 (Bun) |
| **4** | `apps/web` | `apps/web` | **`3003`** | **`7353`** | `http://103.175.220.11:7353` | `https://dev.sangsakala.com` | Next.js 16 (Bun) |
| **5** | `apps/socket` | `apps/socket` | **`3002`** | **`7354`** | `http://103.175.220.11:7354` | `https://dev-socket.sangsakala.com` | Bun Engine |
| **6** | `apps/finance` | `apps/finance` | **`4002`** | **`7355`** | `http://103.175.220.11:7355` | `https://dev-keuangan.sangsakala.com` | Next.js 16 (Bun) |
| **7** | `apps/wabot` | `apps/wabot` | **`3000`** | **`7356`** | `http://103.175.220.11:7356` | `https://dev-wabot.sangsakala.com` | Node.js (Puppeteer) |
| **8** | `sangsakala-proxy` | *(standalone VPS)* | **`3080`** | — | — | `proxy.sangsakala.com` $\rightarrow$ `localhost:3080` | Bun Engine |

> [!IMPORTANT]
> **Dual Mode Testing Policy**:
> 1. **Direct IP HTTP (`http://103.175.220.11:735X`)**: Untuk pengujian cepat backend REST API, curl, dan inspeksi JSON dari laptop/Postman.
> 2. **Subdomain Dev HTTPS via Nginx (`https://dev-*.sangsakala.com`)**: Menggunakan wildcard SSL resmi agar browser laptop/HP mengizinkan akses kamera (HTML5 QR scanner di halaman runner/data-entry) dan fitur PWA tanpa blokir keamanan browser.
> 3. **Zero Parity Difference Cutover**: Setelah seluruh pengujian di port 735X tuntas pada Sprint 8, cutover ke port produksi dilakukan mulus via switch Nginx tanpa downtime.

### 5.2 Konfigurasi Root Monorepo

#### `package.json` (Root):
```json
{
  "name": "sangsakala-monorepo",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev": "turbo run dev --parallel",
    "build": "turbo run build",
    "test": "turbo run test",
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck",
    "clean": "turbo run clean && bun --shell=bun rm -rf node_modules",
    "db:generate": "bun --filter @sangsakala/types run db:generate",
    "db:migrate": "bun --filter @sangsakala/api run db:migrate",
    "changeset": "changeset",
    "version-packages": "changeset version"
  },
  "devDependencies": {
    "@changesets/cli": "^2.28.1",
    "turbo": "^2.4.0",
    "typescript": "^5.8.0",
    "vitest": "^3.0.0"
  },
  "packageManager": "bun@1.4.4"
}
```

#### `turbo.json`:
```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"],
      "env": [
        "NEXT_PUBLIC_API_URL",
        "NEXT_PUBLIC_SOCKET_URL",
        "NEXT_PUBLIC_EVENT_SUBDOMAIN",
        "NEXT_PUBLIC_DOKU_IS_PRODUCTION",
        "NEXT_PUBLIC_FINANCE_API_URL"
      ]
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": []
    },
    "lint": {
      "outputs": []
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "outputs": []
    },
    "clean": {
      "cache": false
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

### 5.3 Strategi Semantic Versioning (SemVer) & Release Management via `@changesets/cli`

Mengadopsi standar industri monorepo modern (seperti yang digunakan Vercel, Supabase, dan tRPC), Sangsakala Monorepo menerapkan **Independent Versioning via `@changesets/cli`** dengan pembagian penomoran versi resmi:

#### 1. Lompatan ke Generasi Ketiga (`v3.0.0` Baseline untuk Aplikasi Inti)
Recode monorepo adalah perombakan arsitektur besar (*breaking architectural overhaul*). Sesuai kaidah SemVer 2.0.0, seluruh lini aplikasi eksisting dinaikkan versinya secara serentak ke **Major Version `v3.0.0`** menandai era **Sangsakala Gen-3 Clean Architecture**:
- `apps/api`: dari `v2.97.0` $\longrightarrow$ **`v3.0.0`**
- `apps/web`: dari `v2.38.8` $\longrightarrow$ **`v3.0.0`**
- `apps/viewer`: dari `v2.56.18` $\longrightarrow$ **`v3.0.0`**
- `apps/admin`: dari `v2.64.3` $\longrightarrow$ **`v3.0.0`**
- `apps/socket`: dari `v2.11.8` $\longrightarrow$ **`v3.0.0`**
- `apps/finance`: dari `v2.4.1` $\longrightarrow$ **`v3.0.0`**
- `apps/wabot`: dari `v2.9.24` $\longrightarrow$ **`v3.0.0`**

#### 2. Versi Awal untuk Shared Packages Baru (`v1.0.0` Baseline)
Seluruh paket shared core baru di bawah namespace `@sangsakala/*` memulai siklus rilisnya dari **`v1.0.0`**:
- `@sangsakala/engine`: **`v1.0.1`** (Diperbarui dari `fespati-engine` untuk universalitas sasaran)
- `@sangsakala/types`: **`v1.0.0`**
- `@sangsakala/database`: **`v1.0.0`**
- `@sangsakala/auth`: **`v1.0.0`**
- `@sangsakala/ui`: **`v1.0.0`**

#### 3. Keunggulan Operasional Lapangan:
1. **Isolasi Rilis Turnamen**: Perbaikan cepat pada styling keypad di `apps/viewer` (misal naik ke `v3.0.1`) **tidak memaksa** `apps/api` atau `apps/finance` ikut naik versi tanpa alasan.
2. **Efek Domino Otomatis (*Smart Cascading Dependency Graph*)**: Jika ada perubahan rumus tie-breaker pada `@sangsakala/engine` dari `v1.0.1` $\rightarrow$ `v1.0.2`, Changesets secara otomatis mendeteksi seluruh consumer (`api`, `viewer`, `admin`) dan menawarkan bump versi terkoordinasi.
3. **Format Git Tag Rilis**: Ditandai per-package secara independen, contoh:
   - `viewer@3.0.1`
   - `engine@1.0.1`

#### 4. Cara Kerja Independent SemVer & Alur Kerja Rilis AI (`deploy.ps1` / `version.ps1`):
- **Struktur Berkas Versi Terisolasi**:
  Setiap sub-proyek di dalam `apps/*` dan `packages/*` **mempertahankan berkas `package.json` dan `CHANGELOG.md` miliknya sendiri**:
  * `apps/api/package.json` $\rightarrow$ `"version": "3.0.0"` & `apps/api/CHANGELOG.md`
  * `apps/viewer/package.json` $\rightarrow$ `"version": "3.0.0"` & `apps/viewer/CHANGELOG.md`
  * `apps/admin/package.json` $\rightarrow$ `"version": "3.0.0"` & `apps/admin/CHANGELOG.md`
  * `packages/engine/package.json` $\rightarrow$ `"version": "1.0.1"` & `packages/engine/CHANGELOG.md`
- **Prinsip Independent Bumping**:
  Jika AI atau developer memperbaiki bug styling di `apps/viewer`, hanya versi `apps/viewer` yang dinaikkan (`v3.0.0` $\rightarrow$ `v3.0.1`), sedangkan `apps/api` dan `apps/finance` tetap di `v3.0.0`.
- **Format Git Tag Scoped**:
  Git tag dibuat dengan format namespace per-package: `viewer@3.0.1`, `api@3.0.1`, `engine@1.0.1`.
- **Wrapper Automasi Non-Interaktif untuk AI & Developer**:
  Developer dan Agen AI tetap menggunakan perintah baku yang sama tanpa perlu interaksi manual CLI:
  ```powershell
  # Alur rilis tetap menggunakan deploy.ps1 yang sudah familiar:
  .\deploy.ps1 viewer "fix(ui): border chamfer keypad" -Bump patch -Verification "Build lolos; visual rapi"
  ```
  *Skrip `deploy.ps1` / `version.ps1` secara otomatis*:
  1. Membaca versi saat ini di `apps/viewer/package.json` dan menaikkannya (patch/minor/major).
  2. Menyematkan entri log rilis ke `apps/viewer/CHANGELOG.md`.
  3. Menjalankan Git commit di root: `git commit -m "chore(release): viewer@3.0.1 - fix(ui): border chamfer keypad"`.
  4. Membuat tag scoped `git tag viewer@3.0.1`.
  5. Melakukan push ke GitHub, memicu remote selective build di VPS via `turbo run build --filter=@sangsakala/viewer`, dan reload PM2.
  6. Mengirimkan notifikasi laporan deploy terstandarisasi ke WhatsApp Group.

### 5.4 Catatan Kritis Eksekusi Monorepo (Pro-Tips Implementation Guards)

Pedoman mutlak yang wajib ditaati oleh tim pengembang saat Sprint eksekusi dimulai:

#### 1. Isolasi Penuh Environment Variables (`.env` Per-App Boundary)
- **Larangan Root `.env` Gabungan**: Dilarang keras membuat satu file `.env` raksasa di root workspace yang membagikan seluruh rahasia produksi. Hal ini melanggar *Principle of Least Privilege* dan membahayakan keamanan jika ada environment yang terekspos.
- **Isolasi Kredensial Per-Service (Matriks Otentik Hasil Audit)**:
  * **`apps/api`**:
    - Runtime & Database: `PORT=4000`, `DATABASE_URL`, `JWT_SECRET`, `REDIS_URL`, `DISABLE_REDIS`, `DISABLE_GAS`, `DISABLE_WABOT`
    - Otentikasi Meja & Socket: `MASTER_PIN`, `PIN_ABSEN`, `PIN_RUNNER`, `PIN_DATA_ENTRY`, `PIN_VALIDASI`, `QR_SECRET`, `SOCKET_URL`, `INTERNAL_SOCKET_URL`, `SOCKET_SECRET`
    - Payment Gateway DOKU: `DOKU_CLIENT_ID`, `DOKU_API_KEY`, `DOKU_SECRET_KEY`, `DOKU_IS_PRODUCTION`, `PUBLIC_API_URL`
    - Integrasi Notifikasi & Cache: `WABOT_URL`, `WABOT_API_KEY`, `WAG_KTA_NOTIFICATION`, `WEB_REVALIDATE_URL`, `REVALIDATION_SECRET`
    - Tarif KTA Server-Side: `KTA_PRICE_ACTIVATION`, `KTA_PRICE_RENEWAL`
  * **`apps/web`**:
    - Endpoint: `NEXT_PUBLIC_API_URL`, `SANGSAKALA_API_URL`, `INTERNAL_API_URL`, `NEXT_PUBLIC_SOCKET_URL`
    - Payment & Cache: `NEXT_PUBLIC_DOKU_IS_PRODUCTION`, `REVALIDATION_SECRET`, `NEXT_PUBLIC_SHOW_DEMO`
    - Integrasi: `URL_WABOT`, `WABOT_API_KEY`, `WAG_KTA_NOTIFICATION`, `GOOGLE_API_KEY`
  * **`apps/viewer`**:
    - Endpoint: `NEXT_PUBLIC_API_URL`, `SANGSAKALA_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, `INTERNAL_SOCKET_URL`
    - Otentikasi Petugas Meja: `MASTER_PIN`, `PIN_ABSEN`, `PIN_RUNNER`, `PIN_DATA_ENTRY`, `PIN_VALIDASI`
    - Routing & Mode: `NEXT_PUBLIC_EVENT_SUBDOMAIN`, `NEXT_PUBLIC_USE_NEW_BACKEND`, `NEXT_PUBLIC_SHOW_DEMO`
  * **`apps/admin`**:
    - Endpoint & Routing: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, `NEXT_PUBLIC_EVENT_SLUG`, `NEXT_PUBLIC_SCORE_VIEWER_URL`
  * **`apps/socket`**:
    - Runtime & Auth: `PORT=3002`, `SOCKET_SECRET`, `MASTER_PIN`, `JWT_SECRET`, `REDIS_URL`, `API_URL`
  * **`apps/finance`**:
    - `NEXT_PUBLIC_FINANCE_API_URL` *(Pure Next.js client SPA — terhubung ke sangsakala-api via Bearer JWT, tidak memiliki koneksi DB langsung)*
  * **`apps/wabot`**:
    - Runtime & Gateway: `PORT=3000` *(100% Identik: VPS Production & Local Dev)*, `WABOT_API_KEY`, `AI_API_KEY`, `AI_MODEL_NAME`
    - RBAC Whitelist: `WABOT_SUPERADMINS`, `WABOT_VIEWERS`, `WABOT_PUBLIC_GROUPS`, `WABOT_RESTRICTED_GROUPS`
    - CI Webhook: `GITHUB_NOTIF_TARGET`, `GITHUB_WEBHOOK_SECRET`
- **Turborepo Cache Integrity**: Pada `turbo.json`, deklarasikan env vars per-task secara spesifik (`env: ["NEXT_PUBLIC_API_URL", "NEXT_PUBLIC_DOKU_IS_PRODUCTION", ...]`) agar perubahan nilai pada satu service tidak membatalkan (*invalidate*) cache build aplikasi lainnya.

#### 2. Scoped Dependency Isolation untuk `whatsapp-web.js` / Puppeteer di `apps/wabot`
- **Penanganan Bobot Berat Binary Chromium**: `whatsapp-web.js` dan Puppeteer menarik dependensi native dan binary browser Chromium (~300MB s/d 500MB).
- **Strict Package Scoping**: Dependensi `whatsapp-web.js` / `puppeteer` **WAJIB di-scoped secara eksklusif hanya di `apps/wabot/package.json`**. Dilarang keras menaruh dependensi ini di root workspace `package.json` maupun di paket shared `packages/*`.
- **Manfaat**: Proses `bun install`, Docker caching, dan CI pipeline untuk 6 aplikasi lainnya (`api`, `web`, `viewer`, `admin`, `finance`, `socket`) tetap berjalan super kilat (hitungan detik), bersih dari instalasi library headless browser yang tidak dibutuhkan.

#### 3. Sentralisasi Script Otomatisasi (`scripts/local` & `scripts/vps`)
Seluruh script deployment dan maintenance yang sebelumnya tercecer di laptop dan server dikonsolidasikan ke dalam folder `scripts/`:
- **`scripts/local/` (Khusus Lingkungan Windows Laptop Developer)**:
  * `deploy.ps1`: Script orkestrasi deploy terpadu (auto-bump SemVer, commit, push, trigger build di VPS, dan kirim audit WhatsApp zero-emoji).
  * `version.ps1`: Helper SemVer mandiri untuk audit matriks versi lokal.
  * `start-local.bat` & `stop-local.bat`: Script batch Windows untuk start/stop seluruh server development secara simultan.
- **`scripts/vps/` (Khusus Lingkungan Linux Ubuntu VPS Production)**:
  * `version.sh`: Script rilis resmi di server VPS (version bump, CHANGELOG updater, Git push origin, dan dispatch notifikasi WhatsApp).
  * `auto_backup_db.sh`: Cron job backup harian PostgreSQL 16 (pukul 02:00 WIB), kompresi `.dump`, retensi 14 hari, dan integrasi alert WhatsApp.
  * `check_log_size.sh`: Cron job pemantau ukuran log per jam dengan threshold dinamis 100MB + WhatsApp warning.
- **Zero-Delay Direct Deployment Policy**: Seluruh proses deployment ke VPS **100% menggunakan script terpadu dari laptop (`deploy.ps1`)** atau jalur darurat VPS (`version.sh`). Sistem **DILARANG MENGGUNAKAN CD VIA GITHUB ACTIONS** untuk menghindari antrean runner cloud (*queue delay*) yang sering memakan waktu bermenit-menit. Dengan direct script, perbaikan darurat saat turnamen live langsung ter-deploy dalam hitungan detik!
- **Manfaat**: Seluruh otomatisasi ter-version control secara terpusat; setup server VPS baru atau laptop developer baru dapat selesai dalam hitungan menit.

#### 4. Strict Security Boundary via `.gitignore` Guard
Untuk menjaga keamanan infrastruktur VPS dan mematuhi regulasi privasi data atlet, berkas-berkas berikut **DILARANG KERAS DI-COMMIT KE GIT** dan wajib dilindungi oleh `.gitignore` di root monorepo:
```gitignore
# Security & Secret Keys (CRITICAL)
sangsakala.pem
*.pem
*.key
.env*
!.env.example

# Production Database Dumps & Backups (PII Data Protection)
db_backups/
*.dump
*.sql

# Runtime & Build Artifacts
logs/
*.log
.last_notified_log_size
.next/
dist/
node_modules/

# Permanently Archived Legacy Systems (Zero-GAS)
archive/
```

#### 5. Harmonisasi SOP AI & Governance Directives (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`)
Menyatukan seluruh standar operasional kecerdasan buatan dari repositori lama menjadi acuan kanonikal tunggal:
- **`AGENTS.md` (SSOT AI Directive)**: Mengintegrasikan Bab Identitas Developer Kang Iqbal (`62895396161325@c.us`), protokol media bot WhatsApp (`[KIRIM_GAMBAR: ...]`, `[KIRIM_FILE: ...]`), aturan mutlak 7 Target Face FESPATI & HBA (termasuk `BANDULAN` & `ZHAMBY`), dan larangan bypass deployment manual.
- **`CLAUDE.md`**: Membersihkan path hardcode Windows (`d:/Baelz/...`) menjadi relative markdown link (`./AGENTS.md`) agar portabel lintas platform, serta menyertakan target `finance`.
- **`.cursorrules`**: Menyematkan instruksi ringkas agar Cursor IDE mematuhi format changelog, aturan FESPATI, dan workflow `deploy.ps1`.

#### 6. Panduan Spesifik Lingkungan Windows Laptop & Guard Kompatibilitas
1. **Windows Developer Mode (Prasyarat Symlink Bun)**:
   Monorepo Turborepo + Bun Workspaces menghubungkan paket `@sangsakala/*` via symlink NTFS di dalam `node_modules/@sangsakala/`. Pengembang di laptop Windows **wajib mengaktifkan Windows Developer Mode** (`Settings > System > For developers`) agar Bun dapat membuat symlink tanpa hambatan permission UAC (`EPERM`).
2. **Kunci Line-Ending Script Bash VPS (`.gitattributes`)**:
   Karena Git Windows default menggunakan `core.autocrlf = true`, script Bash Linux di bawah `scripts/vps/*.sh` yang diedit di Windows berisiko terkonversi menjadi format CRLF (`\r\n`), yang akan memicu error `\r: command not found` di Ubuntu Linux. Wajib menyertakan `.gitattributes` di root monorepo:
   ```gitattributes
   *.sh text eol=lf
   *.ps1 text eol=crlf
   *.bat text eol=crlf
   ```
3. **Pencegahan Error Script Spasi Path (`bun run` vs `bunx`)**:
   Karena folder workspace Windows dapat memuat spasi (`Fespati Stuff`), pemanggilan ad-hoc via `bunx turbo` di Windows berpotensi melempar error `EBADF accessing temporary directory`. Seluruh runner di `package.json` wajib mengeksekusi binary lokal (`bun run turbo ...`) bukan `bunx`.
4. **Preservasi Dua Lapis Zero-Downtime Deployment**:
   - *Lapis Server*: Script deploy mem-backup folder `.next/static` ke `.next/static_prev` sebelum build dan me-restoranya berdampingan.
   - *Lapis Klien*: Komponen `ChunkErrorListener.tsx` (yang menangani `ChunkLoadError` saat hash aset berubah di tengah navigasi panitia/penonton) diangkat ke `@sangsakala/ui` dan dipasang di root layout seluruh frontend Next.js.

---

## 6. Spesifikasi Shared Packages (@sangsakala/*)

### 6.1 Package: `@sangsakala/engine`
Package ini merupakan inti paling sakral dalam ekosistem Sangsakala. Dirancang dengan prinsip **Zero Dependencies** murni TypeScript, sehingga dapat di-import oleh backend API (Hono/Bun), frontend web/viewer (Next.js client-side), maupun background worker. Mengakomodasi 7 target face panahan standar Indonesia & tradisional serta target kustom.

#### Polimorfisme Target Face Strategy:
```typescript
// packages/engine/src/target-faces/types.ts
export type TargetFaceType =
  | "RING_6"
  | "RING_5"
  | "MEGA_MENDUNG"
  | "RING_PUTA"
  | "BANDULAN"
  | "PUTA"
  | "ZHAMBY";

export interface ArrowResult {
  val: number;
  isPlus: boolean;
  jmlPlus: number;
  jml10: number;
  jml9: number;
  jml8: number;
  jml7: number;
  jml6: number;
  jml5: number;
  jml4: number;
  jml3: number;
  jml2: number;
  jml1: number;
}

export interface ITargetFaceStrategy {
  readonly type: TargetFaceType;
  readonly name: string;
  readonly maxArrowValue: number;
  readonly hasInnerBullseye: boolean;
  readonly defaultArrowsPerRambahan: number;

  parseArrow(arrow: string | number): ArrowResult;
  compareTieBreaker(a: ScoreRecordMetrics, b: ScoreRecordMetrics): number;
  getKeypadConfig(): KeypadButtonDef[];
  getTieBreakerColumns(): TieBreakerColumnDef[];
}
```

#### Contoh Implementasi Polimorfik: `Ring6Strategy` vs `MegaMendungStrategy`:
```typescript
// Ring 6: FESPATI Standard (Inner Bullseye = 6 poin, Tie-Breaker: Total -> (+) -> 6 -> 5)
export class Ring6Strategy implements ITargetFaceStrategy {
  readonly type = "RING_6";
  readonly name = "FESPATI Standar Ring 6";
  readonly maxArrowValue = 6;
  readonly hasInnerBullseye = true;
  readonly defaultArrowsPerRambahan = 6;

  parseArrow(raw: string | number): ArrowResult {
    const s = String(raw ?? "").trim().toUpperCase();
    if (!s || s === "M" || s === "0" || s === "-") return emptyArrowResult();
    if (s === "+" || s === "X") {
      return { ...emptyArrowResult(), val: 6, isPlus: true, jmlPlus: 1 };
    }
    const num = Math.min(parseInt(s, 10) || 0, 6);
    const res = { ...emptyArrowResult(), val: num };
    if (num === 6) res.jml6 = 1;
    else if (num === 5) res.jml5 = 1;
    else if (num === 4) res.jml4 = 1;
    else if (num === 3) res.jml3 = 1;
    else if (num === 2) res.jml2 = 1;
    else if (num === 1) res.jml1 = 1;
    return res;
  }

  compareTieBreaker(a: ScoreRecordMetrics, b: ScoreRecordMetrics): number {
    if (b.total !== a.total) return b.total - a.total;
    if (b.jmlPlus !== a.jmlPlus) return b.jmlPlus - a.jmlPlus;
    if (b.jml6 !== a.jml6) return b.jml6 - a.jml6;
    if (b.jml5 !== a.jml5) return b.jml5 - a.jml5;
    return 0; // Identik sama -> Memerlukan Shoot-Off
  }
}

// Mega Mendung: Jemparingan Modern (1..10, Tanpa (+), Tie-Breaker: Total -> 10 -> 9 -> 8 -> 7 -> 6)
export class MegaMendungStrategy implements ITargetFaceStrategy {
  readonly type = "MEGA_MENDUNG";
  readonly name = "Mega Mendung Jemparingan";
  readonly maxArrowValue = 10;
  readonly hasInnerBullseye = false;
  readonly defaultArrowsPerRambahan = 4;

  parseArrow(raw: string | number): ArrowResult {
    const s = String(raw ?? "").trim().toUpperCase();
    if (!s || s === "M" || s === "0" || s === "-") return emptyArrowResult();
    if (s === "+" || s === "X" || s === "10+") {
      return { ...emptyArrowResult(), val: 10, jml10: 1 };
    }
    const num = Math.min(parseInt(s, 10) || 0, 10);
    const res = { ...emptyArrowResult(), val: num };
    if (num === 10) res.jml10 = 1;
    else if (num === 9) res.jml9 = 1;
    else if (num === 8) res.jml8 = 1;
    else if (num === 7) res.jml7 = 1;
    else if (num === 6) res.jml6 = 1;
    else if (num === 5) res.jml5 = 1;
    else if (num === 4) res.jml4 = 1;
    else if (num === 3) res.jml3 = 1;
    else if (num === 2) res.jml2 = 1;
    else if (num === 1) res.jml1 = 1;
    return res;
  }

  compareTieBreaker(a: ScoreRecordMetrics, b: ScoreRecordMetrics): number {
    if (b.total !== a.total) return b.total - a.total;
    for (const n of [10, 9, 8, 7, 6]) {
      const diff = (b[`jml${n}`] || 0) - (a[`jml${n}`] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  }
}
```

### 6.2 Package: `@sangsakala/types`
Menjadi Single Source of Truth (SSOT) untuk seluruh kontrak data TypeScript:
- **Drizzle Database Schema**: Skema 30 tabel PostgreSQL (tabel kompetisi, tabel mail, dan tabel finansial).
- **Socket Contract Events**:
  - `livescore_updated`: Broadcast update klasemen live viewer.
  - `item_locked` / `item_unlocked`: Mutex lock antrean entri skor runner.
  - `bracket_updated`: Pembaruan bagan aduan 1v1.
  - `global_state_changed`: Sinkronisasi status rambahan/gelombang aktif.
- **Finance Models**: Definisi 6-Role RBAC (`platform_admin`, `org_admin`, `approver`, `treasurer`, `applicant`, `auditor`).

### 6.3 Package: `@sangsakala/ui`
Pustaka komponen visual dengan identitas **Tactical HUD / VALORANT Chamfer Aesthetic**:
- `TacticalOutline`: Chamfer SVG decorator border sudut tegas 45 derajat.
- `ScrambleText`: Animasi transisi teks huruf acak bergaya antarmuka taktis.
- `ScoreKeypad`: Keypad entri sentuh adaptif yang secara otomatis merender layout tombol sesuai tipe sasaran (`RING_6`, `RING_5`, `MEGA_MENDUNG`, `BANDULAN`, `RING_PUTA`, `PUTA`, `ZHAMBY`).
- `QRScannerModal`: Scanner kamera QR/Barcode scorecard terpadu berbasis HTML5 QR.

---

## 7. Blueprint Dekomposisi 7 Service Utama (Zero Regression)

### 7.1 `apps/api` (Hono.js di atas Bun Engine — Port VPS: 4000)
- **Framework**: Hono.js v4 + Bun Engine native server (Port VPS Production: `4000`).
- **Tanggung Jawab**:
  - RESTful API gateway untuk turnamen, pendaftaran, aduan, scoring, dan finance.
  - Subdomain Host Sensing Middleware (`c.req.header('host')` $\rightarrow$ set tenant context).
  - SingleFlight in-flight query deduplication pada route live score viewer.
  - In-memory viewer micro-cache (TTL 3 detik).
  - Validasi magic bytes upload file & direct filesystem storage.
  - **Koneksi Database Terisolasi**: Beroperasi di atas database terkloning baru `sangsakala_v3` (zero-downtime, database lama `sangsakala` aman 100%).
  - **Manajemen Shoot-Off Terpadu**:
    * `GET /admin/rankings/shootoffs/:categoryId`: Mendeteksi grup seri untuk Kualifikasi, Eliminasi (multi-peserta), dan match seri Aduan (1v1).
    * `POST /admin/rankings/shootoff`: Menyimpan hasil panah shoot-off polimorfik, mengunci peringkat definitif via `@sangsakala/engine`, dan memajukan pemenang aduan ke babak berikutnya di bagan.
- **Arsitektur Internal**:
  ```
  apps/api/src/
  ├── middleware/
  │   ├── tenantContext.ts     # Multi-event host resolver
  │   ├── authGuard.ts         # JWT + Master PIN validator
  │   └── rateLimiter.ts       # Anti-DDoS memory limiter
  ├── modules/
  │   ├── events/              # Manajemen tenant event
  │   ├── register/            # Pendaftaran atlet & KTA check
  │   ├── scoring/             # Input rambahan, tie-breaker, shoot-off polimorfik
  │   ├── aduan/               # Bracket generator, auto-advance, early finalize
  │   ├── gbt/                 # Alokasi gelombang & bantalan
  │   └── finance/             # 6-Role RBAC keuangan & jurnal
  └── index.ts
  ```

### 7.2 `apps/viewer` (Next.js 16 Live Score Viewer — Port: 3005)
- **Runtime**: Next.js 16 App Router (Port: `3005` via `next dev -p 3005` / `next start -p 3005`).
- **Tanggung Jawab**:
  - Layar publik live scoreboard dengan transisi tab cepat.
  - Halaman operasional runner (`/runner`): Upload foto scorecard lapangan.
  - Halaman operasional data-entry (`/data-entry`): Keypad input skor panah per rambahan dengan mutex locking via socket.
  - Halaman command center rambahan (`/controller`): Kontrol buka/tutup rambahan dan stage lock.
  - Halaman dashboard atlet (`/dashboard`): E-Ticket, jadwal bantalan, riwayat skor, dan unduh sertifikat PDF.
  - **Penyelarasan Polimorfik ScoreTable & HUD**:
    * Render badge skor dan kolom pemecah seri (*Tie-Breaker*) secara polimorfik mengikuti 7 tipe sasaran FESPATI (memperbaiki bug multirepo lama yang me-render fallback Ring 6 pada Bandulan/Zhamby).
    * Tampilan lencana Shoot-Off (`SO: 6*`, `SO: +`) pada baris peringkat atlet yang telah menyelesaikan shoot-off definitif.

### 7.3 `apps/admin` (Next.js 16 Command Center Panitia — Port: 4001)
- **Runtime**: Next.js 16 App Router (Port: `4001` via `next dev -p 4001` / `next start -p 4001`).
- **Tanggung Jawab**:
  - Manajemen peserta (`/participants`): Master data atlet, verifikasi pembayaran, edit biodata.
  - Lembar kategori (`/category-sheet`): Matriks perolehan panah seluruh peserta per rambahan dengan export Excel/CSV.
  - Manajemen G-BT (`/gbt`): Alokasi otomatis bantalan, minimap lapangan 50 bantalan, dan modal shoot-off.
  - Manajemen bagan aduan (`/bracket`): Visualisasi eliminasi bracket, aduan manual override, dan cetak bagan.
  - Audit & Rekap (`/recap`): Audit kelengkapan data pelajar (NISN/Wilayah), audit dewasa, deteksi free-pass.
  - Cetak massal (`/print`): Generator ID Card peserta/official dan sertifikat penghargaan.
  - **Modernisasi & Dekomposisi `ShootoffModal`**:
    * Pecah berkas raksasa 1.011 baris menjadi sub-komponen modular: `ShootoffGroupTable`, `ShootoffAduanCard`, `ShootoffPrintArea`.
    * Integrasikan `@sangsakala/engine` (`resolveTiedGroupRankings` & `parseNumericShootoff`) untuk kalkulasi otomatis tanpa hack angka `100`.
    * Pilihan opsi panah dinamis per sasaran + retensi tombol intervensi manual wasit (*Manual Rank Swap*).

### 7.4 `apps/web` (Next.js 16 Portal & Registrasi — Port: 3003)
- **Runtime**: Next.js 16 App Router (Port: `3003` via `next dev -p 3003` / `next start -p 3003`).
- **Tanggung Jawab**:
  - Landing page turnamen dengan countdown dan sponsor marquee.
  - Formulir registrasi multi-step (`/events/[slug]`): Pendaftaran individu & kontingen kolektif.
  - Verifikasi KTA FESPATI online real-time.
  - Integrasi pembayaran DOKU Payment Gateway & instruksi transfer bank manual.

### 7.5 `apps/socket` (Bun + Socket.io Server — Port: 3002)
- **Runtime**: Bun Engine / Node.js + Socket.io (Port: `3002`).
- **Tanggung Jawab**:
  - Gateway WebSocket terpusat untuk sinkronisasi state live turnamen.
  - Manajemen distributed mutex lock antrean skor (`item_lock` / `item_unlock`).
  - Debounce 300ms untuk event `livescore_updated`.
  - Autentikasi koneksi 5-lapis (`SOCKET_SECRET`, `MASTER_PIN`, JWT Admin HMAC-SHA256, Localhost IP, API Fallback).

### 7.6 `apps/finance` (Next.js 16 Finansial Organisasi — Port: 4002)
- **Runtime**: Next.js 16 App Router (Port: `4002` via `next dev -p 4002` / `next start -p 4002`).
- **Tanggung Jawab**:
  - Portal manajemen kas turnamen & pagu anggaran per divisi.
  - Alur otorisasi 3-step: Pengajuan Belanja (`applicant`) $\rightarrow$ Persetujuan (`approver` / Ketua Pelaksana) $\rightarrow$ Pencairan Ready to Pay (`treasurer` / Bendahara).
  - Buku jurnal umum double-entry & rekonsiliasi mutasi rekening bank.

### 7.7 `apps/wabot` (WhatsApp Automation Gateway — Port: 3000)
- **Runtime**: Node.js + Puppeteer Chrome (Port: `3000` via `PORT=3000`).
- **Tanggung Jawab**:
  - Pengiriman otomatis notifikasi pendaftaran & link tiket via WhatsApp.
  - Dispatch broadcast pertandingan resmi panitia (Panggilan atlet, buka/tutup masa sanggah, rilis klasemen).
  - Asisten AI panitia berbasis Google Gemini Flash untuk menjawab pertanyaan regulasi peserta.
  - Sesi persisten via Puppeteer LocalAuth dengan reconnect guard otomatis.

---

## 8. Blueprint Perampingan 10 Berkas Monolitik Terbesar

Berdasarkan audit codebase, berikut adalah rencana pemecahan 10 berkas monolitik terbesar menjadi komponen-komponen terpisah dengan batas maksimal **~200-250 baris per berkas**:

| # | Berkas Sumber Saat Ini | Baris | Target Baris | Rencana Dekomposisi Modular |
|:---:|:---|:---:|:---:|:---|
| **1** | `sangsakala-admin/app/category-sheet/page.tsx` | **3.002** | ~180 | Ekstraksi ke `CategorySheetToolbar`, `CategorySheetTable`, `ScoreValidationModal`, `AduanValidationModal`, serta custom hook `useCategorySheetData`. |
| **2** | `score-viewer/app/dashboard/_components/ParticipantDashboard.tsx` | **2.490** | ~160 | Pecah menjadi kartu terpisah: `ETicketCard`, `AthleteTimelineCard`, `ScoreRecapCard`, `CertificateCard`, dan `PaymentStatusCard`. |
| **3** | `sangsakala-admin/app/participants/page.tsx` | **2.385** | ~180 | Pecah menjadi `ParticipantsToolbar`, `ParticipantsTable`, `ParticipantAddModal`, `ParticipantEditModal`, dan `PaymentProofModal`. |
| **4** | `sangsakala-admin/app/queue/page.tsx` | **2.338** | ~200 | Pecah menjadi `QueueSidebar`, `ScorecardModal`, `AduanMatchModal`, `QueuePhotoModal`, dan `RankingsSection`. |
| **5** | `score-viewer/app/data-entry/page.tsx` | **1.960** | ~190 | Pisahkan `ScorecardViewer`, `RambahanScoreTable`, `ParticipantQueueSidebar`, dan `DataEntryHistoryModal`. |
| **6** | `sangsakala-admin/app/recap/page.tsx` | **1.918** | ~150 | Pecah menjadi `PelajarAuditSection`, `DewasaAuditSection`, `OfficialAuditSection`, `FreePassSection`, dan `SebaranSection`. |
| **7** | `sangsakala-admin/app/print/page.tsx` | **1.861** | ~170 | Pisahkan `PrintToolbar`, `EtiketView`, `CertificateView`, dan `ScoringSheetView`. |
| **8** | `score-viewer/app/validasi-pembayaran/page.tsx` | **1.829** | ~160 | Pisahkan `PendingQueueSection`, `LunasTableSection`, `BelumBayarSection`, dan `BuktiPembayaranModal`. |
| **9** | `sangsakala-api/src/routes/admin/gbt-aduan.ts` | **1.797** | ~220 | Pecah menjadi route terpisah: `routes/aduan/bracket.ts`, `routes/aduan/advance.ts`, dan `routes/aduan/finalize.ts`. |
| **10** | `sangsakala-web/src/components/registration/MultiStepForm.tsx` | **1.708** | ~180 | Pecah menjadi `Step1TypeSelection`, `Step2IdentityForm`, `Step3CollectiveRoster`, dan `Step4ReviewSummary`. |

---

## 9. High-Concurrency, Performance, & Security Hardening

### 9.1 SingleFlight Anti-Thundering Herd Pattern
Pada saat pertandingan sengit berlangsung, ratusan pengguna me-refresh halaman klasemen di detik yang sama. Tanpa proteksi, ini akan memicu *dogpiling* ratusan query agregat berat ke PostgreSQL.
`SingleFlight<T>` mengonsolidasikan seluruh request konkuren untuk kategori yang sama menjadi **1 eksekusi query tunggal**:

```typescript
// apps/api/src/lib/singleFlight.ts
export class SingleFlight<T> {
  private inFlight = new Map<string, Promise<T>>();

  async do(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = this.inFlight.get(key);
    if (existing) return existing;

    const promise = fn().finally(() => {
      this.inFlight.delete(key);
    });

    this.inFlight.set(key, promise);
    return promise;
  }
}
```

### 9.2 Arsitektur Akses File Statis Scorecard Zero-Copy (Nginx Direct)
- Foto scorecard yang di-upload oleh runner disimpan langsung di direktori `/home/sangsakala/sangsakala/uploads/scorecards/`.
- Nginx dikonfigurasi dengan direct alias `sendfile on;` sehingga request gambar tidak pernah membebani event loop Bun/Hono:
```nginx
location /uploads/ {
    alias /home/sangsakala/sangsakala/uploads/;
    expires 30d;
    add_header Cache-Control "public, immutable";
    add_header X-Content-Type-Options "nosniff";
    add_header Content-Security-Policy "default-src 'none'; img-src 'self'";
}
```

### 9.3 Security Hardening: CPU DoS & Brute Force Protection pada PIN Panitia
- **Masalah Saat Ini**: Loop verifikasi `bcrypt.compare` terhadap seluruh panitia memicu CPU 100% jika diserang request PIN acak.
- **Solusi Baru**:
  1. Pasang `rateLimiter` ketat (10 percobaan per IP per menit) pada seluruh endpoint autentikasi.
  2. Implementasikan in-memory hash caching:
     ```typescript
     // Compound cache key: SHA256(pin + role)
     const pinKey = crypto.createHash("sha256").update(`${pin}:${role}`).digest("hex");
     ```
  3. Wajibkan pencarian user langsung via ID/Username jika tersedia sebelum melakukan komparasi bcrypt.

---

## 10. Strategi Database PostgreSQL 16 & Drizzle ORM

### 10.1 Skema SSOT & Optimasi Indexing
Skema database Drizzle ditempatkan di `@sangsakala/types/src/database/schema.ts`. Seluruh tabel penting ditambahkan B-Tree index untuk menjamin waktu query $< 10\text{ ms}$ pada beban puluhan ribu baris:

```typescript
// Indeks krusial untuk performa query lapangan:
export const idxParticipantsEventOrder = index("idx_participants_event_order").on(
  participants.eventId,
  participants.orderId
);
export const idxParticipantsWhatsapp = index("idx_participants_whatsapp").on(
  participants.whatsapp
);
export const idxParticipantCatsEventStatus = index("idx_pcats_event_status").on(
  participantCategories.categoryId,
  participantCategories.paymentStatus
);
export const idxScoreRecordsQuery = index("idx_score_records_query").on(
  scoreRecords.categoryId,
  scoreRecords.participantId,
  scoreRecords.tahap
);
```

### 10.2 Migrasi Tanpa Downtime (Zero-Downtime Migration Policy)
- Setiap modifikasi skema database wajib melalui proses `drizzle-kit generate` untuk menghasilkan berkas SQL deklaratif di `packages/types/drizzle/`.
- Dilarang keras melakukan perintah `DROP COLUMN` pada jam turnamen berlangsung. Kolom lama yang tidak digunakan diberi tag `@deprecated` terlebih dahulu dan dihapus pada sprint pemeliharaan terpisah.

---

## 11. Testing Strategy (Vitest Test Matrix)

Kunci dari keberhasilan *Zero Functional Regression* adalah keberadaan test suite otomatis yang menyeluruh sebelum fase migrasi UI dimulai.

### 11.1 Matriks Uji Unit `@sangsakala/engine`
Vitest akan menguji 100% skenario ekstrem kalkulasi kompetisi:

| Test Suite | Kasus Uji Ekstrem | Ekspektasi Hasil |
|:---|:---|:---|
| **Ring 6 Scoring** | Input panah `['+', '6', '5', '4', 'M', '0']` | Total: `21`, JmlPlus: `1`, Jml6: `1`, Jml5: `1`. |
| **Ring 5 Scoring** | Input panah `['+', '5', '4', '3', '2', '1']` | Total: `20`, JmlPlus: `1`, Jml5: `1`, Jml4: `1`. Inner Bullseye bernilai 5. |
| **Mega Mendung Scoring** | Input panah `['10', '9', '8', '7']` | Total: `34`, Jml10: `1`, Jml9: `1`, Jml8: `1`, Jml7: `1`. |
| **Bandulan Scoring** | Input panah `['2', '2', '1', 'M']` | Total: `5`, Jml2: `2` (Merah), Jml1: `1` (Putih). |
| **Zhamby Scoring** | Input panah `['1', '1', 'M', '1']` | Total: `3`, Jml1: `3`. Inner Bullseye null. |
| **Zhamby Tie-Breaker** | Atlet A: Total 12, Jml1 12. Atlet B: Total 10, Jml1 10. | Atlet A Menang (Unggul Total Hit / Jml 1). |
| **Ring 6 Tie-Breaker** | Atlet A: Total 200, Plus 10, Enam 5. Atlet B: Total 200, Plus 9, Enam 8. | Atlet A Menang (Unggul Jml Inner Ten `+`). |
| **Aduan Feeder 16** | Match 13 (Semifinal 1) selesai. | Pemenang masuk Match 16 Slot A, Yang kalah masuk Match 15 Slot A (Juara 3). |
| **Aduan Feeder 32** | Match 29 (Semifinal 1) selesai. | Pemenang masuk Match 32 Slot A, Yang kalah masuk Match 31 Slot A (Juara 3). |
| **BYE Walkover** | Match hanya memiliki Atlet A (Slot B kosong). | Pemenang otomatis Atlet A, auto-advance ke babak berikutnya tanpa shoot-off. |
| **Canonical Sorting** | Array kategori tidak berurutan dicampur demo. | Demo disaring; urutan U9PA -> U9PI -> ... -> DWS Jemparing -> Official. |

---

## 12. Roadmap Eksekusi Bertahap & Zero-Downtime Cutover Plan

Eksekusi recode dibagi ke dalam 8 sprint terstruktur dengan prinsip pengujian berkelanjutan:

```
[Sprint 0] Monorepo Skeleton & Tooling Setup
    │
[Sprint 1] Ekstraksi Engine Murni (@sangsakala/engine) + 100% Vitest
    │
[Sprint 2] Ekstraksi Schema & Types (@sangsakala/types) + Drizzle Kit
    │
[Sprint 3] Rewrite apps/api (Hono.js + Bun Engine) & Parity Test vs Legacy API (Port Dev 7350)
    │
[Sprint 4] Rewrite apps/socket (Bun Engine + Redis Lock, Port Dev 7354)
    │
[Sprint 5] Modernisasi apps/viewer (Next.js 16 Tactical HUD Live Score, Port Dev 7351)
    │
[Sprint 6] Modernisasi apps/admin (Next.js 16 Command Center Modular, Port Dev 7352)
    │
[Sprint 7] Modernisasi apps/web, apps/finance & apps/wabot (Port Dev 7353, 7355, 7356)
    │
[Sprint 8] Shadow Run, Load Testing, Nginx Direct Cutover, & Go-Live
```

### 12.1 Tahapan Eksekusi Rinci

#### 🚀 SPRINT 0: Monorepo Skeleton & Tooling Setup (Hari 1-3)
- Inisialisasi root repository dengan Bun Workspaces dan Turborepo.
- Konfigurasi `turbo.json`, `tsconfig.base.json`, Biome / ESLint, dan Prettier.
- Setup skrip pre-commit hook untuk validasi format dan linting.
- **Sentralisasi Script Otomatisasi**: Konsolidasi seluruh skrip deployment dari laptop developer (`deploy.ps1`, `version.ps1`, batch runner) ke `scripts/local/` dan skrip server VPS (`version.sh`, cron backup `auto_backup_db.sh`, `check_log_size.sh`) ke `scripts/vps/`.
- **Harmonisasi AI Governance**: Satukan `AGENTS.md` kanonikal (menggabungkan protokol Kang Iqbal dari VPS dengan 6 Target Face FESPATI), bersihkan path Windows di `CLAUDE.md`, dan perbarui `.cursorrules`.
- **Setup Security Boundary**: Konfigurasi ketat `.gitignore` root untuk mencegah bocornya `sangsakala.pem`, database dump `db_backups/`, runtime `logs/`, dan folder `archive/`.

#### 🎯 SPRINT 1: Ekstraksi `@sangsakala/engine` & Test Parity (Hari 4-7)
- Pindahkan seluruh logika skor, keypad, tie-breaker, bracket feeder, dan kategori ke `packages/engine`.
- Buat unit test komprehensif menggunakan Vitest hingga mencapai test coverage 100%.
- *Kriteria Selesai*: Tidak ada satu pun rumus matematis atau tie-breaker yang meleset dari perilaku kode lama.

#### 🗄️ SPRINT 2: Ekstraksi `@sangsakala/types` & Skema Drizzle (Hari 8-10)
- Satukan seluruh definisi tabel PostgreSQL 16 ke dalam package `@sangsakala/types`.
- Ekspor model DTO dan kontrak WebSocket antar aplikasi.
- Verifikasi kompatibilitas tipe data terhadap database produksi yang ada.

#### ⚡ SPRINT 3: Rewrite `apps/api` (Hono.js di atas Bun Engine) (Hari 11-16)
- Bangun ulang route handler menggunakan Hono.js v4 di atas runtime native Bun.
- Pasang middleware tenant context host sensing, auth guard (JWT + PIN), dan rate limiting.
- **Isolasi Database & Zero Risk Production**:
  * Database produksi `sangsakala` dilindungi dan tetap melayani sistem lama 100%.
  * Buat database kloning baru `sangsakala_v3` via `createdb` dan `pg_dump | psql`.
  * Jalankan DDL pembersihan skema (drop kolom legacy `spreadsheet_id`, `gas_synced`, `gas_sync_error`, dan drop tabel `gas_sync_log`) hanya pada `sangsakala_v3`.
- **Integrasi Engine Shoot-Off Polimorfik**:
  * Sambungkan route `GET /admin/rankings/shootoffs/:categoryId` dan `POST /admin/rankings/shootoff` langsung ke `@sangsakala/engine`.
  * Tangani 2 skenario kanonikal: Shoot-off Multi-Peserta (`KUALIFIKASI` & `ELIMINASI`) via `resolveTiedGroupRankings()` dan Shoot-off Duel 1v1 (`ADUAN`) dengan pemenang definitif otomatis maju di bagan.
- Jalankan *Shadow Testing* di port dev **`7350`**: Replikasi request produksi ke API baru dan pastikan payload respons JSON 100% identik dengan API lama. Akses via `http://103.175.220.11:7350` dan `https://dev-api.sangsakala.com`.

#### 🔌 SPRINT 4: Rewrite `apps/socket` (Hari 17-19)
- Migrasikan `sangsakala-socket` ke `apps/socket` dengan Bun Engine native (Port dev: **`7354`**).
- Bersihkan legacy deadcode peninggalan GAS dan konsolidasikan debounce broadcast 300ms.
- Uji keandalan distributed mutex lock antrean skor dengan simulasi koneksi operator simultan.

#### 🏹 SPRINT 5: Modernisasi `apps/viewer` (Next.js 16) (Hari 20-25)
- Rekonstruksi Live Scoreboard, Runner Upload, dan Data-Entry Keypad menggunakan Next.js 16 App Router dan Tailwind CSS v4 (Port dev: **`7351`**).
- Integrasikan `@sangsakala/ui` untuk efek visual Tactical HUD Chamfer dan komponen adaptive `ScoreKeypad`.
- **Penyelarasan Polimorfik ScoreTable**:
  * Modifikasi perenderan kolom klasemen dan lencana pemecah seri agar dinamis mengikuti 7 target face (memperbaiki hardcoded Ring 6 badge pada Bandulan/Zhamby).
  * Tampilkan indikator status Shoot-Off definitif (`SO: 6*` atau `SO: +`) pada klasemen dan scorecard atlet.
- Uji coba responsivitas antarmuka di perangkat mobile runner lapangan via `https://dev-score.sangsakala.com`.

#### 🛡️ SPRINT 6: Modernisasi `apps/admin` (Next.js 16) (Hari 26-32)
- Dekomposisi 10 berkas raksasa di admin sesuai blueprint modularisasi (Port dev: **`7352`**).
- **Rombak Total & Dekomposisi `ShootoffModal.tsx`**:
  * Pecah berkas 1.011 baris menjadi 3 sub-komponen: `ShootoffGroupTable` (Kualifikasi & Eliminasi), `ShootoffAduanCard` (Bagan 1v1), dan `ShootoffPrintArea` (Formulir Berita Acara Cetak).
  * Hapus *hack* `parseVal` (angka 100), ganti dengan fungsi kanonikal `@sangsakala/engine` (`resolveTiedGroupRankings`).
  * Tampilkan dropdown panah shoot-off dinamis polimorfik per `targetFaceType`.
  * Auto-assign ranking definitif dengan tetap mempertahankan tombol manual swap rank wasit.
- Implementasikan virtual scrolling pada tabel peserta ribuan baris.
- Validasi fungsi cetak massal sertifikat dan ID card.

#### 🌐 SPRINT 7: Modernisasi `apps/web`, `apps/finance` & `apps/wabot` (Hari 33-38)
- Perbarui alur registrasi multi-step di web portal (`apps/web` port dev: **`7353`**).
- Hubungkan 6-role RBAC di portal finansial (`apps/finance` port dev: **`7355`**).
- Validasi gateway WhatsApp untuk pengiriman tiket dan pengumuman pertandingan (`apps/wabot` port dev: **`7356`**).

#### 🏁 SPRINT 8: Shadow Run, Load Testing & Cutover (Hari 39-42)
- Jalankan simulasi turnamen tiruan (*mock tournament test*) dari babak kualifikasi hingga podium juara.
- Uji beban (*stress test*) simulasi 2.000 concurrent user me-refresh live score viewer.
- Lakukan migrasi Nginx reverse proxy dari port dev 735X ke port produksi tanpa downtime.

### 12.2 Living Alignment Log (Matriks Penyelarasan Lintas Sprint & Aplikasi)
Setiap kali terjadi penyesuaian regulasi, perbaikan bug di shared packages, atau keputusan arsitektur baru saat diskusi bersama Kang Iqbal, dampaknya wajib dicatat di tabel matriks berikut sebelum sprint terkait dimulai:

| Tanggal | Area Penyesuaian | Asal Temuan | Dampak pada Shared Package | Dampak pada `apps/*` | Status Plan |
|:---|:---|:---|:---|:---|:---:|
| **11 Nov 2026** | **Universal Engine Rebranding (`@sangsakala/engine`)** | Usulan Arsitektur Kang Iqbal | Rename `packages/fespati-engine` $\rightarrow$ `packages/engine` (`@sangsakala/engine` v1.0.1) | Seluruh consumer (`api`, `ui`, `viewer`, `admin`) mengonsumsi engine universal Sangsakala. | ✅ Aligned |
| **11 Nov 2026** | **Shootoff Polimorfik Inner Ten (+)** | Review Sprint 1 & Diskusi Kang Iqbal | `@sangsakala/engine` bump v1.0.1 (`parseNumericShootoff` & `resolveTiedGroupRankings` dinamis per target face) | • `apps/api` (Sprint 3): Endpoint SO konsumsi engine.<br>• `apps/viewer` (Sprint 5): ScoreTable dinamis 7 sasaran.<br>• `apps/admin` (Sprint 6): Rombak modal SO tanpa hack 100. | ✅ Aligned |
| **11 Nov 2026** | **Shootoff Kualifikasi vs Eliminasi vs Aduan** | Diskusi Regulasi FESPATI bersama Kang Iqbal | Engine membedakan `GroupShootoffInput` (multi-peserta) vs `DuelShootoffInput` (1v1) | • `apps/api` (Sprint 3): Route SO dukung kedua payload.<br>• `apps/admin` (Sprint 6): Tab Kualifikasi & Eliminasi pakai grouped table, Tab Aduan pakai match cards. | ✅ Aligned |
| **11 Nov 2026** | **Alokasi Port Dev 735X & Dual Mode Testing** | Mandat Pengujian VPS Kang Iqbal | Konfigurasi port dev `7350` s/d `7356` | • Direct IP HTTP (`http://103.175.220.11:735X`) untuk curl/API.<br>• Nginx dev HTTPS (`https://dev-*.sangsakala.com`) untuk kamera QR/PWA. | ✅ Aligned |
| **11 Nov 2026** | **Isolasi Database & Zero Risk Production** | Mandat Keamanan DB Kang Iqbal | `@sangsakala/database` pointing ke env `DATABASE_URL` (nama db: `sangsakala_v3`) | • Database live `sangsakala` steril 100% tanpa disentuh.<br>• Kloning instan ke `sangsakala_v3` sebelum Sprint 3.<br>• Pembersihan skema GAS hanya di `sangsakala_v3`. | ✅ Aligned |

---

## 13. Kesimpulan & Rekomendasi Tindak Lanjut

Dokumen **RECODE MASTER PLAN** ini mendefinisikan peta jalan yang presisi, defensif, dan menyeluruh untuk merevolusi seluruh ekosistem Sangsakala menjadi arsitektur monorepo kelas enterprise.

Dengan mematuhi prinsip *"Refactor by Extraction, NOT Reinvention"*, mengunci baseline commit snapshot per **Rabu, 11 November 2026 (WIB)**, serta mengisolasi logika kompetisi ke dalam `@sangsakala/engine`, Kang Iqbal dan tim insinyur dijamin dapat melakukan recode secara percaya diri tanpa resiko regresi fungsional sedikit pun di lapangan turnamen.

Langkah berikutnya:
1. Kang Iqbal melakukan review dan menandatangani persetujuan dokumen ini.
2. Saat sprint eksekusi dimulai, jalankan *Pre-Implementation Gap Analysis Protocol* (SOP Bab 2.2) untuk mendeteksi delta perubahan git terbaru.
3. Mulai inisialisasi monorepo dari **Sprint 0** dan **Sprint 1**.

---
*Sangsakala Recode Master Plan — Disusun dengan integritas tinggi & dedikasi penuh untuk kemajuan panahan tradisional Nusantara.*
