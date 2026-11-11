# 🐛 Analisis Bug: "PEMBAYARAN KURANG Rp 190.000" untuk Order Rp 30.000

> **Status**: Menunggu Persetujuan untuk Eksekusi Fix  
> **Severity**: 🔴 CRITICAL — Menghalangi Pelunasan Otomatis (peserta bayar benar tapi ditolak sistem)  
> **Order Terdampak**: `ORD-1790998090131` (alif firmansyah, dewasa-pa, Rp 30.000)

---

## 🔍 1. Root Cause Analysis

### Fakta Temuan:
- Dashboard `/register/dashboard-data` menghitung **benar**: `totalTagihan: 30.000`, `bundleKta: false`, `ktaFee: 0`.
- Tapi fungsi **`fulfillEventRegistrationPayment()`** di [`payments.ts`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/sangsakala-api/src/routes/payments.ts#L937) menghitung **salah**: `outstandingBeforeFulfill = 190.000`.

### Bug #1: Name-Matching Fallback Terlalu Longgar (Baris 993-998)

```typescript
// payments.ts L993-998
const partNames = affectedParticipants.map((p) => (p.name || "").trim().toLowerCase());
if (relatedKtaMembers.length === 0 && partNames.length > 0) {
    const allMembers = await db.query.ktaMembers.findMany(); // ← SEMUA KTA MEMBER!
    relatedKtaMembers = allMembers.filter((m) =>
      partNames.includes((m.name || "").trim().toLowerCase())
    );
}
```

**Masalah**: Ketika order **tidak punya** KTA bundle (`bundleKtaMemberIds` kosong karena `INV-EVT-*`, bukan `INV-BDL-*`), kode melakukan fallback pencarian **SEMUA** `kta_members` berdasarkan kecocokan **nama**. Untuk peserta "alif firmansyah", ditemukan **2 entri** di database:

| # | ID | Name | Status | KTA Number |
|---|---|---|---|---|
| 1 | `44138441-...` | Alif Firmansyah | **ACTIVE** | `2011502339` |
| 2 | `7ad6e1da-...` | Alif Firmansyah | **EXPIRED** | `4011507053` |

### Bug #2: Mismatch Status String `"ACTIVE"` vs `"AKTIF"` (Baris 1036)

```typescript
// payments.ts L1034-1042
for (const km of relatedKtaMembers) {
    if (km.status !== "DALAM_PENGAJUAN" && km.status !== "AKTIF") {
        //                                          ^^^^^^^^
        //                  BUG: Database menyimpan "ACTIVE" (bahasa Inggris),
        //                       tapi filter membandingkan dengan "AKTIF" (bahasa Indonesia)!
        const isRenewal = Boolean(km.ktaNumber && km.ktaNumber !== "-" && km.ktaNumber !== "--");
        const ktaPrice = isRenewal ? 80000 : 125000;
        outstandingBeforeFulfill += ktaPrice;
    }
}
```

**Masalah**: KTA member #1 berstatus `"ACTIVE"` (Inggris, sesuai schema DB), tapi filter mengecek `!== "AKTIF"` (Indonesia). Karena `"ACTIVE" !== "AKTIF"` bernilai `true`, maka KTA member yang **sudah aktif** pun tetap dihitung biayanya!

### Kalkulasi Akhir yang Salah:
| Komponen | Nilai |
|---|---:|
| Kategori `dewasa-pa` (scoring event) | Rp 30.000 |
| KTA #1 "Alif Firmansyah" (ACTIVE, tapi lolos filter karena != "AKTIF") → renewal | + Rp 80.000 |
| KTA #2 "Alif Firmansyah" (EXPIRED, lolos filter) → renewal | + Rp 80.000 |
| **Total outstandingBeforeFulfill** | **Rp 190.000** |

Peserta membayar Rp 30.000 (benar), tapi sistem menganggap tagihan Rp 190.000 → `underpaidBlocked = true` → pelunasan otomatis **DIBATALKAN**.

---

## 🛠️ 2. Rencana Perbaikan (Plan)

### Fix A: Guard Hanya Hitung KTA Jika Order Memang Punya KTA Bundle

Di fungsi `fulfillEventRegistrationPayment()`, logika KTA bundling di guard nominal **harus terikat pada data transaksi aktual**, bukan fallback pencarian nama global.

**Strategi**: 
1. **Hapus fallback name-matching** di baris 993-998. Jika `bundleKtaMemberIds` kosong (tidak ada KTA bundle dalam transaksi), maka `relatedKtaMembers` tetap kosong → tidak ada biaya KTA yang ditambahkan.
2. Fallback pencarian nama hanya relevan di `dashboard-data` untuk **menampilkan informasi** KTA kepada peserta, bukan untuk memblokir pembayaran.

**Perubahan Kode**:
```diff
 // payments.ts ~L993-998
   const partNames = affectedParticipants.map((p) => (p.name || "").trim().toLowerCase());
-  if (relatedKtaMembers.length === 0 && partNames.length > 0) {
-    const allMembers = await db.query.ktaMembers.findMany();
-    relatedKtaMembers = allMembers.filter((m) =>
-      partNames.includes((m.name || "").trim().toLowerCase())
-    );
-  }
+  // DIHAPUS: Fallback name-matching dihilangkan di guard pembayaran.
+  // KTA bundling hanya dihitung jika secara eksplisit terdaftar di transaksi
+  // (bundleKtaMemberIds dari webhookPayload atau ktaMemberId di paymentTransactions).
+  // Pencarian nama global menyebabkan false-positive (misal: homonim atau
+  // KTA lama milik peserta yang tidak dipesan di order ini).
```

### Fix B: Perbaiki Status String Mismatch

**Perubahan Kode**:
```diff
 // payments.ts ~L1036
   for (const km of relatedKtaMembers) {
-    if (km.status !== "DALAM_PENGAJUAN" && km.status !== "AKTIF") {
+    if (km.status !== "DALAM_PENGAJUAN" && km.status !== "AKTIF" && km.status !== "ACTIVE") {
```

### Fix C: Cross-Verify dengan `bundleKtaIds` dari Transaksi

Tambahkan verifikasi bahwa KTA member yang dihitung biayanya memang **terdaftar di bundle transaksi order ini**:

```diff
 // payments.ts ~L1034-1042
   for (const km of relatedKtaMembers) {
-    if (km.status !== "DALAM_PENGAJUAN" && km.status !== "AKTIF") {
+    // Hanya hitung biaya KTA jika member ini memang bagian dari bundle transaksi order
+    const isInBundle = bundleKtaMemberIds.includes(km.id);
+    if (!isInBundle) continue;
+    if (km.status !== "DALAM_PENGAJUAN" && km.status !== "AKTIF" && km.status !== "ACTIVE") {
```

---

## 🎯 3. Rekomendasi Kombinasi Fix

> [!IMPORTANT]
> **Fix A + Fix B** adalah kombinasi yang paling aman dan menyeluruh:
> - **Fix A** menghilangkan fallback pencarian nama global yang berbahaya — ini root cause utama.
> - **Fix B** memperbaiki ketidakcocokan string status yang bisa menyebabkan KTA yang sudah aktif tetap ditagihkan.
> - **Fix C** adalah alternatif dari Fix A dengan pendekatan berbeda (whitelist via bundle IDs), tapi Fix A lebih bersih karena menghilangkan query `findMany()` yang tidak perlu di jalur kritis pembayaran.

### Dampak Fix:
- Order tanpa KTA bundle → `outstandingBeforeFulfill` hanya berisi harga kategori (Rp 30.000) → pembayaran Rp 30.000 langsung dilunaskan otomatis.
- Order dengan KTA bundle → `relatedKtaMembers` tetap terisi dari `bundleKtaMemberIds` (baris 987-992) → kalkulasi tetap benar.

### Versi Target:
- `sangsakala-api` v2.83.13 → v2.84.1 (PATCH — bugfix critical payment guard)

### Verifikasi Pasca-Fix:
1. Syntax check: `bun run --check src/index.ts`
2. Deploy via `.\deploy.ps1 api`
3. Uji ulang order `ORD-1790998090131`: lakukan pembayaran DOKU Rp 30.000 → harus LUNAS otomatis
4. Uji order dengan KTA bundle (misal `ORD-1790973025354`): pastikan outstanding tetap memperhitungkan KTA
