# 🌐 INTEGRATION FLOW — Arsitektur & Siklus Hidup Ekosistem Sangsakala

> **Status**: Aktif (Living Document)  
> **Tanggal Dibuat**: 25 September 2026  
> **Terakhir Diperbarui**: 21 Oktober 2026 (Gen-2 PostgreSQL 16 SSOT: Universal multi-target scoring, auto-focus scorecard & batch multi-rambahan submission, deprecation of allowRunnerManualRambahan, async 5-tier socket auth)  
> **Tujuan**: Memetakan komunikasi lintas-layanan, siklus hidup data *End-to-End*, serta menyoroti celah teknis (Tech Debt) dari keseluruhan ekosistem.

---

## 🔄 1. End-to-End Data Lifecycle (Pipeline Utama)

Data mengalir melintasi boundaries keenam sub-project mulai dari atlet mendaftar hingga hasil skor tertayang di proyektor.

### Fase 1: Pendaftaran Atlet & Pembayaran Gateway (sangsakala-web ➔ doku ➔ api ➔ wabot)
1. **Sisi Klien (`sangsakala-web`)**: Atlet mengisi formulir (Individu/Kolektif). Validasi KTA FESPATI dilakukan secara *live* melalui API `GET /kta/verify/:ktaNumber` (dengan debouncing 300ms dan *fallback* aman ke dataset lokal). Pada halaman detail event (`/events/[slug]`), instruksi "Rekening Resmi Pendaftaran" secara otomatis disembunyikan jika `paymentMethod === 'PAYMENT_GATEWAY'`, mencegah atlet melakukan transfer manual di luar flow resmi.
2. **Review & Kebijakan Turnamen**: Di halaman `/checkout/review`, sistem memeriksa konfigurasi turnamen (`ktaRequirement` & `paymentMethod`).
   - Penegakan Metode Pembayaran: Bila `paymentMethod` bernilai `PAYMENT_GATEWAY`, sistem hanya menampilkan opsi DOKU Checkout (opsi manual disembunyikan). Bila `MANUAL`, sistem hanya menyajikan instruksi transfer bank manual. Bila `HYBRID`, kedua metode ditampilkan sebagai opsi pilihan.
   - Deteksi Bundling KTA: Bila turnamen berstatus *Hybrid/Required*, atlet dengan status KTA aktif langsung berhak atas `evaluationTag` (contoh: "SELEKCAB") dan bebas biaya KTA tambahan. Atlet berstatus KTA kadaluwarsa (`BERAKHIR`) ditawarkan perpanjangan KTA (+Rp 80.000). Sedangkan atlet umum / non-KTA (mengisi `-`) ditawarkan pembuatan KTA baru FESPATI Garut (+Rp 125.000). Khusus pendaftaran *Kolektif*, pemilihan bundling KTA (Buat Baru / Perpanjang / Lewati) dievaluasi dan dapat dipilih secara independen per individu atlet.
3. **Validasi Harga & Sesi Pembayaran DOKU**: Server Action `submitOrder.ts` memvalidasi harga total secara aman di server (termasuk mengakumulasikan biaya bundling KTA dari tiap atlet yang memilih opsi tersebut) dan menyimpan pendaftar ke PostgreSQL via `sangsakala-api` (`POST /register`). Bila metode pembayaran adalah `PAYMENT_GATEWAY`, sistem menerbitkan sesi pembayaran DOKU Checkout (`POST /payments/checkout` atau `POST /payments/bundle-checkout` dengan `bundleItems` yang merangkum seluruh atlet yang memilih KTA). Jika terjadi kegagalan gateway, sistem menampilkan pesan error tegas dan tidak mengalihkan pengguna ke metode manual tanpa izin.
4. **Modal Pembayaran In-Page (Jokul Checkout) & Token Callback Aman**: Klien langsung membuka popup pembayaran Jokul (`loadJokulCheckout(paymentUrl)`). Peserta dapat membayar via QRIS, Virtual Account, atau E-Wallet tanpa meninggalkan situs. Bila dialihkan ke URL sukses, DOKU callback menyertakan HMAC-SHA256 unguessable token (`&success=...&inv=...`). Halaman sukses otomatis menyembunyikan opsi upload bukti transfer manual jika menggunakan `PAYMENT_GATEWAY`, menggantinya dengan tombol "BUKA DASHBOARD PESERTA/KONTINGEN" (dengan tautan dinamis `peserta=P-XXXXXX` jika 1 peserta atau `kolektif=ORD-XXXXXX` jika > 1 peserta tanpa karakter ilegal), memvalidasi `orderParam` URL secara presisi terhadap database dan membuang cache `localStorage` yang tidak cocok (*stale order protection*), serta menyembunyikan tombol popup pembayaran DOKU jika status pesanan telah lunas.
5. **Webhook Notifikasi DOKU (`POST /payments/doku-notify`) & Auto-Rekonsiliasi**: Saat pembayaran berhasil, DOKU mengirim webhook callback yang diverifikasi secara kriptografis (`crypto.timingSafeEqual`). Selain webhook, endpoint `GET /payments/check-doku/:invoiceNumber` dilengkapi mekanisme **Auto-Reconciliation** aktif: jika status lokal masih `WAITING_PAYMENT`, backend langsung meng-query status transaksi ke DOKU API (`dokuService.checkOrderStatus()`). Jika transaksi telah `SUCCESS`, status database PostgreSQL otomatis dilunaskan (`LUNAS`), nomor dada diterbitkan, dan proses aktivasi bundling KTA langsung dieksekusi secara instan.
6. **Pembayaran Sebagian (Partial Payment) & Status Derivatif `SEBAGIAN_LUNAS`**: Panitia dapat melunaskan sebagian kategori/atlet dalam satu order kolektif secara manual via dashboard sebelum peserta menyelesaikan sisa tagihan via DOKU. Endpoint evaluasi order (`sangsakala-api/src/routes/register.ts`) menghitung `totalTagihan`, `totalLunas`, dan `totalBelumBayar` per order, lalu menurunkan status gabungan `LUNAS` / `SEBAGIAN_LUNAS` / `PENDING` **tanpa pernah menulis `SEBAGIAN_LUNAS` ke kolom database** — status ini murni hasil kalkulasi respons API (lihat §6.D `participant_categories` di `MASTER_ARCHITECTURE.md`). Dashboard kolektif (`CollectiveDashboard.tsx`) dan perorangan (`ParticipantDashboard.tsx`) menampilkan badge status per kategori beserta banner "Sisa Tagihan Belum Lunas", dan tombol DOKU mengarah ke nominal `totalBelumBayar` yang sudah disesuaikan — bukan nominal tagihan awal.
7. **Guard Invoice Usang & Validasi Nominal Pelunasan**: Karena sisa tagihan bisa berubah di tengah jalan (pelunasan parsial manual oleh panitia), dua lapis pertahanan diterapkan di `sangsakala-api/src/routes/payments.ts`:
   - **Saat penerbitan**: `POST /payments/checkout` dan `POST /payments/bundle-checkout` menolak menyajikan ulang invoice `WAITING_PAYMENT` lama bila nominalnya (`existingTx.amount`) tidak lagi sama dengan sisa tagihan terkini (`payableAmount`); invoice baru diterbitkan dengan nominal yang benar.
   - **Saat pelunasan**: `fulfillEventRegistrationPayment` (dipanggil oleh webhook DOKU maupun auto-reconciliation) membandingkan nominal yang benar-benar dibayar dengan sisa tagihan aktual saat itu. Kurang bayar → pelunasan otomatis **dibatalkan**, WAG panitia menerima alert "PEMBAYARAN KURANG". Lebih bayar → pelunasan tetap **dijalankan** (peserta tidak dirugikan), WAG panitia menerima alert "KELEBIHAN BAYAR" untuk rekonsiliasi manual. Ini menutup risiko invoice DOKU lama (`WAITING_PAYMENT`, berlaku 2 jam sejak terbit) yang tetap bisa dibayar oleh peserta via tautan WhatsApp lama meski sisa tagihan ordernya sudah berubah.
8. **Dashboard & Sensing Status Pembayaran (`score-viewer`)**: Pada dashboard kontingen (`CollectiveDashboard`) maupun perorangan (`ParticipantDashboard`), bila `paymentMethod === 'PAYMENT_GATEWAY'`, sistem menampilkan kartu pembayaran online DOKU dengan tombol "BUKA POPUP PEMBAYARAN DOKU" dan tombol "CEK STATUS PEMBAYARAN", serta menyembunyikan instruksi transfer rekening bank manual dan dropzone upload bukti transfer. Dashboard juga secara transparan menampilkan rincian bundling KTA FESPATI (Pembuatan Baru / Perpanjangan, biaya, dan status pengajuan) pada setiap kartu atlet.
9. **Notifikasi WhatsApp (*Fire-and-Forget*)**: Notifikasi pendaftaran baru dan rincian transaksi dikirim secara asinkron via `sangsakala-wabot`. Saat pembayaran terkonfirmasi lunas melalui webhook atau auto-reconciliation, pesan konfirmasi otomatis dikirim ke nomor WhatsApp pendaftar dengan rincian lengkap peserta (Asal Sekolah, NISN, Kategori, Layanan KTA) serta tautan dinamis yang mengarah langsung ke dashboard peserta tunggal (`https://<event-slug>.sangsakala.com/dashboard?peserta=P-XXXXXX`) jika peserta berjumlah 1 orang, atau ke dashboard kontingen kolektif (`https://<event-slug>.sangsakala.com/dashboard?kolektif=ORD-XXXXXX`) jika peserta lebih dari 1 orang. Sistem juga secara otomatis mengirimkan notifikasi uang masuk lunas ke WhatsApp Group Panitia Event (`120363429580179622@g.us`) dengan format rincian lengkap peserta dan breakdown bundling KTA, serta tembusan laporan real-time pengajuan KTA langsung ke WhatsApp Group Pengurus FESPATI Garut (`120363428855563202@g.us`) lengkap dengan informasi klub/kontingen atlet yang akurat. Jika layanan bot sedang offline, transaksi tetap aman tersimpan di basis data tanpa *data loss*.

### Fase 2: Alokasi G-BT / Gelombang & Bantalan (sangsakala-admin ➔ api)
1. **Dashboard Panitia (`sangsakala-admin`)**: Admin yang telah terautentikasi (JWT/PIN Master) membuka menu manajemen *Slot & G-BT*.
2. **Pembuatan Matriks**: Dashboard memanggil endpoint `sangsakala-api` untuk men-*generate* matriks slot (Gelombang, Bantalan, Target). Algoritma ini menentukan siapa memanah kapan dan di mana.
3. **Cetak & QR Code**: Dashboard men-generate tiket *barcode/QR* untuk atlet berdasarkan *Unique ID* / G-BT.

### Fase 3: Skoring Lapangan (score-viewer ➔ socket ➔ api)
1. **Runner Upload Bebas Rambahan (`score-viewer` `/runner`)**: Di lapangan, *Runner* memindai QR Code atlet menggunakan *Caesar Cipher -3*, memotret lembar *scorecard* fisik, dan menekan upload. Runner beroperasi secara **bebas rambahan** tanpa blokade rambahan socket (fitur usang `allowRunnerManualRambahan` telah dicabut permanen dari Controller). Foto scorecard dapat memuat satu rambahan atau beberapa rambahan akumulasi sekaligus.
2. **BFF Relay & Queue Supersede**: API *Next.js* BFF di `score-viewer` memvalidasi PIN panitia dan meneruskan (proxy) fail gambar ke `sangsakala-api` (`POST /queue/upload`). Backend menerapkan logika **Queue Supersede**: jika atlet yang sama di-upload ulang saat antrean sebelumnya masih berstatus `PENDING`, foto baru otomatis menggantikan antrean lama tanpa duplikasi baris. Gambar disimpan fisik di disk `/uploads/scorecards/` (disajikan langsung via Nginx static zero-copy) dan dicatat di *PostgreSQL* `score_queue`.
3. **Notifikasi Antrean (`sangsakala-socket`)**: Setelah upload berhasil, client meng-*emit* *event* `new_queue_item` ke *Socket*.
4. **Data Entry, Mutex Lock & Smart Auto-Focus (`score-viewer` `/data-entry`)**: *Data Entry* melihat antrean baru. Saat akan mengisi data, *Data Entry* meng-*emit* `lock_item` ke `sangsakala-socket` (sistem *Redis Mutex*). Layar *Data Entry* lain akan menampilkan badge "🔒 Dikerjakan [Nama]". Foto dimuat instan via Nginx zero-copy. Workstation otomatis menarik riwayat skor atlet (`/api/participant-scores`), melakukan *pre-fill* pada rambahan yang sudah tersimpan, mendeteksi rambahan kosong pertama (`firstUnfilledRambahan`), dan secara otomatis mengarahkan kursor/fokus (**Smart Auto-Focus**) ke rambahan tersebut.
5. **Batch Multi-Rambahan Simultaneous Input & Anti-Data-Loss**: Operator data-entry tidak dibatasi hanya mengisi satu rambahan per submit. Operator dapat mengisi, memeriksa, atau memodifikasi beberapa rambahan sekaligus dalam satu antarmuka (`rambahansPayload: { rambahan: number; scores: string[] }[]`). Sistem mendukung adaptive keypads untuk 5 jenis sasaran FESPATI. Jika foto lembar skor buram atau tidak terbaca, operator dapat menekan tombol `[📷 Foto Buram / Lewati]` (`POST /api/skip-queue`) untuk melepaskan antrean tanpa menyimpan data keliru. Jika terjadi kendala jaringan, antarmuka mempertahankan draft lokal (*Anti-Data-Loss*) dan menolak me-reset form.
6. **Input Skor Atomik & Cache Invalidation**: Saat operator menekan tombol simpan, seluruh matriks rambahan dikirim ke `sangsakala-api` (`POST /scores/input`) via BFF. Di dalam transaksi database atomik PostgreSQL (`await db.transaction()`), backend mengeksekusi *pessimistic lock* / UPSERT pada `score_records`, mengkalkulasi ulang peringkat sesuai hierarki 5 target face FESPATI, memperbarui status antrean menjadi `COMPLETED`, membuang cache memori `viewerCache`, dan memicu sinyal `POST /clear-cache` (dengan `x-socket-secret`) ke `sangsakala-socket`.

### Fase 4: Klasemen Live (api ➔ socket ➔ proyektor / web)
1. **Kalkulasi & Sinkronisasi**: Endpoint `sangsakala-api` mengkalkulasi skor baru dan memperbarui *ranking*. Backend kemudian memicu `/clear-cache` internal ke `sangsakala-socket`.
2. **Broadcast Update**: `sangsakala-socket` menyebarkan *event* `livescore_updated` ke semua *client* yang terhubung (termasuk Proyektor di `/`).
3. **Re-fetch Next.js**: Halaman *Live Scoreboard* publik (`score-viewer` `/`) yang mendengarkan *socket* akan menjalankan *debounce 300ms* dan memanggil `router.refresh()`. *Server Component Next.js* lalu me-refetch data segar dari API dan melakukan *re-render* dengan animasi *Framer Motion*.

### Fase 5: Skoring Lanjutan & Evaluasi Babak Aduan Dinamis (score-viewer ➔ api ➔ socket ➔ admin)
1. **Input Skor Aduan Transaksional**: Wasit meja lapangan menginput nilai panah aduan via `score-viewer` (`/data-entry`). Request diteruskan ke `sangsakala-api` (`POST /scores/input`) dalam bungkus atomik `await db.transaction()`.
2. **Kumulatif `SUM` & Tie-Breaker Universal**: API menjumlahkan seluruh rambahan aktif atlet (`R1 + R2 + ...`), membandingkan total, dan mengevaluasi deret panah pemecah seri (`+/6/5` vs `10/9/8` vs `2/1` vs `1`) sesuai profil `target_face_type`.
3. **Peralihan Dinamis (*Dynamic Winner Switching*)**: Jika skor rambahan kedua membalikkan posisi atlet, `winnerId` otomatis berpindah ke atlet yang memimpin dan slot pertandingan lanjutan langsung diperbarui.
4. **Auto-Advance Bracket Database**: Fungsi `autoAdvanceAduanBracket` otomatis memajukan atlet pemenang ke slot match berikutnya (`participantAId` / `participantBId`), serta menempatkan atlet yang kalah di semifinal ke match Perebutan Juara 3.
5. **Early Finalize & Podium Kunci**:
   - Jika pertandingan selesai dalam 1 rambahan, admin dapat menekan `[⚡ Sahkan Selesai]` atau `[⚡ Sahkan Hasil Final & Kunci Podium]` (`POST /admin/gbt/aduan/matches/:id/finalize-early` & `POST /admin/gbt/aduan/categories/:catId/finalize-final`) untuk menutup match dan mengunci podium juara ke tabel `rankings`.
6. **Bagan Re-Seeding dari Eliminasi**: Bila hasil peringkat eliminasi berbeda dengan kualifikasi, admin dapat menyinkronkan bagan via `POST /admin/gbt/aduan/categories/:catId/reseed`.

---

## 🗺️ 2. Peta Komunikasi Lintas Layanan & Topologi

Sistem berinteraksi menggunakan pola *Backend-For-Frontend* (BFF), *REST proxy*, dan *WebSocket* waktu-nyata:

- **Nginx Static Proxy**: Gambar-gambar *scorecard* diputar langsung (*bypass*) oleh Nginx dari `/uploads/` di *filesystem*, menghindari beban *serving static* pada aplikasi *Bun*.
- **API sebagai Source of Truth Database**: `sangsakala-api` adalah satu-satunya entitas yang berkomunikasi secara mutlak dengan basis data PostgreSQL.
- **BFF / Proxy Fallback (`score-viewer/api` & `sangsakala-web/actions`)**: Mencegah kebocoran rahasia (*API URL*, *Socket Secret*, *PIN*) ke peramban pengguna. `sangsakala-web` dan `score-viewer` tidak lagi memiliki fallback Google Sheets — seluruh jalur BFF murni direct ke `sangsakala-api` (PostgreSQL SSOT). Lihat §3.G (Pemusnahan Total GAS — SELESAI 100%). *Dead Letter Queue* (*DLQ*) proxy di `sangsakala-socket` tetap aktif sebagai endpoint (`GET/POST/DELETE /dlq`) meski auto-retry-nya sudah dinonaktifkan.
- **Pusat Sinkronisasi Socket (`sangsakala-socket`)**: Mutex lock pengerjaan antrean (`lock_item`/`unlock_item`) sudah dieksternalisasi ke **Redis** via operasi atomik `SETNX` dengan TTL auto-expire, bukan lagi `activeLocks` murni di RAM (lihat §3.D — sudah RESOLVED). Server tetap memiliki *in-memory fallback store* (`memLocks`, `memSockLocks`) yang aktif otomatis hanya bila koneksi Redis gagal, agar sistem tidak lumpuh total saat Redis down. Socket juga menyinkronkan fase *Rambahan*/*Tanding* via event `set_global_state` / `global_state_changed`.

---

## ⚠️ 3. Celah Teknis (Tech Debt) & Rekomendasi Arsitektur

Berdasarkan analisis silang keenam repositori, berikut risiko dan celah kritis yang harus diatasi:

### A. [RESOLVED] WA Bot Fragility Menghambat Registrasi (`sangsakala-web`)
- **Status**: Selesai di-refactor (*Fire-and-forget implementation*). Notifikasi WA dieksekusi secara asinkron pasca-PostgreSQL berhasil menyimpan data pendaftaran. Tidak ada lagi *data loss*.
- **Masalah Lama**: Jika proses `sangsakala-wabot` gagal (misalnya karena nomor HP tidak terdaftar di WA, bot *terputus*, atau sesi mati), fungsi melakukan *early return error*. Akibatnya, data pendaftaran atlet TIDAK TERSIMPAN ke dalam basis data PostgreSQL meskipun mereka sudah selesai mengisi seluruh borang.

### B. [RESOLVED] Migrasi KTA Dinamis ke PostgreSQL & Live API (`sangsakala-api` & `sangsakala-web`)
- **Status**: Selesai diselesaikan secara menyeluruh.
- **Masalah Lama**: `fespati-garut-members.json` dibundel bersama *build* situs web (~42KB). Jika ada penambahan anggota FESPATI baru, keseluruhan proyek Next.js harus di-*rebuild* dan di-*deploy* ulang ke VPS.
- **Implementasi**: Seluruh data anggota resmi FESPATI (163 anggota awal) telah dimigrasikan ke tabel PostgreSQL `kta_members`. Disediakan endpoint publik `GET /kta/verify/:ktaNumber` dengan *caching & debouncing* di frontend, serta portal KTA mandiri di `sangsakala-web` (`/kta`) dan dashboard manajemen panitia di `sangsakala-admin` (`/kta`) untuk approval aktivasi, perpanjangan, dan suspend KTA. Registrasi Next.js kini sepenuhnya independen dari berkas statis lokal.

### C. [RESOLVED] Keamanan Token Admin (`sangsakala-admin`)
- **Status**: Selesai diaudit dan diperbaiki (Oktober 2026). Terverifikasi di kode `sangsakala-admin/middleware.ts` dan `sangsakala-admin/lib/api.ts`.
- **Masalah Lama**: Middleware Next.js Edge memeriksa token admin via remote HTTP subrequest ke `sangsakala-api` (`GET /auth/verify`). Jika API *offline* atau *timeout* (>3 detik), blok `catch` bersifat **fail-open** — meloloskan request ke halaman terproteksi tanpa verifikasi JWT. Cookie juga tidak menggunakan flag `HttpOnly` karena di-set via `document.cookie` oleh `syncAdminCookie()`.
- **Implementasi Perbaikan**:
  1. **Fail-closed middleware**: Blok `catch` pada rute terproteksi diubah dari `NextResponse.next()` menjadi `NextResponse.redirect("/login")` dengan pembersihan cookie — sehingga jika API tidak dapat dihubungi, akses ditolak.
  2. **Backend sebagai dinding pertahanan utama**: Seluruh endpoint mutasi di `sangsakala-api` (`/admin/*`, `/kta/admin/*`, dsb.) menerapkan middleware Hono `requireAuth` & `requireRole` yang memverifikasi signature JWT secara kriptografis menggunakan `verifyAccessToken(token)`. Bahkan jika penyerang lolos dari frontend, panggilan data API tetap ditolak HTTP 401.
  3. **Client-side interceptor**: `fetchApi()` di `lib/api.ts` membersihkan token dan redirect ke `/login` pada HTTP 401, sebagai lapisan pertahanan tambahan.
- **Catatan**: Cookie `sangsakala_admin_token` tetap non-`HttpOnly` karena arsitektur SPA murni client-rendered (tanpa Server Actions). Risiko XSS dimitigasi oleh kebijakan CSP dan sanitasi input di level framework Next.js/React.

### D. [RESOLVED] Race Condition pada RAM Socket (`sangsakala-socket`)
- **Status**: Selesai dieksekusi dengan eksternalisasi sistem Mutex Lock ke **Redis**. Terverifikasi di kode (`sangsakala-socket/server.js`).
- **Masalah Lama**: Mekanisme pengerjaan (`activeLocks`) disimpan murni pada *RAM/Object Javascript*. Apabila peladen *Node.js* (*PM2*) memulai ulang (*restart*), seluruh informasi kunci antrean seketika hilang. Selain itu, pengerjaan serentak yang intens berisiko menimbulkan *race condition* penimpaan properti sub-milidetik, sehingga satu antrean bisa dikerjakan 2 orang sekaligus.
- **Implementasi**: Integrasi *ioredis* dengan memanfaatkan operasi atomik `SETNX`. Penguncian kini terjadi di level sistem memori Redis secara instan dengan *bounce-back* (penolakan) bagi panitia kedua yang mengklik di saat bersamaan. Ditambahkan juga sistem auto-expire (TTL 5 menit) dan pembersihan otomatis saat klien terputus secara tidak normal. **Catatan**: server tetap menyediakan *in-memory fallback store* (`memLocks`/`memSockLocks`) yang hanya aktif otomatis saat koneksi Redis gagal — ini desain resiliensi yang disengaja, bukan regresi ke pola lama.

### E. [RESOLVED] Polusi Kode Fallback GAS pada Jalur Pendaftaran (`sangsakala-web`)
- **Status**: Selesai dibersihkan 100%. Server Action `submitOrder.ts` telah di-rename menjadi `submitRegistration()` di `submitOrder.ts`, `donation`, dan `review`. 100% menyimpan ke PostgreSQL via `POST /register`; tidak ada lagi panggilan jaringan ke domain Google di jalur ini.

### F. [RESOLVED] Spam Abuse pada Pengecekan WA (Potensi Celah Masa Depan)
- **Status**: Selesai dimitigasi. Telah diimplementasikan *In-Memory Rate Limiter* pada Server Action `verifyWaNumber.ts`.
- **Masalah Lama**: Fitur *cek validitas nomor WA secara real-time* di frontend sangat berisiko disalahgunakan (spamming/DDoS) oleh orang iseng yang mencoba memvalidasi sembarang nomor.
- **Implementasi**: Tiap *IP Address* dibatasi hanya boleh melakukan pengecekan nomor WA sebanyak maksimal 5 kali dalam rentang waktu 10 menit. Jika melebihi batas, *frontend* akan menerima respons penolakan untuk mencegah infrastruktur *bot* kelebihan beban.

### G. [RESOLVED] Pemusnahan Total Fallback Google Sheets & Proxy (Tahap 1-4 Tuntas)
- **Status**: **Selesai 100% (Tahap 1 s/d 4 Tuntas di Seluruh Ekosistem).**
- **Implementasi**:
  1. **`sangsakala-web`**: Penamaan legacy `submitToGoogleSheets` diganti menjadi `submitRegistration()`.
  2. **`sangsakala-api`**: Seluruh pemanggilan `enqueueGasSync()` dicabut dari 16 route handler. File `src/lib/gas.ts`, `src/workers/gas-sync.worker.ts`, dan skrip migrasi `migrate-sheet.ts` telah dipindahkan ke `/archive/scripts/gas/`. Endpoint `/admin/sync-*` dinonaktifkan (HTTP 410 Gone).
  3. **`score-viewer`**: Seluruh fallback Google Sheets CSV/API (`dashboard-data`, `timeline`, `update-wilayah`, `input-score`, `pending-validations`, `get-score-queue`, `runner-history`, `athlete-scores`, `collective-scores`, `absen-scanner`, `validate-payment`) dicabut total dan beralih murni direct ke `sangsakala-api` (PostgreSQL SSOT).
  4. **`sangsakala-socket`**: Endpoint `GET /proxy` dipensiunkan (HTTP 410 Gone), SSRF risk tereliminasi. Mekanisme `memoryCache`, `KUMPULAN_SHEET`, dan debounced Google pre-warm logic di `scheduleRefresh` dicabut. Emit live score disiarkan instan.
- **Hasil**: Sistem 100% terbebas dari dependensi Google Sheets & GAS, menjaga konsistensi data PostgreSQL 16 tanpa risiko stale data atau celah SSRF.

### H. [RESOLVED] Desinkronisasi Bracket Aduan, Auto-Advance, & Multi-Target Face Scoring (Pasca-Selekcab Garut 2026)
- **Status**: **Selesai 100% (Oktober 2026).**
- **Masalah Lapangan**: Pada event Selekcab Garut 2026, skor aduan seri tidak memutus tie-breaker otomatis; semifinal tidak memajukan pemenang ke slot match final emas dan perebutan juara 3 di database; match yang selesai 1 rambahan dibiarkan pending sehingga podium kosong; sasaran non-Ring 6 (Mega Mendung, Ring Puta, Puta) tidak didukung antarmuka keypad; serta foto rambahan kualifikasi bocor ke modal aduan di queue validator.
- **Implementasi**:
  1. **Universal Multi-Target Scoring Engine (`scoring.ts`)**: Mendukung 5 tipe sasaran (`RING_6`, `RING_5`, `MEGA_MENDUNG`, `RING_PUTA`, `PUTA`) dengan hierarki tie-breaker teruji 14/14 unit test lolos.
  2. **Database Bracket Auto-Advancement (`aduanAdvance.ts`)**: Otomatis mengisi slot peserta match babak berikutnya di PostgreSQL (`aduan_matches`), dengan routing semifinal pemenang ke Final Emas dan atlet yang kalah ke match Perebutan Juara 3.
  3. **Database Transaction Multi-Rambahan (`scores/input.ts`)**: Evaluasi kumulatif `SUM` seluruh rambahan aktif dalam transaksi database, mendukung *Dynamic Winner Switching* jika rambahan kedua membalikkan skor.
  4. **Early Match Finalize & Podium Kunci**: Endpoint `POST /admin/gbt/aduan/matches/:id/finalize-early` dan `POST /admin/gbt/aduan/categories/:catId/finalize-final` serta tombol UI di GbtAduan untuk mengesahkan match dan mengunci medali ke tabel `rankings`.
  5. **Aduan Re-Seeding**: Endpoint `POST /admin/gbt/aduan/categories/:catId/reseed` untuk menyusun ulang bagan aduan dari ranking tahap Eliminasi.
  6. **Role-Aware PIN Auth**: Prioritas pencocokan PIN berdasarkan role yang diminta dan compound cache key `${pin}:${role}` untuk mencegah runner terblokir oleh role lain.
  7. **Scorecard Verification Isolation**: Isolasi ketat `allRambahans` di modal antrean queue agar foto kualifikasi tidak bocor ke aduan, dan dukungan tombol validasi langsung dari Tab Aduan (Bagan).
- **Hasil**: Ekosistem siap menggelar kompetisi aduan dan multi-target face apapun tanpa intervensi database manual di lapangan.

### I. [RESOLVED] Pensiun Total Toggle allowRunnerManualRambahan & Workstation Data-Entry Modern
- **Status**: **Selesai 100% (Oktober 2026).**
- **Masalah Lama**: Pada arsitektur legacy, komandan di `/controller` menyalakan/mematikan toggle `allowRunnerManualRambahan` untuk menentukan apakah runner boleh memilih rambahan manual di ponsel mereka. Mekanisme ini memicu kebingungan operasional di lapangan karena runner sering terkunci rambahan tertentu, sementara di era Gen-2, runner memotret lembar fisik secara utuh tanpa perlu mengelola status rambahan.
- **Implementasi**:
  1. **Pencabutan Toggle di Controller (`score-viewer/app/controller/page.tsx`)**: Toggle dan handler `allowRunnerManualRambahan` dihapus tuntas dari antarmuka controller.
  2. **Deprekasi Kompatibel di Socket Server (`sangsakala-socket`)**: State `allowRunnerManualRambahan` di `state.json` didepresiasi agar tidak mengganggu klien lama jika ada.
  3. **Smart Auto-Focus & Pre-fill (`score-viewer/app/data-entry/page.tsx`)**: Workstation data-entry secara pintar mendeteksi rambahan kosong pertama (`firstUnfilledRambahan`) dan langsung memposisikan kursor/fokus pada rambahan tersebut, sembari memuat skor yang sudah tersimpan sebelumnya.
  4. **Batch Multi-Rambahan Input (`rambahansPayload`)**: Operator meja data-entry dapat menginput beberapa rambahan sekaligus dalam satu kali klik simpan. Backend `sangsakala-api` (`/scores/input`) memproses array rambahan secara atomik dalam transaksi database PostgreSQL tunggal.
- **Hasil**: Alur transkripsi nilai di lapangan menjadi 3x lebih cepat, fleksibel terhadap pengumpulan lembar skor bertahap maupun rapel, dan terbebas dari kendala sinkronisasi rambahan.
