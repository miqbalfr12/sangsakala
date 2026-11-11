# 🏛️ POSTGRESQL 16 SCHEMA & DDL MIGRATION REGISTRY
> **Sangsakala Multi-Tenant Ecosystem (Gen-2 SSOT)**  
> **Status Dokumen**: 🚨 MANDATORY LIVING DOCUMENT (Catatan Kronologis DDL & Skema Database)  
> **Host Database**: `localhost:5432` pada VPS `103.175.220.11` (Linux systemd `postgresql@16-main.service`)  
> **Database Name**: `sangsakala` | **User**: `sangsakala`  
> **ORM Layer**: Drizzle ORM (`sangsakala-api/src/db/schema.ts`, postgres.js driver)  
> **Terakhir Diperbarui**: Oktober 2026

---

## 🎯 1. Aturan Baku AI Agent & Developer untuk DDL

> [!IMPORTANT]
> ### 🚨 ATURAN EMAS DDL (DATABASE MIGRATION DIRECTIVES):
> 1. **DILARANG MENGUBAH SKEMA TANPA DOKUMENTASI**: Setiap kali ada perintah DDL (`CREATE TABLE`, `ALTER TABLE`, `ADD COLUMN`, `SET DEFAULT`, `DROP`, `RENAME`), developer/AI **WAJIB MENULISKAN PERINTAH TERSEBUT** di dokumen ini secara kronologis.
> 2. **DUAL-LAYER INTEGRITY**:
>    - Layer 1: Definisi TypeScript di [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts).
>    - Layer 2: Eksekusi DDL di database PostgreSQL VPS (dan auto-ensure di [`sangsakala-api/src/index.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/index.ts) saat server boot).
> 3. **IDEMPOTEN & AMAN (SAFE DDL)**: Selalu gunakan `IF NOT EXISTS` saat `ADD COLUMN` atau `CREATE TABLE`, dan pastikan kolom baru yang `NOT NULL` menyertakan klausa `DEFAULT`.

---

## ⚡ 2. Standar Prosedur Eksekusi Remote DDL ke VPS

Karena Windows PowerShell dan OpenSSH memiliki perilaku memotong tanda kutip (*quote stripping*), **JANGAN** menggunakan parameter `-c "QUERY"` langsung di baris perintah. 

### ✅ Cara Resmi (Pipe via Stdin PowerShell):
```powershell
"ALTER TABLE event_categories ADD COLUMN IF NOT EXISTS is_contoh BOOLEAN NOT NULL DEFAULT false;" | ssh -i ".\sangsakala.pem" sangsakala@103.175.220.11 "PGPASSWORD=sangsakala2026 psql -U sangsakala -d sangsakala -h localhost"
```

### ✅ Cara Menjalankan Berkas Migrasi `.sql`:
```powershell
Get-Content .\migration.sql | ssh -i ".\sangsakala.pem" sangsakala@103.175.220.11 "PGPASSWORD=sangsakala2026 psql -U sangsakala -d sangsakala -h localhost"
```

---

## 📜 3. Log Kronologis DDL & Migrasi Database

### 📌 [2026-10-07] DDL-20261007-01: Skema Virtual Mailbox (Postfix & Dovecot) terintegrasi WhatsApp
- **Tujuan**: Implementasi sistem email mandiri dengan tabel `mail_domains`, `mail_users`, dan `mail_aliases` untuk autentikasi Dovecot/Postfix dan webhook notifikasi WhatsApp.
- **File Kode Terkait**:
  - [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts)
  - [`sangsakala-api/src/index.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/index.ts)
- **Perintah SQL**:
  ```sql
  CREATE TABLE IF NOT EXISTS mail_domains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT true
  );

  CREATE TABLE IF NOT EXISTS mail_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    domain_id UUID REFERENCES mail_domains(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    quota_bytes BIGINT,
    wa_number TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true
  );

  CREATE TABLE IF NOT EXISTS mail_aliases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    domain_id UUID REFERENCES mail_domains(id) ON DELETE CASCADE,
    source_email TEXT NOT NULL,
    destination_email TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true
  );
  ```

---

### 📌 [2026-10-04] DDL-20261004-02: Penilaian Aduan Standarisasi & Default
- **Tujuan**: Mengubah nilai *default* kolom `penilaian_aduan` dari `'Total Poin'` menjadi `'Akumulasi Total Skor'` (Cumulative Score FESPATI) serta memutakhirkan seluruh data lama agar konsisten 100%.
- **File Kode Terkait**:
  - [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts)
  - [`sangsakala-api/src/index.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/index.ts)
- **Perintah SQL**:
  ```sql
  -- 1. Update default constraint pada tabel
  ALTER TABLE event_categories ALTER COLUMN penilaian_aduan SET DEFAULT 'Akumulasi Total Skor';

  -- 2. Migrasi data yang sudah ada (21 kategori)
  UPDATE event_categories SET penilaian_aduan = 'Akumulasi Total Skor';
  ```
- **Verifikasi**: `SELECT DISTINCT penilaian_aduan, count(*) FROM event_categories GROUP BY penilaian_aduan;` ➔ Hasil: `Akumulasi Total Skor | 21`.

---

### 📌 [2026-10-04] DDL-20261004-01: Toggle Eliminasi & Aduan Direct Per Kategori
- **Tujuan**: Menghilangkan hardcode *direct elimination/aduan* pada kategori tertentu (seperti U-9), menjadikannya dapat dikonfigurasi dinamis per event/kategori via G-BT Manager.
- **File Kode Terkait**:
  - [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts)
  - [`sangsakala-api/src/index.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/index.ts)
  - [`sangsakala-admin/app/gbt/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-admin/app/gbt/page.tsx)
- **Perintah SQL**:
  ```sql
  ALTER TABLE event_categories ADD COLUMN IF NOT EXISTS is_eliminasi_direct BOOLEAN NOT NULL DEFAULT false;
  ALTER TABLE event_categories ADD COLUMN IF NOT EXISTS is_aduan_direct BOOLEAN NOT NULL DEFAULT false;
  ```
- **Verifikasi**: Terverifikasi 12 kategori Selekcab diset `is_eliminasi_direct = false`, `is_aduan_direct = false`.

---

### 📌 [2026-10-02] DDL-20261002-01: Master Klub FESPATI Garut & Relasi KTA
- **Tujuan**: Manajemen klub resmi naungan Pengcab FESPATI Garut dan relasi KTA peserta ke klub terdaftar.
- **File Kode Terkait**:
  - [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts)
  - [`sangsakala-api/src/db/seed-clubs.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/seed-clubs.ts)
- **Perintah SQL**:
  ```sql
  CREATE TABLE IF NOT EXISTS fespati_clubs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    sk_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
  );

  ALTER TABLE kta_members ADD COLUMN IF NOT EXISTS club_id UUID REFERENCES fespati_clubs(id);
  ```

---

### 📌 [2026-09-30] DDL-20260930-01: KTA Members, Payment Transactions, & Event Guard
- **Tujuan**: Implementasi sistem KTA FESPATI digital terintegrasi DOKU Checkout Payment Gateway & registrasi bundling turnamen.
- **File Kode Terkait**:
  - [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts)
- **Perintah SQL**:
  ```sql
  -- Konfigurasi Event
  ALTER TABLE events ADD COLUMN IF NOT EXISTS kta_requirement TEXT NOT NULL DEFAULT 'NOT_REQUIRED';
  ALTER TABLE events ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'MANUAL';
  ALTER TABLE events ADD COLUMN IF NOT EXISTS evaluation_tag_label TEXT;

  -- Tabel KTA Members
  CREATE TABLE IF NOT EXISTS kta_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kta_number TEXT UNIQUE,
    name TEXT NOT NULL,
    email TEXT,
    whatsapp TEXT,
    birth_date DATE,
    gender TEXT,
    foto_url TEXT,
    kontingen TEXT,
    provinsi TEXT,
    kabupaten_kota TEXT,
    alamat TEXT,
    nisn TEXT,
    asal_sekolah TEXT,
    valid_from DATE,
    valid_until DATE,
    membership_duration TEXT NOT NULL DEFAULT '1_TAHUN',
    member_role TEXT NOT NULL DEFAULT 'ANGGOTA',
    status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
    approved_by TEXT,
    approved_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
  );

  -- Tabel Payment Transactions
  CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT NOT NULL UNIQUE,
    transaction_type TEXT NOT NULL,
    participant_id UUID REFERENCES participants(id) ON DELETE SET NULL,
    kta_member_id UUID REFERENCES kta_members(id) ON DELETE SET NULL,
    event_id UUID REFERENCES events(id) ON DELETE SET NULL,
    order_id TEXT,
    amount INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'IDR',
    payment_method TEXT NOT NULL DEFAULT 'DOKU_CHECKOUT',
    payment_channel TEXT,
    doku_token_id TEXT,
    doku_payment_url TEXT,
    doku_expired_date TIMESTAMP WITH TIME ZONE,
    doku_request_id TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING',
    webhook_payload JSONB,
    webhook_received_at TIMESTAMP WITH TIME ZONE,
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
  );
  ```

---

### 📌 [2026-09-25] DDL-20260925-01: Penjaringan Atlet & Evaluation Tag
- **Tujuan**: Mendukung filter seleksi atlet (SELEKCAB / PELATDA) pada event multi-fungsi.
- **File Kode Terkait**:
  - [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts)
- **Perintah SQL**:
  ```sql
  ALTER TABLE participants ADD COLUMN IF NOT EXISTS evaluation_tag TEXT;
  ```

---

### 📌 [2026-10-17] DDL-20261017-01: Multi-Target Face, Early Finalize Aduan, & Panitia User Governance
- **Tujuan**:
  1. Mendukung Multi-Target Face Scoring: `RING_6` (FESPATI Standard), `RING_5` (Tradisional Standard), `MEGA_MENDUNG` (1..10 poin), `RING_PUTA` (1..2 poin), dan `PUTA` (1 poin hit/miss).
  2. Mendukung pengesahan hasil aduan lebih awal (*Early Finalize* misal 1 rambahan) pada `aduan_matches`.
  3. Menambahkan kolom pemecah seri multi-target universal (`jml10`, `jml9`, `jml8`, `jml7`, `jml6`, `jml5`, `jml4`, `jml3`, `jml2`, `jml1`, `jml_plus`) pada `score_records` dan `rankings`.
  4. Mengubah Foreign Key `activity_logs.user_id` menjadi `ON DELETE SET NULL` agar admin dapat menghapus akun panitia kapan saja tanpa ditolak constraint PostgreSQL.
- **File Kode Terkait**:
  - [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts)
  - [`sangsakala-api/src/index.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/index.ts)
- **Perintah SQL (Tereksekusi 26 DDL Sukses di VPS)**:
  ```sql
  -- 1. Table event_categories: Multi-Target Face & Flexible Rambahan
  ALTER TABLE event_categories ADD COLUMN IF NOT EXISTS target_face_type TEXT NOT NULL DEFAULT 'RING_6';
  ALTER TABLE event_categories ADD COLUMN IF NOT EXISTS inner_bullseye_val INTEGER DEFAULT 6;
  ALTER TABLE event_categories ADD COLUMN IF NOT EXISTS score_range_min INTEGER NOT NULL DEFAULT 1;
  ALTER TABLE event_categories ADD COLUMN IF NOT EXISTS score_range_max INTEGER NOT NULL DEFAULT 6;
  ALTER TABLE event_categories ADD COLUMN IF NOT EXISTS rambahan_aduan_config JSONB;

  -- 2. Table aduan_matches: Early Finalize Support
  ALTER TABLE aduan_matches ADD COLUMN IF NOT EXISTS finalized_rambahan INTEGER DEFAULT 2;
  ALTER TABLE aduan_matches ADD COLUMN IF NOT EXISTS is_early_finalized BOOLEAN NOT NULL DEFAULT false;
  ALTER TABLE aduan_matches ADD COLUMN IF NOT EXISTS finalized_by TEXT;

  -- 3. Table score_records & rankings: Universal Multi-Target Tie-Breaker Columns (1..10)
  ALTER TABLE score_records ADD COLUMN IF NOT EXISTS jml10 INTEGER DEFAULT 0;
  ALTER TABLE score_records ADD COLUMN IF NOT EXISTS jml9 INTEGER DEFAULT 0;
  ALTER TABLE score_records ADD COLUMN IF NOT EXISTS jml8 INTEGER DEFAULT 0;
  ALTER TABLE score_records ADD COLUMN IF NOT EXISTS jml7 INTEGER DEFAULT 0;
  ALTER TABLE score_records ADD COLUMN IF NOT EXISTS jml4 INTEGER DEFAULT 0;
  ALTER TABLE score_records ADD COLUMN IF NOT EXISTS jml3 INTEGER DEFAULT 0;
  ALTER TABLE score_records ADD COLUMN IF NOT EXISTS jml2 INTEGER DEFAULT 0;
  ALTER TABLE score_records ADD COLUMN IF NOT EXISTS jml1 INTEGER DEFAULT 0;

  ALTER TABLE rankings ADD COLUMN IF NOT EXISTS jml10 INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE rankings ADD COLUMN IF NOT EXISTS jml9 INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE rankings ADD COLUMN IF NOT EXISTS jml8 INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE rankings ADD COLUMN IF NOT EXISTS jml7 INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE rankings ADD COLUMN IF NOT EXISTS jml4 INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE rankings ADD COLUMN IF NOT EXISTS jml3 INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE rankings ADD COLUMN IF NOT EXISTS jml2 INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE rankings ADD COLUMN IF NOT EXISTS jml1 INTEGER NOT NULL DEFAULT 0;

  -- 4. Table activity_logs: Fix Foreign Key Constraint to ON DELETE SET NULL
  ALTER TABLE activity_logs DROP CONSTRAINT IF EXISTS activity_logs_user_id_panitia_users_id_fk;
  ALTER TABLE activity_logs ADD CONSTRAINT activity_logs_user_id_panitia_users_id_fk 
    FOREIGN KEY (user_id) REFERENCES panitia_users(id) ON DELETE SET NULL;

  -- 5. Table score_queue: Isomorphic Multi-Target Arrow Columns
  ALTER TABLE score_queue ADD COLUMN IF NOT EXISTS jml10 INTEGER DEFAULT 0;
  ALTER TABLE score_queue ADD COLUMN IF NOT EXISTS jml9 INTEGER DEFAULT 0;
  ALTER TABLE score_queue ADD COLUMN IF NOT EXISTS jml8 INTEGER DEFAULT 0;
  ALTER TABLE score_queue ADD COLUMN IF NOT EXISTS jml7 INTEGER DEFAULT 0;
  ALTER TABLE score_queue ADD COLUMN IF NOT EXISTS jml4 INTEGER DEFAULT 0;
  ALTER TABLE score_queue ADD COLUMN IF NOT EXISTS jml3 INTEGER DEFAULT 0;
  ALTER TABLE score_queue ADD COLUMN IF NOT EXISTS jml2 INTEGER DEFAULT 0;
  ALTER TABLE score_queue ADD COLUMN IF NOT EXISTS jml1 INTEGER DEFAULT 0;

  -- 6. Table participants: High-Concurrency Query & Lookup Indexes (Tahap 2 DB Indexing)
  CREATE INDEX IF NOT EXISTS idx_participants_event_order ON participants (event_id, order_id);
  CREATE INDEX IF NOT EXISTS idx_participants_event_name ON participants (event_id, name);
  CREATE INDEX IF NOT EXISTS idx_participants_whatsapp ON participants (whatsapp);
  ```

---

## 🗂️ 4. Peta 16 Tabel Database Sangsakala (PostgreSQL 16 SSOT)

| No | Nama Tabel | Peruntukan Utama | Relasi Kunci |
|:---:|:---|:---|:---|
| 1 | **`events`** | Multi-tenant kejuaraan, kta requirement, payment mode | Parent dari kategori & peserta |
| 2 | **`event_categories`** | Kelas lomba, G-BT setup, format rambahan/arrow, kuota | `event_id ➔ events.id` |
| 3 | **`participants`** | Atlet terdaftar, kontak, klub, orderId, foto | `order_id ➔ participant_categories` |
| 4 | **`participant_categories`** | Pivot peserta-kategori, status bayar, G-BT kual/elim/aduan | `participant_id`, `category_id` |
| 5 | **`panitia_users`** | Akun operasional panitia (PIN hash bcrypt, role) | - |
| 6 | **`score_records`** | Nilai panah per rambahan, bullseye (+), hitung tie-breaker | `participant_category_id` |
| 7 | **`score_queue`** | Antrean foto lembar penilaian fisik dari runner | `category_id`, `operator_id` |
| 8 | **`rankings`** | Snapshot klasemen resmi FESPATI, tie-break rank, shootoff | `category_id`, `participant_id` |
| 9 | **`aduan_matches`** | Bagan bracket eliminasi gugur (16 besar, 8 besar, final) | `category_id`, `archer1_id`, `archer2_id` |
| 10 | **`shoots_off`** | Catatan nilai adu panah penentuan peringkat sama | `category_id`, `participant_id` |
| 11 | **`app_settings`** | Konfigurasi runtime aplikasi global (JSON key-value) | - |
| 12 | **`generated_documents`** | Log cetak sertifikat, piagam, ID Card massal | `event_id` |
| 13 | **`kta_members`** | Keanggotaan KTA digital FESPATI, masa berlaku, approval | `club_id ➔ fespati_clubs.id` |
| 14 | **`payment_transactions`** | Log transaksi DOKU / manual gateway, webhook log | `participant_id`, `kta_member_id` |
| 15 | **`fespati_clubs`** | Master data klub resmi terdaftar di Pengcab FESPATI | Parent dari `kta_members` |
| 16 | **`activity_logs`** | Audit trail aksi sensitif panitia & administrator | `user_id` |


### 📌 [2026-10-30] DDL-20261030-01: Skema Modul Keuangan Sangsakala (fin_*) - Event Financial Management & Control System
- **Tujuan**: Implementasi sistem manajemen keuangan multi-organisasi dan multi-event berdasarkan SRS v1.0. Meliputi master organisasi, akun kas/bank, user finansial berjenjang (approver, treasurer, applicant, auditor), pos anggaran (budget cap), transaksi pemasukan/pengeluaran, rincian pengadaan/fee, buku jurnal double-entry, rekonsiliasi saldo bank, dan audit trail yang *immutable*.
- **File Kode Terkait**:
  - [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz\Unduhan\Fespati%20Stuff\Sangsakala\sangsakala-api\src\db\schema.ts)
  - [`sangsakala-api/src/index.ts`](file:///d:/Baelz\Unduhan\Fespati%20Stuff\Sangsakala\sangsakala-api\src\index.ts)
- **Perintah SQL**:
  ```sql
  -- 1. Master Organisasi / Penyelenggara
  CREATE TABLE IF NOT EXISTS fin_organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    legal_name TEXT,
    address TEXT,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 2. Hubungan Organisasi dengan Event
  CREATE TABLE IF NOT EXISTS fin_event_organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES fin_organizations(id) ON DELETE RESTRICT,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
    role TEXT NOT NULL DEFAULT 'host',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 3. User Keuangan & Role-Based Access
  CREATE TABLE IF NOT EXISTS fin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES fin_organizations(id) ON DELETE RESTRICT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS fin_user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES fin_users(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES fin_organizations(id) ON DELETE RESTRICT,
    event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 4. Rekening Kas / Bank Resmi
  CREATE TABLE IF NOT EXISTS fin_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES fin_organizations(id) ON DELETE RESTRICT,
    event_id UUID REFERENCES events(id) ON DELETE SET NULL,
    account_type TEXT NOT NULL,
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    account_holder TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'IDR',
    current_balance NUMERIC(15,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 5. Pagu Anggaran (Budget Master)
  CREATE TABLE IF NOT EXISTS fin_budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES fin_organizations(id) ON DELETE RESTRICT,
    event_id UUID REFERENCES events(id) ON DELETE SET NULL,
    category_name TEXT NOT NULL,
    allocated_amount NUMERIC(15,2) NOT NULL,
    committed_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    actual_paid_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 6. Transaksi Keuangan Induk
  CREATE TABLE IF NOT EXISTS fin_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES fin_organizations(id) ON DELETE RESTRICT,
    event_id UUID REFERENCES events(id) ON DELETE RESTRICT,
    transaction_number TEXT NOT NULL UNIQUE,
    transaction_type TEXT NOT NULL,
    source_type TEXT NOT NULL,
    budget_id UUID REFERENCES fin_budgets(id) ON DELETE RESTRICT,
    account_id UUID REFERENCES fin_accounts(id) ON DELETE RESTRICT,
    amount NUMERIC(15,2) NOT NULL,
    transaction_date TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    payment_reference TEXT,
    proof_file_url TEXT,
    notes TEXT,
    created_by_id UUID REFERENCES fin_users(id) ON DELETE RESTRICT,
    approved_by_id UUID REFERENCES fin_users(id) ON DELETE RESTRICT,
    paid_by_id UUID REFERENCES fin_users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 7. Pengajuan Pengeluaran & Pengadaan
  CREATE TABLE IF NOT EXISTS fin_expense_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL UNIQUE REFERENCES fin_transactions(id) ON DELETE RESTRICT,
    vendor_name TEXT,
    destination_bank TEXT NOT NULL,
    destination_account TEXT NOT NULL,
    destination_holder TEXT NOT NULL,
    requested_amount NUMERIC(15,2) NOT NULL,
    approved_amount NUMERIC(15,2),
    rejection_reason TEXT,
    revision_notes TEXT,
    invoice_file_url TEXT,
    receipt_file_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 8. Pengajuan Fee Wasit / Panitia
  CREATE TABLE IF NOT EXISTS fin_fee_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL UNIQUE REFERENCES fin_transactions(id) ON DELETE RESTRICT,
    recipient_name TEXT NOT NULL,
    role_title TEXT NOT NULL,
    working_days INTEGER NOT NULL DEFAULT 1,
    rate_per_day NUMERIC(15,2) NOT NULL,
    total_fee NUMERIC(15,2) NOT NULL,
    signature_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 9. Jurnal Keuangan Double-Entry & Reversal
  CREATE TABLE IF NOT EXISTS fin_journals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES fin_organizations(id) ON DELETE RESTRICT,
    event_id UUID REFERENCES events(id) ON DELETE RESTRICT,
    journal_number TEXT NOT NULL UNIQUE,
    transaction_id UUID NOT NULL REFERENCES fin_transactions(id) ON DELETE RESTRICT,
    journal_date TIMESTAMPTZ NOT NULL,
    account_debit TEXT NOT NULL,
    account_credit TEXT NOT NULL,
    amount NUMERIC(15,2) NOT NULL,
    description TEXT NOT NULL,
    is_reversal BOOLEAN NOT NULL DEFAULT false,
    reversed_journal_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 10. Rekonsiliasi Bank
  CREATE TABLE IF NOT EXISTS fin_bank_reconciliations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id UUID NOT NULL REFERENCES fin_accounts(id) ON DELETE RESTRICT,
    statement_date DATE NOT NULL,
    statement_balance NUMERIC(15,2) NOT NULL,
    system_balance NUMERIC(15,2) NOT NULL,
    difference_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    notes TEXT,
    closed_at TIMESTAMPTZ,
    closed_by_id UUID REFERENCES fin_users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 11. Immutable Audit Trail
  CREATE TABLE IF NOT EXISTS fin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    event_id UUID,
    user_id UUID NOT NULL,
    action TEXT NOT NULL,
    entity_name TEXT NOT NULL,
    entity_id UUID NOT NULL,
    previous_data JSONB,
    new_data JSONB,
    reason TEXT,
    ip_address TEXT,
    user_agent TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- 12. Performance & Foreign Key Indexes
  CREATE INDEX IF NOT EXISTS idx_fin_tx_org_event ON fin_transactions (organization_id, event_id);
  CREATE INDEX IF NOT EXISTS idx_fin_tx_status ON fin_transactions (status);
  CREATE INDEX IF NOT EXISTS idx_fin_tx_type ON fin_transactions (transaction_type);
  CREATE INDEX IF NOT EXISTS idx_fin_journals_org_event ON fin_journals (organization_id, event_id);
  CREATE INDEX IF NOT EXISTS idx_fin_budgets_org_event ON finBudgets (organization_id, event_id);
  CREATE INDEX IF NOT EXISTS idx_fin_audit_org_event ON fin_audit_logs (organization_id, event_id);
  ```

### 📌 [2026-10-30] DDL-20261030-01: Kolom `is_platform_admin` pada `fin_users` untuk Pemisahan Hak Platform Master vs Admin Organisasi
- **Tujuan**: Memisahkan peran Master Platform ("Admin Sangsakala Finansial") dari Admin Organisasi (`org_admin`). Akun Master Platform memiliki akses penuh lintas tenant (`/organizations`), sedangkan `org_admin` diisolasi ketat hanya untuk mengelola data internal lembaganya sendiri.
- **File Kode Terkait**:
  - [`sangsakala-api/src/db/schema.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/db/schema.ts)
  - [`sangsakala-api/src/index.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/index.ts)
  - [`sangsakala-api/src/routes/finance/auth.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/finance/auth.ts)
  - [`sangsakala-api/src/routes/finance/organizations.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/finance/organizations.ts)
- **Perintah SQL**:
  ```sql
  ALTER TABLE fin_users ADD COLUMN IF NOT EXISTS is_platform_admin BOOLEAN NOT NULL DEFAULT false;
  UPDATE fin_users SET is_platform_admin = true WHERE email IN ('superadmin@sangsakala.com');
  UPDATE fin_users SET is_platform_admin = false WHERE email = 'admin@sangsakala.com';
  DELETE FROM fin_user_roles WHERE user_id IN (SELECT id FROM fin_users WHERE email = 'owner@sangsakala.com');
  DELETE FROM fin_users WHERE email = 'owner@sangsakala.com';
  ```

### 📌 [2026-10-31] MIG-20261031-01: Migrasi Data Event Garut Horsebow Scoring 2026 ke PostgreSQL 16 SSOT
- **Tujuan**: Memigrasikan data arsip kejuaraan panahan *Garut Horsebow Scoring 2026* (15 Agustus 2026 di Lapangan Panahan Fespati Garut - SOR RAA Adiwijaya) dari 8 spreadsheet Google Sheets legacy langsung ke PostgreSQL 16 SSOT, mencakup event, 8 kategori, data peserta, skor kualifikasi & eliminasi, rekalkulasi klasemen resmi FESPATI RING_6, dan bagan aduan.
- **File Kode Terkait**:
  - [`sangsakala-api/src/scripts/migrate-garut-horsebow.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/scripts/migrate-garut-horsebow.ts)
  - [`sangsakala-api/src/routes/scores/input.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/scores/input.ts)
  - [`score-viewer/app/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/page.tsx)
  - [`score-viewer/app/components/LiveScoreSocket.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/components/LiveScoreSocket.tsx)
  - [`score-viewer/app/dashboard/page.tsx`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/score-viewer/app/dashboard/page.tsx)
- **Eksekusi Migrasi**:
  ```powershell
  bun sangsakala-api/src/scripts/migrate-garut-horsebow.ts
  ```
