# 🤖 SANGSAKALA ECOSYSTEM — AI AGENT STANDARD OPERATING PROCEDURE (SOP)

> **Status Dokumen**: 🚨 MANDATORY DIRECTIVE (HUKUM MUTLAK — WAJIB DIPATUHI TANPA PENGECUALIAN)  
> **Klasifikasi**: Standard Operating Procedure untuk seluruh Agen AI, AI Assistant, & LLM Engine  
> **Terakhir Diperbarui**: Oktober 2026 (Gen-2 PostgreSQL 16 SSOT & Strict SemVer Governance)  
> **Penerapan**: Berlaku untuk SETIAP sesi chat baru, reasoning step, dan eksekusi coding/deployment pada workspace Sangsakala.

---

## 🎯 1. Prinsip Utama: 3 Aturan Emas AI (Golden Directives)

Setiap Agen AI yang beroperasi di repositori dan sistem Sangsakala **DILARANG KERAS** mengabaikan, menganggap opsional, atau mem-bypass ketiga aturan pokok berikut:

> [!IMPORTANT]
> ### 🚨 TIGA ATURAN EMAS AI (3 MANDATORY GOLDEN DIRECTIVES):
> 
> 1. 🏷️ **WAJIB BUMP VERSI PADA SETIAP PERUBAHAN KODE (NO UNVERSIONED CODE CHANGES)**:
>    Setiap kali AI membuat, mengedit, merefaktor, atau memperbaiki kode (baik frontend, backend, script, maupun styling CSS), AI **WAJIB MENAIKKAN VERSI** subproject terkait (minimal `PATCH` untuk bugfix/styling/refactor, `MINOR` untuk fitur baru). Dilarang keras membiarkan kode berubah tanpa kenaikan versi dan pencatatan di `CHANGELOG.md`!
> 
> 2. 🚀 **DILARANG KERAS BYPASS DEPLOYMENT MANUAL (NO MANUAL VPS DEPLOYMENT)**:
>    Seluruh proses deployment ke VPS Production **WAJIB 100% MENGGUNAKAN `.\deploy.ps1`**. DILARANG KERAS melakukan SSH manual untuk `git pull` di VPS, dilarang mengedit file manual di server, dilarang mem-push git tanpa deploy, dan dilarang me-restart PM2 secara manual di server.
> 
> 3. 📝 **WAJIB FORMAT CHANGELOG DI AKHIR RESPONS & SINKRONISASI ARSITEKTUR**:
>    Setiap respons AI yang memodifikasi kode **WAJIB** menyertakan bagian `## 📝 Changelog` di bagian paling akhir pesan, menyertakan link berkas `file:///...`, serta memperbarui dokumen arsitektur jika terdapat perubahan alur fungsi atau skema database.

---

## 🔄 2. Prosedur Wajib #1: Standar Alur Eksekusi AI (5-Step Execution Pipeline)

Setiap kali pengguna meminta perbaikan bug, penambahan fitur, atau deployment, Agen AI **WAJIB** mengikuti alur 5-langkah berikut secara runtut:

```mermaid
flowchart TD
    S1["Step 1: Check Baseline & VPS Sync<br>.\version.ps1 status / .\version.ps1 sync"] --> S2["Step 2: Coding & Syntax Verification<br>Edit kode & uji linter/build"]
    S2 --> S3["Step 3: Deploy & Bump Atomik<br>.\deploy.ps1 [target] -Bump [patch|minor]"]
    S3 --> S4["Step 4: Post-Deploy Verification<br>Audit live /health, /versions, & log WhatsApp"]
    S4 --> S5["Step 5: Output Response<br>Sertakan ## 📝 Changelog di akhir"]
```

### Rincian 5 Langkah Baku:
1. **Step 1 (Check Baseline & VPS Sync)**:
   - Jalankan `.\version.ps1 status` di awal untuk memeriksa komparasi versi lokal vs VPS Production berdampingan (side-by-side).
   - Skrip ini otomatis mengecek output JSON dari `/home/sangsakala/version.sh json` via SSH dan fallback ke `GET https://api.sangsakala.com/versions`.
   - **Jika status terdeteksi `BEHIND`** (misal ada hotfix darurat mobilitas di VPS), AI/Developer **WAJIB** menjalankan `.\version.ps1 sync` terlebih dahulu agar menarik (`git pull`) perubahan terbaru ke lokal sebelum mulai mengedit kode.
2. **Step 2 (Coding & Verification)**: Lakukan perubahan kode, pastikan tidak merusak fungsi lain, dan uji validasi sintaks secara lokal (misal: `node -c`, `bun test`, validasi linter).
3. **Step 3 (Deployment & Version Bump)**:
   - Gunakan perintah automasi terintegrasi:
     ```powershell
     # Contoh: deploy frontend score-viewer dengan auto-bump patch:
     .\deploy.ps1 score "fix(ui): border chamfer" -Bump patch -Verification "Build lolos; visual takikan rapi"
     
     # Contoh: deploy backend API dengan auto-bump minor:
     .\deploy.ps1 api "feat: export rekap endpoint" -Bump minor -Verification "Curl HTTP 200 OK"
     ```
   - Skrip `deploy.ps1` telah dilengkapi **Pre-Flight Guard**:
     - Memeriksa apakah lokal tertinggal dari GitHub/VPS (mencegah overwrite hotfix VPS).
     - Menolak deploy jika kode dimodifikasi tanpa menaikkan versi (`-Bump`).
     - Menjalankan SSH deploy ke VPS (`git pull origin $branch && git fetch --tags`, dependency sync, PM2 reload).
     - Mengirimkan notifikasi laporan deployment WhatsApp ke WAG.
4. **Step 4 (Post-Deploy Verification)**: Verifikasi live endpoint di server VPS (contoh: `https://api.sangsakala.com/health` dan `https://api.sangsakala.com/versions` mengembalikan HTTP 200 dengan versi baru).
5. **Step 5 (Final Output)**: Tulis respons akhir dengan menyertakan format wajib `## 📝 Changelog`.

---

## ⛔ 3. Larangan Keras: Bypass Deployment Manual (Zero Tolerance)

Agen AI sering kali tergoda melakukan tindakan manual yang merusak integritas sistem multi-repositori. Berikut adalah **DAFTAR LARANGAN KERAS YANG DIHARAMKAN**:

| Tindakan Terlarang (FORBIDDEN) | Mengapa Dilarang? | Solusi Wajib yang Benar |
|:---|:---|:---|
| ❌ **Melakukan `ssh root@...` lalu `git pull` manual di VPS** | Melewatkan audit log WhatsApp, berisiko konflik stash/merge di server, dan melanggar SOP. | Gunakan `.\deploy.ps1 [target]`. |
| ❌ **Hanya menjalankan `git push` tanpa deploy** | Kode masuk ke GitHub tapi VPS tetap menjalankan kode lama (desinkronisasi). | Gunakan `.\deploy.ps1 [target]`. |
| ❌ **Mengedit berkas langsung di server VPS lewat SSH (nano/vim)** | Menyebabkan *dirty state* di VPS, memicu kegagalan `git pull` berikutnya, dan kode lokal tidak tersinkron. | Selalu edit di workspace lokal, lalu deploy via `deploy.ps1`. |
| ❌ **Memodifikasi kode tanpa menaikkan versi (`package.json`)** | Panitia, sistem monitoring, dan audit tidak tahu versi mana yang sedang berjalan di lapangan. | Selalu gunakan flag `-Bump patch` atau `-Bump minor`. |
| ❌ **Menjalankan `npm/node` pada `sangsakala-api` di VPS** | Runtime resmi API adalah Bun (`bun run`). Node akan memicu crash modul dan error import. | Script `deploy.ps1 api` sudah otomatis mengelola runtime Bun. |

---

## 🏷️ 4. Prosedur Wajib #2: Tata Kelola Semantic Versioning (SemVer 2.0.0)

Ekosistem Sangsakala mengadopsi baseline **`v2.0.0`** untuk menandai transisi generasi kedua (PostgreSQL 16 SSOT & Bun Engine).

### 📋 Aturan Bump Versi:
- **`PATCH` (`2.x.Y`)**: Wajib digunakan saat perbaikan bug (*bugfix*), perbaikan visual CSS/styling, optimasi debounce, perbaikan typo, atau tuning performa internal.
- **`MINOR` (`2.X.0`)**: Wajib digunakan saat penambahan fitur baru yang *backward-compatible* (endpoint API baru, halaman/modal baru, export format baru, dsb).
- **`MAJOR` (`X.0.0`)**: HANYA digunakan jika terdapat perubahan *breaking* arsitektural berskala besar (perubahan format autentikasi token, penghapusan kolom tabel wajib di Drizzle DB, perubahan skema WebSocket breaking).
- ⛔ **Dilarang Menurunkan Versi (*No Downgrade*)**: Dilarang kembali ke versi `0.x.x` atau `1.x.x`. Seluruh project berada di lini rilis `v2.x.x`.

### 🛠️ Tooling Versi:
```powershell
.\version.ps1 status                                              # Cek matriks versi 6 repositori
.\version.ps1 bump <target> <patch|minor|major> -Message "..."   # Bump versi terisolasi
```

---

## 📢 5. Prosedur Wajib #3: Notifikasi WhatsApp Deployment (WAG 120363432450781594@g.us)

Setiap eksekusi `deploy.ps1` otomatis mengirim laporan ke WhatsApp Group **DEPLOY NOTIFICATION**:
1. **Target WAG**: `120363432450781594@g.us`
2. ⛔ **LARANGAN EMOJI (ZERO EMOJI)**: Dilarang menggunakan emoji apapun di dalam parameter `-Verification`, `-Details`, maupun template pesan. Gunakan tanda baca teks (*bold*, `code`, > quote).
3. **Poin Verifikasi Dinamis Wajib**: AI **WAJIB** menyertakan parameter `-Verification` yang memuat butir-butir hasil pengujian riil.
4. **Tautan Akses Frontend**: Notifikasi frontend wajib menyertakan live testing link agar panitia/penguji dapat langsung menguji dari handphone.

---

## 🏛️ 6. Prosedur Wajib #4: Sinkronisasi Dokumen Arsitektur

Jika perubahan memengaruhi salah satu dari:
1. **Skema Database**: `sangsakala-api/src/db/schema.ts` (tabel, kolom, enum).
2. **Alur Bisnis & Skoring**: Regulasi FESPATI, urutan ranking, tie-breaker, flow KTA / pembayaran.
3. **Kontrak Endpoint / Event Socket**: Route baru di API atau event baru di Socket.
4. **Infrastruktur & Port**: Konfigurasi Nginx, port internal, PM2.

Maka Agen AI **WAJIB MEMPERBARUI** berkas arsitektur terkait:
- **`docs/DATABASE_SCHEMA_MIGRATIONS.md`**: Registry riwayat perintah DDL, alter table, migrasi kolom, dan struktur tabel PostgreSQL 16 SSOT (*Wajib diperbarui setiap ada perubahan skema/DDL*).
- **`MASTER_ARCHITECTURE.md`**: Peta sub-project, komunikasi antar-layanan, pipeline live scoring.
- **`INTEGRATION_FLOW.md`**: End-to-end data lifecycle & status tech debt.
- **`docs/SEMANTIC_VERSIONING.md`**: Matriks versi dan tata kelola rilis.
- **`docs/ARCHITECTURE_OVERVIEW.md`**: Tabel daftar endpoint REST API dan event Socket.
- **`ARCH_*.md` di masing-masing folder subproject**: Dokumen teknis spesifik subproject.

---

## 📝 7. Prosedur Wajib #5: Format Changelog di Akhir Respons

Setiap respons AI yang memodifikasi kode **WAJIB** diakhiri dengan blok berikut:

```markdown
---

## 📝 Changelog

### 📦 [Nama Sub-Project Terkait, misal: sangsakala-api / score-viewer]
- **[TIPE_PERUBAHAN]** `[path/ke/file](file:///path/ke/file)`: Penjelasan teknis mengenai apa yang diubah dan alasannya.

*(Tipe Perubahan yang diizinkan: `[ADDED]`, `[MODIFIED]`, `[FIXED]`, `[DELETED]`, `[REFACTORED]`)*

### 🔍 Verifikasi & Uji Coba:
- Butir-butir pengujian aktual yang dijalankan (syntax check, linter, HTTP status 200, visual render, dsb).

### 📚 Pembaruan Dokumen:
- Berkas arsitektur mana yang diperbarui (atau: *"Tidak ada perubahan alur/skema database, dokumen arsitektur tetap mutakhir"*).
```

---

## ⛔ 8. Invarian Sistem & Larangan Anti-Regresi

1. ❌ **DILARANG MENGHIDUPKAN KEMBALI KODE GOOGLE SHEETS / GAS**: Seluruh sistem 100% PostgreSQL 16 + Bun. Seluruh berkas di `archive/` berstatus arsip permanen.
2. ❌ **DILARANG MERUSAK 7 HIERARKI TIE-BREAKER ADAPTIF (FESPATI, HBA, & MULTI-TARGET FACE)**:
   Seluruh hierarki penentuan peringkat dan pemecah seri (*tie-breaker*) spesifik per sasaran wajib dipertahankan sesuai profil `target_face_type`:
   - **`RING_6` (FESPATI Standar)**:
     $$\text{Total Poin} \;\longrightarrow\; \text{Jml } + \;\longrightarrow\; \text{Jml } 6 \;\longrightarrow\; \text{Jml } 5 \;\longrightarrow\; \text{Shootoff}$$
     *(Tanda `+` bernilai 6 poin dan memiliki prioritas pemecah seri nomor satu di atas angka 6 biasa)*
   - **`RING_5` (Tradisional)**:
     $$\text{Total Poin} \;\longrightarrow\; \text{Jml } + \;\longrightarrow\; \text{Jml } 5 \;\longrightarrow\; \text{Jml } 4 \;\longrightarrow\; \text{Shootoff}$$
     *(Tanda `+` bernilai 5 poin dan memiliki prioritas pemecah seri nomor satu di atas angka 5 biasa)*
   - **`MEGA_MENDUNG` (10 Poin)**:
     $$\text{Total Poin} \;\longrightarrow\; \text{Jml } 10 \;\longrightarrow\; \text{Jml } 9 \;\longrightarrow\; \text{Jml } 8 \;\longrightarrow\; \dots \;\longrightarrow\; \text{Shootoff}$$
   - **`BANDULAN` (Tradisional Bandulan 0..2)**:
     $$\text{Total Poin} \;\longrightarrow\; \text{Jml } 2 \text{ (Merah)} \;\longrightarrow\; \text{Jml } 1 \text{ (Putih)} \;\longrightarrow\; \text{Shootoff}$$
   - **`RING_PUTA` (2 Poin)**:
     $$\text{Total Poin} \;\longrightarrow\; \text{Jml } 2 \;\longrightarrow\; \text{Jml } 1 \;\longrightarrow\; \text{Shootoff}$$
   - **`PUTA` (Hit / Miss Standar)**:
     $$\text{Total Poin (Jml 1)} \;\longrightarrow\; \text{Shootoff}$$
   - **`ZHAMBY` (Horseback Archery / Zhamby Atu)**:
     $$\text{Total Poin (Jml 1)} \;\longrightarrow\; \text{Shootoff}$$
   Urutan kategori kanonikal: Pelajar U-9 ➔ U-12 ➔ U-15 ➔ U-18 ➔ Dewasa ➔ Dewasa Jemparing.
3. ❌ **DILARANG MERUSAK ISOLASI MULTI-EVENT**: API dilarang menimpa `targetEvent` dengan data event lain. Score-viewer wajib mempertahankan Host Sensing subdomain.
4. ❌ **DILARANG MENGHAPUS OPTIMASI HIGH-CONCURRENCY**: Pertahankan `SingleFlight` pada database query, pertahankan debounce 300ms WebSocket, dan pertahankan Nginx direct static scorecard (`/uploads/`).

---

## ✅ 9. Checklist Verifikasi AI Sebelum Menyelesaikan Tugas

Sebelum mengirim respons ke pengguna, Agen AI wajib memverifikasi secara mandiri:
- [ ] Apakah `.\version.ps1 status` telah diperiksa di awal sesi?
- [ ] Apakah nomor versi di `package.json` telah dinaikkan (`-Bump patch` / `-Bump minor`) untuk setiap modifikasi kode?
- [ ] Apakah berkas `CHANGELOG.md` di subproject terkait telah diperbarui?
- [ ] Apakah deployment dijalankan via `.\deploy.ps1` (bukan manual SSH / git pull manual di server)?
- [ ] Apakah notifikasi WhatsApp terkirim ke WAG DEPLOY NOTIFICATION dengan format zero-emoji dan parameter `-Verification` nyata?
- [ ] Apakah format `## 📝 Changelog` dengan clickable links (`file:///...`) sudah ada di akhir pesan?
- [ ] Apakah seluruh aturan FESPATI & HBA (7 target face tie-breaker: RING_6, RING_5, MEGA_MENDUNG, BANDULAN, RING_PUTA, PUTA, ZHAMBY), isolasi multi-event, dan status zero-GAS tetap terjaga 100%?
