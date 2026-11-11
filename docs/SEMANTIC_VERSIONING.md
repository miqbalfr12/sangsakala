# 🏷️ PANDUAN SEMANTIC VERSIONING (SemVer 2.0.0) — EKOSISTEM SANGSAKALA

> **Klasifikasi**: Standard Operating Procedure (SOP) & Technical Reference  
> **Generasi Sistem**: Gen-2 (PostgreSQL 16 SSOT & Bun Engine)  
> **Baseline Ekosistem**: `v2.0.0` (1 Oktober 2026)

---

## 🎯 1. Filosofi & Generasi Arsitektur Sangsakala

Sangsakala mengadopsi spesifikasi formal **[Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html)** dengan format:

$$\Large \text{v}\mathbf{MAJOR}.\mathbf{MINOR}.\mathbf{PATCH}$$

### 🏛️ Latar Belakang Historis Versi:
1. **Generasi 1 (`v1.x.x` — Historis & Legacy)**:
   - Masa awal pengembangan sistem di mana data bersandar pada Google Sheets, Google Apps Script (GAS), dan script sinkronisasi batch.
   - Telah berstatus arsip permanen di direktori [`archive/`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/archive).
2. **Generasi 2 (`v2.0.0` — Production Baseline Aktif)**:
   - Lompatan arsitektur major (*major breaking architectural change*): **PostgreSQL 16 Single Source of Truth (SSOT)**, runtime Bun + Hono, Redis/BullMQ background queue, dynamic Host Sensing (Multi-Event), live WebSocket synchronization, dan Nginx direct static scorecard delivery.
   - Seluruh 6 sub-repositori mandiri distandarisasi mulai dari baseline **`v2.0.0`**.

---

## 📐 2. Aturan Kenaikan Versi (SemVer Rules)

| Tipe Versi | Kapan Digunakan | Contoh Kasus Nyata di Sangsakala |
| :---: | :--- | :--- |
| **`MAJOR`**<br>`(3.0.0)` | **Breaking Changes**: Perubahan yang membuat API, skema DB, atau antarmuka lama tidak lagi kompatibel tanpa modifikasi di sisi klien. | - Perubahan skema Drizzle ORM yang menghapus kolom/tabel wajib.<br>- Perombakan kontrak payload WebSocket atau endpoint REST API.<br>- Perubahan aturan kanonikal FESPATI yang mengubah struktur skoring. |
| **`MINOR`**<br>`(2.1.0)` | **New Features (Backward-Compatible)**: Penambahan fungsionalitas baru tanpa merusak kode atau antarmuka yang sudah ada. | - Penambahan modul unduh sertifikat PDF / export Excel.<br>- Penambahan kategori turnamen baru atau filter pencarian baru.<br>- Penambahan endpoint REST API baru di `sangsakala-api`. |
| **`PATCH`**<br>`(2.0.1)` | **Bug Fixes & Optimizations**: Perbaikan bug, styling CSS, atau optimasi internal yang sepenuhnya backward-compatible. | - Perbaikan visual garis takikan chamfer atau scrollbar.<br>- Penyesuaian timing debounce WebSocket di `score-viewer`.<br>- Optimasi query SingleFlight atau perbaikan tie-breaker edge cases. |

---

## 🌐 3. Arsitektur Multi-Repositori & Git Tags

Ekosistem Sangsakala terdiri dari **6 repositori mandiri** yang masing-masing memiliki siklus hidup (lifecycle) git tersendiri:

| Sub-Project | Branch Resmi | Target VPS | Git Tag Prefix |
| :--- | :---: | :--- | :---: |
| **`sangsakala-web`** | `main` | `/home/sangsakala/sangsakala-web` | `vX.Y.Z` |
| **`score-viewer`** | `master` | `/home/sangsakala/score-viewer-ihc` | `vX.Y.Z` |
| **`sangsakala-admin`** | `master` | `/home/sangsakala/sangsakala-admin` | `vX.Y.Z` |
| **`sangsakala-api`** | `master` | `/home/sangsakala/sangsakala-api` | `vX.Y.Z` |
| **`sangsakala-socket`** | `master` | `/home/sangsakala/sangsakala-socket` | `vX.Y.Z` |
| **`sangsakala-wabot`** | `master` | `/home/sangsakala/sangsakala-wabot` | `vX.Y.Z` |

Setiap kali terjadi rilis baru, dibuat Git Tag teranotasi:
```bash
git tag -a v2.0.1 -m "Release v2.0.1: [Ringkasan Perubahan]"
git push origin <branch> --tags
```

---

## 🛠️ 4. Tooling Otomasi: `version.ps1` & `deploy.ps1`

### 1. Audit Status Versi Seluruh Ekosistem:
```powershell
.\version.ps1 status
```
Menampilkan tabel status seluruh 6 repositori: nama project, branch, versi `package.json`, git tag terbaru, status git (clean/dirty), dan status ketersediaan `CHANGELOG.md`.

### 2. Menaikkan Versi (Bump):
```powershell
# Bump PATCH pada subproject tertentu:
.\version.ps1 bump api patch -Message "fix SingleFlight lock edge-case"

# Bump MINOR dan langsung push tag ke GitHub:
.\version.ps1 bump web minor -Message "tambah modul unduh sertifikat PDF" -Push

# Bump MAJOR pada seluruh ekosistem:
.\version.ps1 bump all major -Message "migrasi protokol real-time generasi 3"
```
Skrip `version.ps1` secara atomik akan:
1. Memperbarui field `"version"` di `package.json`.
2. Menambahkan entri baru pada `CHANGELOG.md` sesuai format Keep a Changelog.
3. Melakukan git commit `chore(release): vX.Y.Z - <Message>`.
4. Membuat git tag `vX.Y.Z`.

### 3. Deploy dengan Bump Otomatis:
```powershell
# Deploy score-viewer dengan auto-bump patch:
.\deploy.ps1 score "fix(ui): border chamfer" -Bump patch -Verification "Build lolos; visual rapi"

# Deploy sangsakala-api dengan auto-bump minor:
.\deploy.ps1 api "feat: export rekap endpoint" -Bump minor -Verification "Curl HTTP 200 OK"
```

---

## 📢 5. Standar Notifikasi WhatsApp WABOT

Setiap deployment yang dijalankan melalui `deploy.ps1` akan membaca versi dari `package.json` dan menyertakannya di dalam laporan ke WAG DEPLOY NOTIFICATION (`120363432450781594@g.us`):

```
*_[miqbalfr12/score-viewer-sangsakala:master (v2.0.0)]_* ``Deploy Berhasil``
> *Version:* v2.0.0
> *Pusher:* miqbalfr12
> *Status:* Production Active (PM2: score-viewer)
```

---

## 📋 6. Standar Penulisan `CHANGELOG.md`

Setiap repositori wajib memelihara `CHANGELOG.md` berstandar **Keep a Changelog**:
- `### Added` untuk fitur-fitur baru.
- `### Changed` untuk perubahan fungsionalitas yang ada.
- `### Deprecated` untuk fitur yang segera dihapus.
- `### Removed` untuk fitur yang telah dihapus.
- `### Fixed` untuk perbaikan bug.
- `### Security` untuk perbaikan celah keamanan.
