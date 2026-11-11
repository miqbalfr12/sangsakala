# 🛡️ SANGSAKALA ECOSYSTEM: COMPREHENSIVE AUDIT, SECURITY HARDENING & ARCHITECTURAL REFACTORING MASTERPLAN
> **Dokumen Referensi**: `docs/audit-plan.md` (Konsolidasi Terpadu: Audit Teknis & Blueprint Refactoring)  
> **Klasifikasi**: Master Roadmap Pemeliharaan Arsitektur, Pengerasan Keamanan, & Ekspansi Ekosistem  
> **Penyusun**: AI Agent Antigravity & Tim Pengembang Sangsakala (Kang Iqbal)  
> **Status**: 📋 **PLANNING ONLY (Menunggu Instruksi Eksekusi Bertahap)**  
> **Baseline Ekosistem**: PostgreSQL 16 SSOT, Bun Runtime v1.3+, Next.js 14+ App Router, Socket.IO v4, Tailwind CSS  
> **Standar Tata Kelola**: [AGENTS.md](../AGENTS.md) • [MASTER_ARCHITECTURE.md](../MASTER_ARCHITECTURE.md) • [INTEGRATION_FLOW.md](../INTEGRATION_FLOW.md)

---

## 📑 DAFTAR ISI
1. [Executive Summary & Komparasi Audit](#1-executive-summary--komparasi-audit)
2. [Audit Celah Keamanan & Solusi Hardening (10 Temuan)](#2-audit-celah-keamanan--solusi-hardening-10-temuan)
3. [Audit Performa Database & Indeks Konkurensi](#3-audit-performa-database--indeks-konkurensi)
4. [Registry Dead Code & Sisa Artefak Usang (7 Komponen)](#4-registry-dead-code--sisa-artefak-usang-7-komponen)
5. [Blueprint Perampingan Top 10 Berkas Monolitik (> 1.000 Baris)](#5-blueprint-perampingan-top-10-berkas-monolitik--1000-baris)
6. [Arsitektur Masa Depan: Portal Multi-Role & Club Branding](#6-arsitektur-masa-depan-portal-multi-role--club-branding)
7. [Checklist Roadmap Eksekusi 6 Tahap](#7-checklist-roadmap-eksekusi-6-tahap)
8. [Quality Gate & Protokol Anti-Regresi (5 Target Faces SSOT)](#8-quality-gate--protokol-anti-regresi-5-target-faces-ssot)

---

## 1. Executive Summary & Komparasi Audit

Setelah tuntasnya implementasi seluruh pilar inti pasca-event Selekcab Garut 2026 (Fase 0 hingga Fase 6: Engine Scoring Universal 5 Target Face, Database Auto-Advance Bracket, Early Finalize Aduan, Re-Seeding Eliminasi, Anti-Data-Loss Runner, dan Verifikasi Live di VPS Production), langkah krusial berikutnya adalah **stabilisasi arsitektur internal** dan **penyiapan ekosistem klub**.

Penyatuan hasil audit independen dan blueprint sebelumnya menghasilkan konsolidasi 4 pilar fokus utama:
1. **Keamanan & Ketahanan Beban (Security & Concurrency)**: Menutup celah CPU Denial-of-Service akibat loop bcrypt PIN, membatasi event administratif Socket.IO, mencegah kebocoran data pribadi (IDOR/PII), serta sanitasi ketat upload berkas.
2. **Optimasi Basis Data**: Menambahkan indeks komposit PostgreSQL 16 pada tabel `participants` untuk mengeliminasi Sequential Scan pada query berulang.
3. **Pembersihan Kode Mati & Konsolidasi Library**: Menghilangkan halaman usang sinkronisasi Google Sheets (GAS), Dead Letter Queue yang tidak aktif, variabel `.env` usang, dan kalkulator skor duplikat.
4. **Dekomposisi Monolit Raksasa**: Memecah **10 berkas berukuran 1.000 hingga 3.003 baris** menjadi sub-komponen terisolasi dan reusable hooks.
5. **Ekspansi Fitur Baru**: Penyiapan skema entitas Klub Panahan, co-branding logo klub di Live Score & Podium, serta Portal Login Mandiri Atlet/Klub dengan format **Username + 6-Digit PIN**.

---

## 2. Audit Celah Keamanan & Solusi Hardening (10 Temuan)

```mermaid
flowchart TD
    subgraph Security_Hardening ["🛡️ Matriks 10 Celah Keamanan & Hardening"]
        direction TB
        C1["1. Socket.IO Admin Broadcast Unauthenticated (CRITICAL)"]
        C2["2. CPU DoS & Brute Force Bcrypt PIN Loop (CRITICAL)"]
        H1["3. Hardcoded Fallback Secrets pada Production (HIGH)"]
        H2["4. IDOR & Kebocoran Kontak Pribadi/PII Kolektif (HIGH)"]
        H3["5. Otentikasi Role (RBAC) Lemah di Input Skor (HIGH)"]
        H4["6. Bypass Ekstensi Upload & Risiko Stored XSS (HIGH)"]
        M1["7. Wildcard Query Multi-Event Leak pada Dashboard (MEDIUM)"]
        M2["8. Concurrency Collision pada Mutasi Skor Simultan (MEDIUM)"]
        M3["9. Memory Leak In-Memory Rate Limiter Web (MEDIUM)"]
        M4["10. Plain Base64 Auth Session Cookie Tampering (MEDIUM)"]
    end
```

---

### 🚨 2.1 [CRITICAL] Socket.IO Administrative Broadcast Unauthenticated
- **Lokasi Berkas**: [`sangsakala-socket/server.js:237-258`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-socket/server.js#L237-L258)
- **Kondisi Saat Ini**: Event socket administratif tingkat tinggi seperti `set_global_state`, `force_logout_all`, dan `send_push_notification` mendengarkan payload dari klien publik tanpa verifikasi token/secret.
  ```javascript
  socket.on("set_global_state", (payload) => {
    globalState = { ...globalState, ...payload };
    io.emit("global_state_changed", globalState);
  });
  socket.on("force_logout_all", () => {
    io.emit("force_logout");
  });
  ```
- **Dampak Risiko**: Penonton atau pihak luar dapat memancarkan event `force_logout_all` dari developer tools browser untuk memaksa logout seluruh admin/wasit di tengah jalannya kejuaraan.
- **Rekomendasi Remediasi**: Pasang middleware handshake auth atau wajibkan `auth.secret` / JWT bertanda tangan Admin pada payload sebelum memproses event administratif.

---

### 🚨 2.2 [CRITICAL] CPU Denial-of-Service & Brute Force pada PIN Authentication Loop
- **Lokasi Berkas**: [`sangsakala-api/src/lib/auth-helper.ts:57-72`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/lib/auth-helper.ts#L57-L72)
- **Kondisi Saat Ini**:
  ```typescript
  const panitiaList = await db.query.panitiaUsers.findMany({
    where: and(eq(panitiaUsers.status, "active")),
  });
  for (const p of panitiaList) {
    if (p.role === requiredRole || p.role === "master" || p.role === "admin") {
      const isMatch = await bcrypt.compare(pin, p.pinHash); // CPU HEAVY (80-100ms per user)
      if (isMatch) return { authorized: true, userName: p.name, role: p.role };
    }
  }
  ```
- **Dampak Risiko**: Operasi `bcrypt.compare` memakan waktu 80-100ms per iterasi. Jika terdapat 20 panitia dan penyerang mengirimkan 50 request/detik dengan PIN acak, CPU VPS langsung melonjak 100% (*CPU Exhaustion DoS*) dan event loop macet.
- **Rekomendasi Remediasi**:
  1. Pasang `rateLimiter` (maksimal 10 percobaan per menit per IP) pada seluruh route yang memanggil `verifyPanitiaAccess`.
  2. Implementasikan in-memory/Redis cache untuk compound key `${pinHash}:${role}`.
  3. Dorong transisi ke identifikasi spesifik (Username/ID) sehingga pencarian langsung mengarah ke `findFirst` dengan 1x evaluasi bcrypt.

---

### 🚨 2.3 [HIGH] Fallback Default Secrets pada Hardcoded Source Code
- **Lokasi Berkas**:
  - [`sangsakala-api/src/routes/auth.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/auth.ts): `MASTER_PIN = process.env.MASTER_PIN || "082026"`
  - [`sangsakala-socket/server.js`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-socket/server.js): `SOCKET_SECRET = process.env.SOCKET_SECRET || "SANGSAKALA_SECRET"`
  - [`sangsakala-wabot/src/index.js`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-wabot/src/index.js): `API_KEY = process.env.WABOT_API_KEY || "SANGSAKALA_RAHASIA_123"`
- **Dampak Risiko**: Jika environment variable terlepas saat deployment kontainer, sistem akan jatuh ke PIN default publik yang tercatat di repositori git publik/semi-privat.
- **Rekomendasi Remediasi**: Terapkan *Fail-Fast Guard* saat boot: `if (process.env.NODE_ENV === 'production' && !process.env.MASTER_PIN) throw new Error(...)`.

---

### 🚨 2.4 [HIGH] IDOR & Kebocoran Data Kontak Pribadi (PII) pada Dashboard Publik
- **Lokasi Berkas**: [`sangsakala-api/src/routes/register/dashboard.ts:105-115`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/register/dashboard.ts#L105-L115)
- **Kondisi Saat Ini**: Pemanggilan `POST /dashboard-data` menggunakan `uniqueId` satu atlet publik (misal nomor dada `P-TOA3PE`) otomatis mengembalikan seluruh anggota rombongan order kolektif lengkap dengan nomor WhatsApp, email, dan NISN.
- **Dampak Risiko**: Penonton di lapangan dapat memanen data pribadi (*Data Harvesting*) seluruh kontingen sekolah/klub hanya bermodalkan nomor peserta yang terlihat di bantalan.
- **Rekomendasi Remediasi**:
  1. Jika dicari via `uniqueId` publik, **hanya kembalikan profil atlet yang bersangkutan**.
  2. Lakukan masking pada data sensitif (`0813****8700`, NISN tersamar) kecuali pemohon menyertakan token koordinator terverifikasi.

---

### 🚨 2.5 [HIGH] Otentikasi Role (RBAC) Tidak Lengkap pada Endpoint Input Skor
- **Lokasi Berkas**: [`sangsakala-api/src/routes/scores/input.ts:346-353`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/scores/input.ts#L346-L353)
- **Kondisi Saat Ini**: Helper `verifyDataEntryAccess` hanya mengecek `if (decoded)` tanpa memeriksa `role`. Token pengguna umum atau peran lain yang valid secara kriptografis dapat lolos menginput nilai.
- **Rekomendasi Remediasi**: Wajibkan validasi eksplisit:
  ```typescript
  if (!decoded || !['ADMIN', 'SUPERADMIN', 'SCORER', 'WASIT'].includes(decoded.role)) {
    return c.json({ success: false, message: "Akses ditolak: Memerlukan hak wasit/scorer" }, 403);
  }
  ```

---

### 🚨 2.6 [HIGH] Sanitasi Ekstensi Upload & Risiko Stored XSS / File Execution
- **Lokasi Berkas**: [`sangsakala-api/src/lib/storage.ts:20-23`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/lib/storage.ts#L20-L23)
- **Kondisi Saat Ini**:
  ```typescript
  const ext = fileName.includes(".") ? "" : mimeType.includes("png") ? ".png" : ".jpg";
  const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_") + ext;
  ```
- **Dampak Risiko**: Jika file bernama `payload.html` atau `avatar.svg` diunggah, variabel `ext` kosong, dan berkas tersimpan apa adanya. Karena Nginx menyajikan `/uploads/` secara statis, file dapat dieksekusi browser untuk serangan Stored XSS.
- **Rekomendasi Remediasi**:
  1. Strict Whitelist: `Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf'])`.
  2. Beri nama file menggunakan UUID v4 acak (`${crypto.randomUUID()}${safeExt}`).
  3. Batasi ukuran maksimum 5 MB dan verifikasi *magic bytes* buffer (`FF D8 FF` / `89 50 4E 47`).
  4. Nginx hardening: Tambahkan `X-Content-Type-Options: nosniff` dan CSP pada blok `/uploads/`.

---

### 🚨 2.7 [MEDIUM] Wildcard Query Multi-Event Leak pada Endpoint Dashboard
- **Lokasi Berkas**: [`sangsakala-api/src/routes/register/dashboard.ts:57-59`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/register/dashboard.ts#L57-L59)
- **Kondisi Saat Ini**: Jika `eventSlug` atau `eventId` tidak disertakan (misal via direct curl tanpa header subdomain), query hanya menggunakan ID kondisi tanpa membatasi `eventId`.
- **Rekomendasi Remediasi**: Wajibkan resolusi `targetEvent`. Tolak dengan `400 Bad Request` jika turnamen tidak teridentifikasi. Dilarang melakukan query wildcard lintas event.

---

### 🚨 2.8 [MEDIUM] Concurrency Collision pada Mutasi Skor Simultan
- **Lokasi Berkas**: [`sangsakala-api/src/routes/scores/input.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/scores/input.ts)
- **Kondisi Saat Ini**: Jika meja runner dan admin category-sheet menginput rambahan atlet yang sama secara simultan dalam selisih milidetik, operasi `delete` lalu `insert` berisiko memicu konflik *unique constraint* `uq_participant_rambahan`.
- **Rekomendasi Remediasi**: Pasang PostgreSQL Row-Level Lock di awal transaksi:
  ```sql
  SELECT id FROM participants WHERE id = $1 FOR UPDATE;
  ```

---

### 🚨 2.9 [MEDIUM] Memory Leak pada In-Memory Rate Limiter Server Action
- **Lokasi Berkas**: [`sangsakala-web/src/app/actions/submitOrder.ts:8-34`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-web/src/app/actions/submitOrder.ts#L8-L34)
- **Kondisi Saat Ini**: Objek `rateLimitMap = new Map<string, { count: number; expiresAt: number }>()` tidak pernah membersihkan entri usang.
- **Rekomendasi Remediasi**: Tambahkan interval pembersihan otomatis setiap 10 menit atau gunakan LRU Cache dengan kapasitas terbatas.

---

### 🚨 2.10 [MEDIUM] Plain Base64 Auth Session Cookie Tampering
- **Lokasi Berkas**: [`score-viewer/app/lib/auth.ts:16-35`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/lib/auth.ts#L16-L35)
- **Kondisi Saat Ini**: Sesi wasit/admin disimpan dalam cookie `sangsakala_session` berformat Base64 polos tanpa signature kriptografi.
- **Rekomendasi Remediasi**: Terapkan HMAC-signed JWT cookie dengan atribut `HttpOnly`, `Secure`, dan `SameSite=Lax`.

---

## 3. Audit Performa Database & Indeks Konkurensi

Pada pengujian beban dan inspeksi skema di [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts), tabel `participants` yang menjadi pusat aktivitas live scoring saat ini belum memiliki indeks komposit pada kolom-kolom pencarian frekuensi tinggi:

### ⚡ DDL Indexing Wajib (PostgreSQL 16 SSOT):
```sql
-- Mengoptimalkan pencarian atlet per event dan per order kolektif (Dashboard & Admin Table)
CREATE INDEX IF NOT EXISTS idx_participants_event_order ON participants(event_id, order_id);

-- Mengoptimalkan pencarian autocomplete nama atlet per turnamen
CREATE INDEX IF NOT EXISTS idx_participants_event_name ON participants(event_id, name);

-- Mengoptimalkan lookup nomor WhatsApp untuk pengiriman notifikasi & login mandiri
CREATE INDEX IF NOT EXISTS idx_participants_whatsapp ON participants(whatsapp);

-- Mengoptimalkan lookup pencarian unik atlet (nomor dada)
CREATE INDEX IF NOT EXISTS idx_participants_unique_id ON participants(unique_id);
```

---

## 4. Registry Dead Code & Sisa Artefak Usang (7 Komponen)

```mermaid
flowchart LR
    DC["Pembersihan Kode Mati<br>& Sisa Transisi GAS"] --> D1["1. app/sync-log/page.tsx (175 lines)"]
    DC --> D2["2. routes/admin/sync.ts (78 lines)"]
    DC --> D3["3. server.js DLQ & dlq.json (60 lines)"]
    DC --> D4["4. Google Sheets CSV Fallback"]
    DC --> D5["5. Kolom Schema Spreadsheet Usang"]
    DC --> D6["6. SCORE_VIEWER_GAS_URL di .env"]
    DC --> D7["7. Duplikat Local Score Calculators"]
```

| ID | Lokasi Berkas | Estimasi Baris | Alasan & Tindakan Pembersihan |
|:---:|:---|:---:|:---|
| **DC-01** | [`sangsakala-admin/app/sync-log/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/sync-log/page.tsx) | 175 | Halaman GUI monitoring sinkronisasi Google Sheets. Sudah tidak ada di sidebar navigasi. **Tindakan: Hapus total berkas.** |
| **DC-02** | [`sangsakala-api/src/routes/admin/sync.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/admin/sync.ts) | 78 | Endpoint peninggalan yang saat ini hanya me-return HTTP 410 Gone. **Tindakan: Hapus berkas dan unmount dari router.** |
| **DC-03** | [`sangsakala-socket/server.js:432-485`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-socket/server.js#L432-L485) | ~60 | Mekanisme Dead Letter Queue lokal `dlq.json` & `/dlq` yang tidak terpakai sejak migrasi PostgreSQL 16. **Tindakan: Hapus.** |
| **DC-04** | [`score-viewer/app/lib/auth.ts:55-80`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/lib/auth.ts#L55-L80) | ~25 | Blok fallback otentikasi yang mencoba mem-fetch spreadsheet CSV Google Drive eksternal. **Tindakan: Hapus bersih.** |
| **DC-05** | [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts) | ~40 | Kolom usang: `spreadsheet_id`, `gas_synced`, `gas_sync_error`, dan tabel `gas_sync_log`. **Tindakan: Deprecate & drop kolom.** |
| **DC-06** | `sangsakala-api/.env` & `.env.example` | 2 | Variabel mati `SCORE_VIEWER_GAS_URL=https://script.google.com/...`. **Tindakan: Hapus dari seluruh env file.** |
| **DC-07** | `sangsakala-admin/app/category-sheet/page.tsx` & `queue/page.tsx` | ~80 | Fungsi kalkulator skor panah duplikat lokal. **Tindakan: Konsolidasi 100% ke `@/lib/targetFace.ts` & `@/lib/categoryOrder.ts`.** |

---

## 5. Blueprint Perampingan Top 10 Berkas Monolitik (> 1.000 Baris)

### 📊 Matriks Sasaran Modularisasi
| No | Berkas Monolit | Baris Saat Ini | Target Baris Utama | Pola Arsitektur Pemecahan |
|:---:|:---|:---:|:---:|:---|
| 1 | [`sangsakala-admin/app/category-sheet/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/category-sheet/page.tsx) | **3.003** | ~250 | Pecah menjadi 5 sub-komponen + 2 Custom Hooks di `_components/category-sheet/` |
| 2 | [`score-viewer/app/dashboard/_components/ParticipantDashboard.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/dashboard/_components/ParticipantDashboard.tsx) | **2.491** | ~200 | Pecah menjadi 4 kartu modular + 2 modal mandiri di `_components/participant/` |
| 3 | [`sangsakala-admin/app/participants/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/participants/page.tsx) | **2.386** | ~220 | Pecah menjadi Tabel Virtual, Toolbar Filter, dan 4 Modals Mandiri |
| 4 | [`sangsakala-admin/app/queue/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/queue/page.tsx) | **2.339** | ~220 | Pisahkan Modal Validasi Skor Runner, Scorecard Zoom Canvas, dan Sidebar Queue |
| 5 | [`score-viewer/app/data-entry/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/data-entry/page.tsx) | **1.961** | ~200 | Pisahkan Interactive Canvas Target, Adaptive Touch Keypad, dan Draft Persistence |
| 6 | [`sangsakala-admin/app/recap/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/recap/page.tsx) | **1.919** | ~180 | Pisahkan 4 Sub-Tabs (Peserta, Medali, Finansial, Free Pass) & Export Generator |
| 7 | [`sangsakala-admin/app/print/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/print/page.tsx) | **1.862** | ~180 | Pisahkan Template Cetak (ID Card, Scorecard, Sertifikat, SK Surat Keputusan) |
| 8 | [`score-viewer/app/validasi-pembayaran/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/validasi-pembayaran/page.tsx) | **1.830** | ~180 | Pisahkan Modal Bukti Transfer, Tabs Filter Pembayaran, dan Dialog Konfirmasi WA |
| 9 | [`sangsakala-api/src/routes/admin/gbt-aduan.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/admin/gbt-aduan.ts) | **1.798** | ~300 | Ekstraksi ke Domain Services (`aduanBracketService`, `aduanFinalizeService`, `aduanCertService`) |
| 10 | [`sangsakala-web/src/components/registration/MultiStepForm.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-web/src/components/registration/MultiStepForm.tsx) | **1.709** | ~180 | Pisahkan 4 Step Form Registrasi Terisolasi (Personal, Kategori, Dokumen, Pembayaran) |

---

### 🧩 5.1 Struktur Dekomposisi: `app/category-sheet/` (3.003 ➔ ~250 Baris)
```
sangsakala-admin/app/category-sheet/
├── page.tsx                           # Controller & Router State (~250 baris)
├── hooks/
│   ├── useCategorySheetData.ts        # Data fetching kategori, atlet, & sinkronisasi socket
│   └── useScoreInputValidation.ts     # Logika validasi panah, adaptasi target face, & kalkulasi total
└── _components/
    ├── CategorySheetToolbar.tsx       # Selector kategori, tombol export excel, filter tab
    ├── QualificationTab.tsx           # Tabel matriks skor kualifikasi & visualisasi tie-breaker
    ├── EliminationTab.tsx             # Tabel skor eliminasi & seleksi atlet lolos bagan
    ├── AduanBracketView.tsx           # Bagan pertandingan 1v1 aduan interaktif
    ├── ScoreEditModal.tsx             # Modal keypad sentuh adaptif untuk koreksi panah
    └── AduanMatchEditModal.tsx        # Modal lembar skor 1v1 aduan atlet A & B
```

---

### 🧩 5.2 Struktur Dekomposisi: `app/participants/` (2.386 ➔ ~220 Baris)
```
sangsakala-admin/app/participants/
├── page.tsx                           # Orchestrator (~220 baris)
├── hooks/
│   └── useParticipantsData.ts         # Filter, sorting, pagination, & server mutation
└── _components/
    ├── ParticipantsFilterBar.tsx      # Pencarian cepat, filter kategori, status bayar
    ├── ParticipantsTable.tsx          # Tabel atlet dengan indikator verifikasi & status KTA
    ├── AddParticipantModal.tsx        # Form pendaftaran manual atlet baru
    ├── EditParticipantModal.tsx       # Form edit biodata, kategori, & nomor bantalan
    ├── PaymentVerificationModal.tsx   # Modal preview bukti transfer & validasi manual
    └── BulkTargetAssignModal.tsx      # Modal penataan nomor target/bantalan massal
```

---

### 🧩 5.3 Struktur Dekomposisi: `score-viewer/app/data-entry/` (1.961 ➔ ~200 Baris)
```
score-viewer/app/data-entry/
├── page.tsx                           # Main Data Entry Controller (~200 baris)
└── _components/
    ├── TargetCanvas.tsx               # Canvas manipulasi visual sasaran (pan, zoom, rotate, pin plot)
    ├── AdaptiveKeypad.tsx             # Keypad sentuh dinamis (Ring 6, Ring 5, Mega Mendung, Ring Puta, Puta)
    ├── ParticipantSelector.tsx        # Drawer pencarian atlet & pemilihan nomor bantalan
    ├── ScoreDraftBanner.tsx           # Indikator penyimpanan draft lokal & pemulihan otomatis
    └── SubmissionQueueList.tsx        # Riwayat kartu skor yang baru dikirimkan wasit
```

---

### 🧩 5.4 Struktur Dekomposisi: `sangsakala-api/src/routes/admin/gbt-aduan.ts` (1.798 ➔ ~300 Baris)
```
sangsakala-api/src/
├── routes/admin/
│   └── gbt-aduan.ts                   # HTTP Controller murni: route, validasi Zod, JSON response (~300 baris)
└── services/
    ├── aduanBracketService.ts         # Algoritma penataan bagan, slot seeding, & re-seed dari eliminasi
    ├── aduanFinalizeService.ts        # Logika early finalize per match & penguncian podium final round
    └── aduanCertificateService.ts     # Generator sertifikat juara & isolasi sinkronisasi nomor surat
```

---

## 6. Arsitektur Masa Depan: Portal Multi-Role & Club Branding

Menjawab visi strategis untuk menghadirkan **kebanggaan klub di live score / podium** dan kemudahan login mandiri atlet serta ketua klub:

### 🏛️ 6.1 Skema Relasi Database Entitas Klub & Akun Mandiri (`sangsakala-api`)

```mermaid
erDiagram
    CLUBS ||--o{ CLUB_MEMBERS : memuat
    CLUBS ||--o{ PARTICIPANTS : menaungi
    USER_ACCOUNTS ||--o| CLUBS : mengelola
    USER_ACCOUNTS ||--o| PARTICIPANTS : dimiliki
    
    CLUBS {
        uuid id PK
        text name "Nama Resmi Klub / Sasana"
        text slug "slug-klub-fespati"
        text logo_url "URL logo HD transparan PNG"
        text leader_name "Nama Ketua Klub"
        text contact_wa "Nomor WhatsApp Resmi"
        text city "Kabupaten / Kota"
        text province "Provinsi"
        text sk_fespati "Nomor Surat Keputusan / KTA"
        timestamptz created_at
    }

    USER_ACCOUNTS {
        uuid id PK
        text username "No WA / ID Peserta / Username Unik"
        text pin_hash "Bcrypt Hash 6-Digit PIN"
        text role "athlete | club_admin | eo_admin | superadmin"
        uuid linked_club_id FK "Nullable (jika club_admin)"
        uuid linked_participant_id FK "Nullable (jika athlete)"
        boolean is_active "true"
        timestamptz last_login_at
    }
```

### 🛡️ 6.2 Titik Integrasi Visual Logo Klub di Frontend
1. **Live Score Table (`ScoreTable.tsx`)**:
   - Di samping nama kontingen/atlet, render avatar bundar logo klub (`w-5 h-5 object-contain rounded-full shadow-sm`).
2. **Podium Juara Live (`PodiumCard.tsx`)**:
   - Di kartu peraih medali Emas, Perak, dan Perunggu, sematkan logo klub dengan aksen border kemilau sesuai warna medali.
3. **Bagan Aduan 1v1 (`BracketMatch.tsx`)**:
   - Tampilkan badge mini logo klub di samping nama Atlet A dan Atlet B.
4. **E-Sertifikat & ID Card**:
   - Logo klub otomatis dicetak sebagai co-branding di sisi kanan atas sertifikat kejuaraan.

---

## 7. Checklist Roadmap Eksekusi 6 Tahap

```mermaid
flowchart LR
    T1["Tahap 1:<br>Security & Concurrency<br>Hardening"] --> T2["Tahap 2:<br>Database Indexing<br>& Performance"]
    T2 --> T3["Tahap 3:<br>Dead Code & Legacy<br>Debt Purge"]
    T3 --> T4["Tahap 4:<br>Backend API<br>Modularization"]
    T4 --> T5["Tahap 5:<br>Frontend Monolith<br>Decomposition"]
    T5 --> T6["Tahap 6:<br>Club Branding &<br>Multi-Role Portal"]
```

### 🔐 TAHAP 1: Security & Concurrency Hardening (Prioritas Tertinggi)
- [x] **Task S1.1**: Pasang otentikasi handshake & lindungi event broadcast administratif (`set_global_state`, `force_logout_all`, `send_push_notification`) di [`sangsakala-socket/server.js`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-socket/server.js).
- [x] **Task S1.2**: Pasang `rateLimiter` (10 req/min per IP) dan caching compound key `${pinHash}:${role}` pada loop verifikasi PIN [`sangsakala-api/src/lib/auth-helper.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/lib/auth-helper.ts) untuk mengeliminasi potensi CPU Denial-of-Service.
- [x] **Task S1.3**: Terapkan *Fail-Fast Startup Guard* tanpa default secret statis di `sangsakala-api`, `sangsakala-socket`, dan `sangsakala-wabot`.
- [x] **Task S1.4**: Sanitasi respons `POST /dashboard-data` di [`sangsakala-api/src/routes/register/dashboard.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/register/dashboard.ts) agar tidak membocorkan data kontak pribadi anggota order kolektif jika diakses publik via `uniqueId`.
- [x] **Task S1.5**: Terapkan RBAC ketat pada helper otentikasi input skor [`sangsakala-api/src/routes/scores/input.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/scores/input.ts) (hanya role kanonikal panitia: `master`, `admin`, `data-entry`, `runner_admin`).
- [x] **Task S1.6**: Amankan penanganan upload berkas di [`sangsakala-api/src/lib/storage.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/lib/storage.ts): generate nama via UUID v4, whitelist ekstensi ketat, validasi batas ukuran (5 MB), dan inspeksi buffer magic bytes.
- [x] **Task S1.7**: Wajibkan resolusi `targetEvent` di endpoint dashboard; tolak query wildcard lintas event tanpa identifikasi.
- [x] **Task S1.8**: Pasang Pesimistic Locking (`SELECT FOR UPDATE`) pada tabel `participants` dalam transaksi penyimpanan skor [`sangsakala-api/src/routes/scores/input.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/scores/input.ts) untuk mengeliminasi potensi race condition submission ganda.
- [x] **Task S1.9**: Tambahkan interval pruning berkala pada objek `rateLimitMap` di Server Action [`sangsakala-web/src/app/actions/submitOrder.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-web/src/app/actions/submitOrder.ts) guna mencegah kebocoran memori.
- [x] **Task S1.10**: Tingkatkan keamanan session cookie di [`score-viewer/app/lib/auth.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/lib/auth.ts) dari Base64 polos menjadi cookie bertanda tangan HMAC (*HttpOnly*).

---

### ⚡ TAHAP 2: Database Indexing & Performance Optimization
- [x] **Task DB2.1**: Buat indeks komposit `idx_participants_event_order` pada tabel `participants(event_id, order_id)`.
- [x] **Task DB2.2**: Buat indeks `idx_participants_event_name` pada tabel `participants(event_id, name)`.
- [x] **Task DB2.3**: Buat indeks `idx_participants_whatsapp` pada tabel `participants(whatsapp)`.
- [x] **Task DB2.4**: Sinkronisasi dokumentasi DDL di [`docs/DATABASE_SCHEMA_MIGRATIONS.md`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/docs/DATABASE_SCHEMA_MIGRATIONS.md).

---

### 🧹 TAHAP 3: Dead Code & Legacy Debt Purge
- [x] **Task D3.1**: Hapus berkas halaman usang monitoring sinkronisasi GAS [`sangsakala-admin/app/sync-log/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/sync-log/page.tsx) (175 baris).
- [x] **Task D3.2**: Hapus endpoint HTTP 410 usang [`sangsakala-api/src/routes/admin/sync.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/admin/sync.ts) (78 baris) dan cabut mounting route-nya di `src/index.ts`.
- [x] **Task D3.3**: Bersihkan mekanisme Dead Letter Queue lokal (`dlq.json` & `/dlq`) pada [`sangsakala-socket/server.js`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-socket/server.js).
- [x] **Task D3.4**: Hapus kode fetch CSV eksternal Google Drive pada [`score-viewer/app/api/verify-pin/route.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/api/verify-pin/route.ts).
- [x] **Task D3.5**: Hapus variabel mati `SCORE_VIEWER_GAS_URL` di `sangsakala-api/.env` dan `.env.example`.
- [x] **Task D3.6**: Bersihkan fungsi kalkulator skor lokal duplikat di `sangsakala-admin` dan konsolidasikan 100% ke `@/lib/targetFace.ts` & `@/lib/categoryOrder.ts`.
- [x] **Task D3.7**: Tandai deprecated sisa kolom spreadsheet pada Drizzle DB schema.

---

### ⚙️ TAHAP 4: Backend API Architecture Modularization (`sangsakala-api`)
- [x] **Task B4.1**: Ekstraksi service penataan bagan dan reseed babak aduan ke [`src/services/aduanBracketService.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/services/aduanBracketService.ts).
- [x] **Task B4.2**: Ekstraksi service early-finalize dan final-round podium lock ke [`src/services/aduanFinalizeService.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/services/aduanFinalizeService.ts).
- [x] **Task B4.3**: Ekstraksi service sinkronisasi nomor surat dan rilis sertifikat juara ke [`src/services/aduanCertificateService.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/services/aduanCertificateService.ts).
- [x] **Task B4.4**: Rampingkan controller [`sangsakala-api/src/routes/admin/gbt-aduan.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/admin/gbt-aduan.ts) dari 1.798 baris menjadi < 300 baris murni pengendali HTTP request/response.

---

### 🖥️ TAHAP 5: Frontend Monolith Decomposition (Top 10 Files)
- [x] **Task F5.1**: Dekomposisi [`app/category-sheet/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/category-sheet/page.tsx) (3.003 baris $\to$ 360 baris modular didukung 6 subkomponen).
- [x] **Task F5.2**: Dekomposisi [`score-viewer/app/dashboard/_components/ParticipantDashboard.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/dashboard/_components/ParticipantDashboard.tsx) (2.491 baris $\to$ 740 baris modular didukung 8 subkomponen).
- [x] **Task F5.3**: Dekomposisi [`app/participants/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/participants/page.tsx) (2.385 baris $\to$ 737 baris modular didukung 6 subkomponen).
- [x] **Task F5.4**: Dekomposisi [`app/queue/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/queue/page.tsx) (2.343 baris $\to$ 1.028 baris didukung 6 subkomponen).
- [x] **Task F5.5**: Dekomposisi [`score-viewer/app/data-entry/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/data-entry/page.tsx) (1.961 baris $\to$ 1.238 baris didukung 5 subkomponen).
- [x] **Task F5.6**: Dekomposisi [`app/recap/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/recap/page.tsx) (1.918 baris $\to$ 602 baris didukung 10 subkomponen).
- [x] **Task F5.7**: Dekomposisi [`app/print/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/print/page.tsx) (1.861 baris $\to$ 316 baris didukung 6 subkomponen).
- [x] **Task F5.8**: Dekomposisi [`score-viewer/app/validasi-pembayaran/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/validasi-pembayaran/page.tsx) (1.830 baris $\to$ 875 baris didukung 6 subkomponen).
- [x] **Task F5.9**: Dekomposisi [`sangsakala-web/src/components/registration/MultiStepForm.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-web/src/components/registration/MultiStepForm.tsx) (1.708 baris $\to$ 354 baris didukung 6 subkomponen).

---

### 🏛️ TAHAP 6: Implementasi Club Management & Logo Branding (Fitur Baru)
- [ ] **Task C6.1**: Migrasi Skema Drizzle: Tambah tabel `clubs` dan tabel `user_accounts` (Username + 6-digit PIN Bcrypt).
- [ ] **Task C6.2**: Endpoint CRUD Klub & Upload Logo HD transparan di `sangsakala-api`.
- [ ] **Task C6.3**: Render avatar logo klub pada tabel Live Score (`ScoreTable.tsx`) dan Bagan Aduan 1v1 (`BracketMatch.tsx`).
- [ ] **Task C6.4**: Render logo klub peraih medali dengan border kemilau pada kartu Podium Live (`PodiumCard.tsx`).
- [ ] **Task C6.5**: Cetak logo klub otomatis sebagai co-branding pada E-Sertifikat & ID Card peserta.
- [ ] **Task C6.6**: Portal Login Mandiri Atlet & Ketua Klub (Username + PIN) di `score-viewer` / `sangsakala-web`.

---

## 8. Quality Gate & Protokol Anti-Regresi (5 Target Faces SSOT)

Setiap tahapan eksekusi wajib melalui gerbang kendali mutu ketat sebelum di-deploy ke server produksi:

```mermaid
flowchart TD
    G1["1. Syntax & Linter Check<br>(tsc --noEmit & linter)"] --> G2["2. Unit Test Verification<br>(bun test di sangsakala-api)"]
    G2 --> G3["3. Next.js Production Build<br>(bun run build / npm run build)"]
    G3 --> G4["4. SemVer Bump & Changelog<br>(deploy.ps1 [target] -Bump [patch|minor])"]
    G4 --> G5["5. Live Post-Deploy Audit<br>(/health & /versions HTTP 200)"]
```

### 🎯 5 Hierarki Tie-Breaker Adaptif (Hukum Mutlak Sistem):
1. **`RING_6` (FESPATI Standar)**:
   $$\text{Total Poin} \;\longrightarrow\; \text{Jml } + \;\longrightarrow\; \text{Jml } 6 \;\longrightarrow\; \text{Jml } 5 \;\longrightarrow\; \text{Shootoff}$$
   *(Tanda `+` bernilai 6 poin dan memiliki prioritas pemecah seri nomor satu di atas angka 6 biasa)*
2. **`RING_5` (Tradisional)**:
   $$\text{Total Poin} \;\longrightarrow\; \text{Jml } + \;\longrightarrow\; \text{Jml } 5 \;\longrightarrow\; \text{Jml } 4 \;\longrightarrow\; \text{Shootoff}$$
   *(Tanda `+` bernilai 5 poin dan memiliki prioritas pemecah seri nomor satu di atas angka 5 biasa)*
3. **`MEGA_MENDUNG` (10 Poin)**:
   $$\text{Total Poin} \;\longrightarrow\; \text{Jml } 10 \;\longrightarrow\; \text{Jml } 9 \;\longrightarrow\; \text{Jml } 8 \;\longrightarrow\; \dots \;\longrightarrow\; \text{Shootoff}$$
4. **`RING_PUTA` (2 Poin)**:
   $$\text{Total Poin} \;\longrightarrow\; \text{Jml } 2 \;\longrightarrow\; \text{Jml } 1 \;\longrightarrow\; \text{Shootoff}$$
5. **`PUTA` (Hit / Miss Standar)**:
   $$\text{Total Poin (Jml 1)} \;\longrightarrow\; \text{Shootoff}$$
Urutan kategori kanonikal: Pelajar U-9 ➔ U-12 ➔ U-15 ➔ U-18 ➔ Dewasa ➔ Dewasa Jemparing.

### Protokol Deployment:
1. **No Manual SSH Deployment**: Seluruh deployment wajib menggunakan `.\deploy.ps1 [target] -Bump [patch|minor]`.
2. **Zero-Emoji WhatsApp Notification**: Laporan WhatsApp ke WAG Deploy Notification (`120363432450781594@g.us`) wajib bebas emoji dengan parameter `-Verification` nyata.
3. **Preservasi Single Source of Truth**: Sistem 100% berbasis PostgreSQL 16 + Bun. Dilarang menghidupkan kembali Google Sheets.
