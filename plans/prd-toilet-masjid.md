# PRD: Sistem Pemantauan Kebersihan Toilet Masjid (IoT)

> Sumber: `plans/keputusan-desain-toilet-masjid.md` (hasil sesi grilling 12 Juni 2026 — semua keputusan sudah dikonfirmasi satu per satu).

## Problem Statement

Toilet masjid menjadi kotor secara tidak terduga mengikuti ritme jamaah — memuncak di waktu sholat, terutama Jumat — sementara pembersihan berjalan berdasarkan kebiasaan atau keluhan. Akibatnya marbot sering datang terlambat (toilet sudah bau dan jamaah sudah tidak nyaman) atau datang sia-sia (toilet masih bersih). Tidak ada cara mengetahui dari jauh: seberapa bau ruangan, berapa kali toilet dipakai sejak terakhir dibersihkan, apakah air tandon cukup, atau apakah lantai tergenang dan licin. Jamaah tidak punya saluran untuk melaporkan toilet kotor selain mencari marbot secara langsung, dan pengurus/takmir tidak punya data apa pun untuk mengevaluasi operasional kebersihan — padahal kebersihan toilet adalah salah satu wajah masjid yang paling dirasakan jamaah.

Tantangan tambahan yang membentuk solusi: ruangan toilet tidak memiliki stopkontak listrik (perangkat wajib baterai), lingkungan lembap karena berdampingan dengan area wudhu, dan biaya operasional harus mendekati nol karena didanai kas masjid.

## Solution

Sistem IoT dengan **2 node sensor bertenaga baterai** (satu per ruangan toilet pria & wanita) yang mengukur: indeks bau (VOC digital SGP40 + SHT31), jumlah pemakaian per bilik (reed switch pintu), okupansi ruangan (PIR), level air tandon (ultrasonik waterproof), dan genangan lantai (probe banjir). Node tidur dalam (deep sleep), bangun sesaat mencatat kejadian, dan mengunggah data tiap 5 menit via WiFi ke **Supabase**.

Logika di server memutuskan "perlu dibersihkan" lewat aturan transparan (bau melewati ambang ATAU pemakaian ke-N ATAU sudah T jam) dengan penahan saat ruangan ramai, lalu mengirim **notifikasi Telegram** ke marbot lengkap dengan alasan dan tombol konfirmasi "✅ Sudah Dibersihkan" — yang diverifikasi diam-diam oleh sensor (bau harus benar-benar turun). Pengurus memantau lewat **dashboard Next.js** (status live, grafik, laporan mingguan otomatis), dan jamaah dilibatkan lewat **halaman publik via QR** di pintu toilet untuk melihat status dan melapor satu ketukan. Sistem sadar jadwal sholat: mengingatkan pembersihan sebelum Jumatan dan menahan notifikasi di jam sholat. Biaya software Rp 0/bulan.

Alur data:
```
Node ESP32 (baterai, deep sleep, 2 ruangan + tandon)
        ↓  HTTPS tiap 5 menit / kejadian
Supabase Edge Function (validasi device → simpan → evaluasi aturan)
        ↓                              ↓
  Postgres + Realtime          State machine status ruangan
        ↓                              ↓
Dashboard Pengurus (Next.js)   Bot Telegram → Marbot (notif + tombol konfirmasi)
        ↑                              ↑
Halaman publik QR (jamaah: lihat status, lapor kotor)
```

---

## User Stories

### Marbot (petugas kebersihan)

1. Sebagai Marbot, saya ingin menerima notifikasi Telegram saat sebuah ruangan toilet perlu dibersihkan, lengkap dengan nama ruangan dan alasannya (bau tinggi / sudah dipakai N kali / sudah T jam), agar saya tahu harus ke mana dan mengapa tanpa berkeliling memeriksa.
2. Sebagai Marbot, saya ingin notifikasi ditahan selama ruangan masih ramai dipakai dan baru dikirim setelah sepi, agar saya tidak datang sia-sia saat jamaah sedang memakai toilet.
3. Sebagai Marbot, saya ingin menekan tombol "✅ Sudah Dibersihkan" langsung di pesan Telegram, agar konfirmasi selesai tanpa membuka aplikasi lain dan penghitung pemakaian/waktu ter-reset otomatis.
4. Sebagai Marbot, saya ingin mengisi checklist singkat opsional saat konfirmasi (sabun, tisu, gayung, dll.), agar perlengkapan yang habis tercatat meski tidak ada sensornya.
5. Sebagai Marbot, saya ingin diberi tahu ulang jika 30–45 menit setelah saya konfirmasi ternyata bau belum turun signifikan, agar pembersihan yang kurang tuntas bisa segera saya ulangi.
6. Sebagai Marbot, saya ingin menerima pengingat jika notifikasi pembersihan belum saya konfirmasi setelah beberapa waktu, agar tugas tidak terlewat saat saya sedang sibuk.
7. Sebagai Marbot, saya ingin menerima pengingat otomatis 45 menit sebelum sholat Jumat untuk membersihkan toilet dan mengecek air, agar toilet siap sebelum puncak kedatangan jamaah.
8. Sebagai Marbot, saya ingin diberi tahu saat level air tandon/bak di bawah ambang, agar saya bisa mengisi atau menyalakan pompa sebelum jamaah kehabisan air untuk istinja/wudhu.
9. Sebagai Marbot, saya ingin diberi tahu saat lantai terdeteksi tergenang, agar bahaya licin (terutama bagi jamaah lansia) dan kemungkinan keran bocor segera tertangani.
10. Sebagai Marbot, saya ingin diberi tahu saat baterai node lemah (<20%), agar saya bisa men-charge sebelum perangkat mati diam-diam.
11. Sebagai Marbot, saya ingin laporan "toilet kotor" dari jamaah diteruskan ke Telegram saya, agar keluhan sampai tanpa jamaah harus mencari saya.

### Pengurus / Takmir

12. Sebagai Pengurus, saya ingin login ke dashboard dan melihat status live semua ruangan (indikator Bersih / Perlu Perhatian / Kotor beserta angka bau, pemakaian, level air, baterai), agar kondisi toilet terpantau dari mana saja secara real-time.
13. Sebagai Pengurus, saya ingin melihat riwayat dan grafik indeks bau, jumlah pemakaian, dan level air per ruangan dengan anotasi waktu sholat, agar pola pemakaian (misal lonjakan ba'da Jumat) terlihat jelas.
14. Sebagai Pengurus, saya ingin menerima laporan mingguan otomatis via Telegram setiap Senin pagi (total pemakaian, frekuensi pembersihan, tren bau, kejadian air habis/banjir/laporan jamaah), agar saya bisa menilai operasional tanpa rajin membuka dashboard.
15. Sebagai Pengurus, saya ingin statistik waktu respons pembersihan di laporan ditampilkan sebagai agregat netral tanpa nama, agar evaluasi berjalan tanpa kesan memata-matai marbot.
16. Sebagai Pengurus, saya ingin mengubah ambang notifikasi (ambang bau, N pemakaian, T jam) dari dashboard, agar sistem bisa di-tuning tanpa menyentuh kode.
17. Sebagai Pengurus, saya ingin mode kalibrasi per ruangan di 2 minggu pertama (data terkumpul, notifikasi senyap, lalu usulan ambang berdasarkan data), agar ambang awal tidak asal tebak.
18. Sebagai Pengurus, saya ingin diberi tahu saat sebuah node tidak melapor lebih dari 15 menit, agar saya tahu sistem sedang buta sebelum berlangsung berhari-hari.
19. Sebagai Pengurus, saya ingin mengelola daftar penerima Telegram (menambah/menghapus marbot dan pengurus), agar pergantian petugas tidak membutuhkan programmer.
20. Sebagai Pengurus, saya ingin mengatur lokasi/kota untuk jadwal sholat, agar pengingat pre-Jumat dan penahan notifikasi akurat untuk masjid kami.
21. Sebagai Pengurus, saya ingin melihat daftar perangkat beserta statusnya (online/offline, level baterai, terakhir melapor), agar perawatan bulanan (charge baterai) terencana.
22. Sebagai Pengurus, saya ingin mengekspor data riwayat ke CSV, agar data bisa dianalisis atau diarsipkan di luar sistem.
23. Sebagai Pengurus, saya ingin hitungan pemakaian tidak hilang saat WiFi sempat putus (node menyimpan dan mengirim ulang), agar laporan tetap akurat meski koneksi tidak stabil.
24. Sebagai Pengurus, saya ingin menerima web push dari dashboard sebagai lapisan kedua untuk kejadian penting, agar tetap terinformasi meski jarang membuka Telegram.

### Jamaah

25. Sebagai Jamaah, saya ingin memindai QR di pintu toilet dan melihat status kebersihan tanpa login ("terakhir dibersihkan X menit lalu"), agar ada transparansi dan rasa percaya terhadap kebersihan masjid.
26. Sebagai Jamaah, saya ingin melaporkan toilet kotor dengan satu ketukan dari halaman QR tersebut (dengan pembatasan laju agar tidak disalahgunakan), agar saya bisa membantu tanpa memasang aplikasi apa pun.
27. Sebagai Jamaah, saya ingin laporan saya benar-benar memicu notifikasi ke marbot dan tercatat di riwayat, agar keluhan ditindaklanjuti dan terdata — bukan hilang begitu saja.

### Keandalan & Keamanan Sistem

28. Sebagai Pengurus, saya ingin data dari perangkat dengan kunci API tidak valid ditolak dan tercatat, agar data palsu/iseng tidak mencemari sistem.
29. Sebagai Pengurus, saya ingin notifikasi hanya terkirim saat status berubah (bukan berulang setiap 5 menit selama kondisi kotor), agar Telegram marbot tidak banjir pesan dan notifikasi tetap dianggap penting.

---

## Implementation Decisions

### Hardware (sudah final, koreksi dari ide awal)

- Sensor metana (MQ-4) **dibatalkan** — metana tidak berbau dan tidak mewakili kebersihan; indikator bau yang benar adalah VOC (amonia/H₂S). Seluruh seri MQ gugur karena heater-nya tidak kompatibel baterai.
- Per ruangan, satu node: ESP32 penuh hemat daya (bukan varian C3 — butuh banyak pin RTC untuk wake; bukan DevKitC murah — bocor arus saat sleep), SGP40 + SHT31 via I²C, 5–8 reed switch pintu bilik (kabel ke node, bukan node per bilik; ekspander MCP23017 dengan pin INT ke GPIO RTC bila satu ruangan >8 bilik), PIR low-power untuk okupansi, probe genangan lantai.
- Sensor ultrasonik waterproof untuk level tandon; menjadi node kecil terpisah bila posisi tandon jauh dari ruangan (diverifikasi saat survei).
- Daya: baterai 18650 + modul charging; pembagi tegangan ke ADC untuk pelaporan persen baterai; enclosure tahan lembap dipasang tinggi di tengah plafon/jalur ventilasi.

### Firmware

- Deep sleep sebagai kondisi default. Bangun via interrupt (reed/PIR) → catat di RTC RAM tanpa WiFi (<100 ms) → tidur lagi. Bangun via timer tiap 5 menit → sampling semua sensor (SGP40 mode low-power resmi Sensirion) → upload batch HTTPS → tidur.
- Payload membawa penghitung kumulatif (bukan delta) plus nomor urut, agar ingestion idempotent dan tahan duplikat/kiriman ulang.
- Upload gagal → data tetap di RTC RAM, dicoba ulang di siklus berikutnya (tahan putus WiFi sementara).
- Target umur baterai ±1–1,5 bulan per charge.

### Skema Data

- Entitas inti: ruangan, bilik, perangkat (dengan kunci API, waktu lapor terakhir, level baterai), pembacaan sensor (time-series), kejadian pemakaian, kejadian pembersihan (siapa, kapan, checklist), insiden & notifikasi, laporan jamaah, pengaturan/ambang, cache jadwal sholat.
- Semua tabel utama membawa kolom `mosque_id` nullable sebagai jaga-jaga murah; **tanpa** RLS multi-tenant dan tanpa UI multi-masjid.

### Logika Status (server-side; perangkat hanya mengirim data mentah)

- State machine per ruangan: BERSIH → PERLU_DIBERSIHKAN (saat salah satu terpenuhi: VOC > ambang ATAU pemakaian sejak bersih terakhir > N [awal 15] ATAU > T jam [awal 5]) → notifikasi (ditahan selama PIR mendeteksi ramai; dikirim setelah sepi) → MENUNGGU_KONFIRMASI → VERIFIKASI pasca-konfirmasi (VOC harus turun dalam 30–45 menit, jika tidak: notif ulang) → BERSIH.
- Evaluasi berjalan di Edge Function setiap data masuk; notifikasi hanya pada transisi status + pengingat bila tak dikonfirmasi.
- Mode kalibrasi per ruangan: 2 minggu pertama mengumpulkan data tanpa notifikasi, menghasilkan usulan ambang.

### Notifikasi & Telegram

- Kanal utama: Bot Telegram (gratis, API resmi — WA gateway ditolak karena biaya + risiko banned). Webhook bot ditangani Edge Function; tombol inline untuk konfirmasi; daftar chat penerima dikelola dari pengaturan dashboard.
- Lapisan kedua: web push dari dashboard untuk pengurus.
- Onboarding marbot (install Telegram, nada notifikasi khusus, latihan singkat) adalah bagian dari scope proyek, bukan asumsi.

### Integrasi Jadwal Sholat (versi lengkap)

- Sumber: API jadwal sholat gratis (MyQuran/Aladhan), di-cache harian via cron.
- Tiga kegunaan: pengingat pre-emptive 45 menit sebelum Jumat, jendela penahan notifikasi di sekitar waktu sholat, dan anotasi waktu sholat pada grafik.

### Tugas Terjadwal (cron)

- Laporan mingguan Senin pagi via Telegram; pemeriksaan kesehatan (node tak melapor >15 menit → alert offline; baterai <20% → pengingat charge); cache jadwal sholat harian.

### Dashboard & Halaman Publik

- Next.js + Supabase (Auth untuk pengurus, Realtime untuk status live), hosting free tier.
- Halaman publik per ruangan diakses via QR tanpa login, menampilkan status ringkas + waktu pembersihan terakhir + tombol lapor dengan pembatasan laju (cooldown per ruangan dan per pengunjung); tidak mengekspos data mentah sensor.

### Simulator (sebelum hardware tiba)

- Skrip yang berpura-pura menjadi seluruh node: payload realistis untuk skenario normal, ramai Jumat, air habis, lantai banjir, baterai lemah, dan node offline. Dipakai untuk membangun & menguji seluruh alur software selama menunggu pengiriman komponen, dan tetap berguna sebagai alat uji regresi logika setelahnya.

### Retensi Data

- Data mentah disimpan ±90 hari; agregat harian disimpan permanen untuk laporan jangka panjang.

## Out of Scope

- Sensor metana (MQ-4) dan seluruh sensor seri MQ.
- Sensor level sabun (digantikan checklist manual marbot) dan flow meter air (dicatat untuk v3 — instalasi invasif).
- Machine learning / ambang adaptif / prediksi; skor kebersihan berbobot 0–100.
- Notifikasi WhatsApp (gateway resmi maupun tidak resmi).
- Multi-masjid: UI, RLS multi-tenant, onboarding, billing/SaaS.
- Leaderboard atau statistik performa marbot per nama.
- Aplikasi mobile native (cukup web responsif + Telegram).
- Ketergantungan listrik PLN di area toilet (desain wajib baterai).
- OTA update firmware (flash manual saat rutinitas charge bulanan dianggap cukup untuk 2–3 node).

## Further Notes

- **Survei lokasi (minggu ini) memvalidasi asumsi PRD:** jumlah bilik pasti per ruangan (asumsi 5–8, total 9–16), kekuatan sinyal WiFi di titik pasang (repeater ~Rp 150–200rb bila ≤2 bar), jarak tandon dari ruangan, dan titik pemasangan node. Pemesanan komponen berjalan paralel dengan survei.
- **Urutan eksekusi paralel:** pesan hardware (3–14 hari) + bangun software dengan simulator → firmware & integrasi saat komponen tiba → 2 minggu kalibrasi → notifikasi penuh aktif.
- **Default yang ditambahkan saat penulisan PRD (belum dibahas di sesi grilling, perlu validasi user):** pengingat konfirmasi bila notifikasi tak direspons (story #6), retensi data mentah 90 hari, dan parameter cooldown laporan jamaah. Nilai pastinya bisa disetel dari pengaturan dashboard.
- **Risiko utama:** ketersediaan stok SGP40 di marketplace lokal (beli +1 cadangan), kedisiplinan charge bulanan (dimitigasi notif baterai), adopsi Telegram oleh marbot (dimitigasi onboarding + nada khusus), dan kestabilan WiFi area toilet (dimitigasi buffer-retry + alert offline).
- **Budget hardware ± Rp 1,7–2,0 juta; biaya software Rp 0/bulan.** Rincian di dokumen keputusan §8.
- **Langkah berikutnya:** `/prd-to-plan` untuk memecah PRD ini menjadi fase tracer-bullet; firmware dikerjakan dengan skill `do-work-embedded`, aplikasi web dengan `do-work`.
