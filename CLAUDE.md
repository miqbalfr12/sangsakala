# 🤖 SANGSAKALA — CLAUDE / AI AGENT DIRECTIVES

> 🚨 **MANDATORY INSTRUCTION**:  
> Semua aturan operasional baku untuk AI Assistant di repositori ini telah didefinisikan secara resmi dan mengikat di file **[`AGENTS.md`](file:///d:/Baelz/Unduhan/Fespati%20Stuff/Sangsakala/AGENTS.md)**.
> AI WAJIB membaca dan mematuhi seluruh direktif di dalam `AGENTS.md` tanpa pengecualian!

---

## 🚨 3 ATURAN EMAS WAJIB (ZERO TOLERANCE):

1. **WAJIB BUMP VERSI PADA SETIAP PERUBAHAN KODE (SemVer 2.0.0)**:
   - DILARANG KERAS mengubah kode tanpa menaikkan versi (`package.json`) dan memperbarui `CHANGELOG.md`.
   - Gunakan `.\deploy.ps1 [target] -Bump [patch|minor]` atau `.\version.ps1 bump ...`.

2. **DILARANG KERAS MELAKUKAN DEPLOYMENT MANUAL (NO MANUAL VPS DEPLOY)**:
   - DILARANG melakukan SSH manual ke server untuk `git pull`, nano, rsync, atau restart PM2 secara manual.
   - SEMUA deployment WAJIB 100% menggunakan script terpadu:  
     `.\deploy.ps1 [target] -Message "..." [-Bump patch|minor] -Verification "..."`

3. **WAJIB FORMAT CHANGELOG DI AKHIR RESPONS**:
   - Setiap respons AI yang memodifikasi kode WAJIB menyertakan blok `## 📝 Changelog` di bagian paling akhir pesan dengan format link markdown yang dapat diklik (`file:///...`).

---

## 🛠️ Perintah Cepat (Quick Commands):
- **Cek Status Versi**: `.\version.ps1 status`
- **Deploy dengan Auto-Bump**: `.\deploy.ps1 <web|score|admin|api|socket|wabot|finance|all> "<pesan>" -Bump patch -Verification "<poin pengujian>"`
- **Audit PM2 VPS**: `.\deploy.ps1 status -Verification "<poin pengujian>"`
