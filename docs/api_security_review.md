# 🔍 Laporan Review API — score-viewer

> Diperiksa: 16 route + `lib/auth.ts` | Tanggal: 2026-09-02

---

## 🚨 Ringkasan Prioritas

| Level | Jumlah Temuan |
|---|---|
| 🔴 Kritis | 6 |
| 🟡 Sedang | 8 |
| ⚪ Rendah | 5 |

---

## 🔴 Masalah KRITIS

### 1. Endpoint Penting Tanpa Proteksi Sama Sekali

Lima endpoint berikut bisa dipanggil oleh **siapapun tanpa PIN atau token apapun**:

| Route | Risiko |
|---|---|
| `POST /api/validate-payment` | Siapapun bisa **menandai order LUNAS** dan memicu pengiriman E-Ticket via WhatsApp |
| `POST /api/reject-payment` | Siapapun bisa **menolak pembayaran** peserta manapun cukup dengan tahu Order ID |
| `POST /api/send-invoice` | Siapapun bisa **memicu kiriman WA** ke nomor HP manapun (potensi spam bot) |
| `GET /api/pending-validations` | Siapapun mendapat **dump data lengkap** semua peserta: nama, HP, email, status bayar, foto bukti |
| `POST /api/generate-qr-string` | Siapapun bisa **membuat QR Code palsu** untuk peserta manapun karena endpoint enkripsi QR tidak dilindungi |

> [!CAUTION]
> `pending-validations` + `reject-payment` + `validate-payment` adalah kombinasi paling berbahaya. Seseorang bisa membuka `pending-validations`, mendapat semua Order ID, lalu secara massal memvalidasi atau menolak seluruh pembayaran peserta.

---

### 2. Hardcoded Fallback Secrets / PIN

Jika file `.env` tidak ada atau variabel tidak di-set, kode akan **otomatis menggunakan nilai default berikut** yang sudah publik di kode:

| Variabel | Fallback Hardcoded |
|---|---|
| `MASTER_PIN` | `"082026"` |
| `PIN_ABSEN` | `"123456"` |
| `QR_SECRET` | `"sangsakala-secure-qr-2026"` |
| `WABOT_API_KEY` | `"SANGSAKALA_RAHASIA_123"` |
| Semua role PIN di `auth.ts` | `"123456"` |
| `GAS_URL` di `validate-payment` | `"https://script.google.com/macros/s/GANTI_DENGAN_URL_GAS_ANDA/exec"` (placeholder!) |

> [!CAUTION]
> Placeholder GAS_URL di `validate-payment` akan menyebabkan **silent failure** — endpoint terlihat sukses tapi tidak ada yang benar-benar diproses di Google Sheets.

---

### 3. `generate-qr-string` Tidak Dilindungi → QR Palsu Bisa Dibuat

Karena endpoint ini terbuka, siapapun bisa:
1. Panggil `POST /api/generate-qr-string` dengan ID peserta palsu/milik orang lain
2. Dapatkan QR code terenkripsi yang valid
3. Scan QR tersebut di absen scanner → peserta yang bukan dia ter-absen

---

## 🟡 Masalah SEDANG

### 4. `error.message` Bocor di 13 dari 16 Route

Hampir semua route mengembalikan pesan error internal seperti ini ke client:
```json
{ "success": false, "message": "Cannot read properties of undefined (reading 'ID Peserta')" }
```
Ini bisa membocorkan nama internal variabel, URL Google Sheets, atau library yang dipakai.

**Affected:** `absen-scanner`, `athlete-scores`, `dashboard-data`, `get-score-queue`, `input-score`, `pending-validations`, `reject-payment`, `runner-history`, `runner-upload`, `send-invoice`, `timeline`, `upload-bukti`, `validate-payment`.

---

### 5. `verify-pin` — Master PIN Bypass Role Check

Di endpoint `verify-pin`, jika login menggunakan master PIN, **role dikembalikan langsung dari input user**:
```ts
// User mengirim role: "admin" → role "admin" dikembalikan tanpa verifikasi
if (pin === masterPin) {
  return { success: true, role: role } // role dari request body!
}
```
Artinya siapapun yang tahu master PIN bisa mengklaim role apapun.

---

### 6. `runner-upload` — `ssId` Dikirim dari Client

Endpoint `runner-upload` menerima `ssId` (Spreadsheet ID) dari body request dan meneruskannya langsung ke Google Apps Script. Ini berarti runner bisa mengarahkan GAS untuk menulis ke spreadsheet manapun.

---

### 7. `validate-payment` — Crash jika `participants[]` Kosong

```ts
const participantPhone = participants[0].noKontak; // 💥 crash jika array kosong
```
Jika GAS mengembalikan data kosong, route ini akan crash dengan error 500.

---

### 8. `get-score-queue` — Off-by-One pada `rowIndex`

```ts
rowIndex: i + 1  // ❌ Harusnya i + 2 (header + 1-based index)
```
Ini menyebabkan skor ditulis ke baris yang salah di Google Sheets.

---

### 9. `dashboard-data` — Data PII Terekspos Tanpa Filter

Response dari endpoint ini mengembalikan **seluruh raw row CSV** termasuk nomor HP, email, dan data sensitif lainnya ke siapapun yang tahu Order ID atau Participant ID. Seharusnya hanya field yang dibutuhkan yang dikembalikan.

---

### 10. Tidak Ada Rate Limiting di Semua Endpoint

Endpoint PIN (`verify-pin`, `decode-qr`) bisa di-brute-force secara bebas karena tidak ada pembatasan jumlah percobaan.

---

## ⚪ Masalah RENDAH

### 11. Spreadsheet ID Hardcoded di Semua File

`"1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8"` muncul di hampir setiap route. Seharusnya diambil dari `process.env.MASTER_SPREADSHEET_ID`.

### 12. Debug `console.log` di `athlete-scores`

Ada log debug yang tertinggal dan akan muncul di production logs.

### 13. Eliminasi Match by Name, Bukan ID (`athlete-scores`)

Data eliminasi dicocokkan berdasarkan nama atlet, bukan ID. Jika ada 2 atlet nama sama, data bisa salah.

### 14. Tidak Ada Validasi MIME Type / Ukuran File

Upload di `absen-scanner`, `runner-upload`, dan `upload-bukti` tidak memvalidasi tipe file atau ukuran maksimum sebelum diproses.

### 15. `role` Tidak Divalidasi ke Allowlist di `verify-pin`

`role` yang dikirim user tidak dicek apakah termasuk nilai yang valid (`runner`, `data-entry`, dll).

---

## 📋 Rekomendasi Perbaikan (Urutan Prioritas)

1. **Lindungi endpoint kritis dengan PIN:** `validate-payment`, `reject-payment`, `send-invoice`, `pending-validations`, `generate-qr-string`
2. **Pindahkan Spreadsheet ID ke `.env`** dan hapus semua hardcoded value
3. **Ganti semua fallback secret** dengan `throw new Error("ENV var X tidak dikonfigurasi")`
4. **Sembunyikan `error.message`** — kembalikan pesan generic seperti `"Terjadi kesalahan internal"` ke client, log detailnya di server saja
5. **Fix `rowIndex`** di `get-score-queue`: ubah `i + 1` → `i + 2`
6. **Fix crash** di `validate-payment`: tambah null check sebelum akses `participants[0]`
7. **Hapus `ssId`** dari client-controlled body di `runner-upload`
8. **Tambah filter field** di `dashboard-data` — hanya return field yang dibutuhkan
9. **Hapus debug logs** di `athlete-scores`
