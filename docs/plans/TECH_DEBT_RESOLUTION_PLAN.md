# 🛠️ TECH DEBT RESOLUTION PLAN

> **Status Dokumen**: Rencana Eksekusi Taktis  
> **Target**: Penyelesaian 5 Tech Debt Utama Ekosistem Sangsakala  
> **Tanggal**: 25 September 2026

Dokumen ini merangkum prioritas dan langkah eksekusi teknis untuk menyelesaikan celah arsitektur yang diidentifikasi pada `INTEGRATION_FLOW.md`.

---

## 🚦 1. Prioritas Eksekusi (Triage Matrix)

| Prioritas | Kode | Isu Tech Debt | Rasio Impact vs Effort | Justifikasi Prioritas |
|:---:|:---:|:---|:---|:---|
| **P1** (Kritis) | **A** | **WA Bot Fragility (Data Loss)** | **High Impact / Low Effort** | Jika WA Bot mati, registrasi gagal total dan data hilang. Ini blocker utama operasional dan merugikan calon peserta. Perbaikan relatif cepat (ubah sinkron menjadi asinkron). |
| **P2** (Tinggi) | **C** | **Keamanan Token Admin Lemah** | **High Impact / Medium Effort** | Celah keamanan (Security Vulnerability). Bypass JWT di middleware bisa memberikan akses tak sah ke data sensitif dan kontrol G-BT. |
| **P3** (Menengah) | **D** | **Race Condition Socket (RAM Lock)** | **Medium Impact / Medium Effort** | Mempengaruhi integritas data skor saat *peak load* (Hari H). Butuh infrastruktur tambahan (Redis) atau pengalihan lock ke PostgreSQL. |
| **P4** (Rendah) | **B** | **Offline KTA JSON Tidak Skalabel** | **Medium Impact / High Effort** | Menyulitkan panitia secara operasional (butuh rebuild/redeploy tiap ada anggota baru), tetapi tidak mengancam stabilitas sistem secara langsung. |
| **P5** (Rendah) | **E** | **Polusi Kode GAS (Legacy)** | **Low Impact / Low Effort** | Kode *bloat* (usang). Aman untuk dibiarkan sementara waktu karena fungsi tersebut adalah fallback, namun membersihkannya akan merapikan alur logika. |

---

## 📋 2. Langkah Implementasi Detail per Isu (Actionable Steps)

### P1 — [RESOLVED] Isu A: WA Bot Fragility (Mencegah Data Loss)
- **Target Repository**: `sangsakala-web`
- **Daftar File Terdampak**: `src/app/actions/submitOrder.ts`
- **Strategi Refactoring**:
  1. Balik urutan eksekusi: Lakukan `POST /register` ke `sangsakala-api` (PostgreSQL) **terlebih dahulu**.
  2. Bungkus pemanggilan `sangsakala-wabot` (`fetch` ke webhook WA) dalam blok `try-catch`.
  3. Jika WA bot gagal/timeout, tangkap error (di `catch`), log sebagai warning, tetapi **tetap kembalikan respons sukses (`{ success: true }`)** kepada peramban klien. Pendaftar tetap terdaftar di database, dan admin bisa mengirim ulang WA secara manual.
  4. (Opsional/Lanjutan) Kirim payload WA ke sistem Antrean/Background Job (misal: RabbitMQ/Redis Bull) jika tersedia.

### P2 — [RESOLVED] Isu C: Keamanan Token Admin (Verifikasi Signature JWT)
- **Target Repository**: `sangsakala-admin`, `sangsakala-api`
- **Daftar File Terdampak**: 
  - `sangsakala-admin/middleware.ts`
  - `sangsakala-api/src/routes/auth.ts` (menambahkan endpoint verifikasi)
- **Strategi Refactoring**:
  1. Buat endpoint baru di API: `GET /auth/verify` yang bertugas mendekripsi dan memvalidasi `signature` JWT.
  2. Modifikasi `middleware.ts` atau HOC (Higher-Order Component) di `sangsakala-admin`. Karena Edge Middleware Next.js tidak mendukung pustaka kriptografi Node.js standar, lakukan *fetch* ke `GET /auth/verify` dengan melampirkan cookie. Jika API merespons `401 Unauthorized`, hapus cookie dan paksa *redirect* ke `/login`.
  3. Pastikan setiap mutasi data (Server Actions) selalu melakukan *double-check authorization*.

### P3 — [RESOLVED] Isu D: Race Condition Socket (Eksternalisasi Mutex Lock)
- **Target Repository**: `sangsakala-socket`
- **Daftar File Terdampak**: File inisialisasi socket (misal: `index.js`, `server.ts`, atau direktori state manager).
- **Strategi Refactoring**:
  1. Ganti variabel RAM `activeLocks = {}` dengan implementasi Redis atau database.
  2. Integrasikan `ioredis` ke dalam `sangsakala-socket`.
  3. Saat menerima event `lock_item`, gunakan operasi atomik Redis: `SETNX lock:{queueId} {socketId_or_panitiaName}`. Berikan TTL (*Time-To-Live*, misal 5 menit) untuk mencegah *deadlock* jika ada klien putus secara tidak wajar tanpa mengirim event *disconnect*.
  4. Saat `unlock_item` atau `disconnect`, jalankan Redis `DEL lock:{queueId}`.

### P4 — Isu B: Offline KTA JSON (Migrasi ke Dinamis)
- **Target Repository**: `sangsakala-api`, `sangsakala-web`
- **Daftar File Terdampak**:
  - `sangsakala-api` (Buat skema DB baru & endpoint `GET /kta/:id`)
  - `sangsakala-web/src/lib/kta.ts`
  - `sangsakala-web/src/components/registration/KtaVerificationField.tsx`
- **Strategi Refactoring**:
  1. Buat tabel `fespati_members` di `sangsakala-api` (PostgreSQL) dan import data dari JSON lama.
  2. Di `sangsakala-web`, ubah fungsi `checkKta` menjadi asinkron (`async`).
  3. Pada komponen `KtaVerificationField.tsx`, ubah `useMemo` menjadi `useEffect` dengan logika *debounce* (misal 500ms setelah pengguna berhenti mengetik). Lakukan _fetch_ API ke backend.
  4. Terapkan state `isLoading` untuk memberi indikator *loading spinner* pada UI.

### P5 — [RESOLVED] Isu E: Polusi Kode GAS (Pembersihan Ekosistem)
- **Target Repository**: `sangsakala-web`, `score-viewer`, `sangsakala-api` (bila relevan)
- **Daftar File Terdampak**: 
  - `sangsakala-web/src/app/actions/submitOrder.ts`
  - `score-viewer/app/api/runner-upload/route.ts`, `score-viewer/app/api/input-score/route.ts`
- **Strategi Refactoring**:
  1. Hapus percabangan kode `if (apiFails) { fetch(SCORE_VIEWER_GAS_URL) }` secara keseluruhan.
  2. Hapus referensi variabel lingkungan (ENV) `URL_script_google`, `SCORE_VIEWER_GAS_URL`, dan `GOOGLE_API_KEY`.
  3. Jika API gagal, cukup *throw error* standar atau arahkan ke rute DLQ internal yang sudah menggunakan database relasional.

---

## 🛡️ 3. Mitigasi Risiko & Rollback Strategy

Perubahan arsitektur di atas berpotensi menimbulkan *breaking changes*. Berikut adalah strategi mitigasinya:

### Panduan Testing & Deployment Bertahap:
1. **Branching**: Dilarang memodifikasi langsung di branch `main` atau `master`. Buat branch per fitur: `fix/wa-bot-async`, `feat/redis-mutex`, dsb.
2. **Sequential Release**: Deploy perbaikan secara bertahap, urut sesuai prioritas (P1 -> P5).
3. **Pengujian P1 (WA Bot)**: Lakukan uji pendaftaran palsu (*mock registration*). Matikan servis `sangsakala-wabot` secara sengaja (*stop PM2*). Pastikan data tetap masuk ke PostgreSQL meski WA gagal terkirim.
4. **Pengujian P3 (Redis Mutex)**: Buka dua browser (*Incognito*). Lakukan klaim item secara bersamaan ke ID antrean yang sama dengan skrip otomatisator untuk menguji tabrakan (concurrency conflict).

### Rollback Strategy (Skenario Darurat):
- Jika terjadi kegagalan fatal pasca-deploy, gunakan eksekusi Rollback Git via PowerShell deployment:
  ```powershell
  # Contoh memutar balik sangsakala-web ke commit stabil sebelumnya
  cd sangsakala-web
  git reset --hard HEAD~1
  git push -f origin main
  cd ..
  .\deploy.ps1 web
  ```
- **Catatan P3**: Jika Redis mengalami malfungsi (down) saat lomba berjalan, kita harus menyediakan mekanisme *failover* sementara di memori lokal (*RAM fallback*) agar skoring lapangan tidak terhenti.
