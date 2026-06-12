# Keputusan Desain — Sistem Pemantauan Kebersihan Toilet Masjid

> Hasil sesi grilling 12 Juni 2026. Setiap keputusan di bawah sudah dikonfirmasi satu per satu.
> Status: siap dijadikan PRD → implementation plan.

## 1. Konteks & Skala

| Keputusan | Pilihan |
|---|---|
| Tujuan | Deployment nyata, **satu lokasi: masjid** |
| Granularitas | **Hybrid**: sensor gas per-ruangan + penghitung pemakaian per-bilik |
| Cakupan awal | 2 ruangan toilet (pria & wanita), **9-16 bilik total** (5-8 per ruangan — angka pasti diverifikasi saat survei) + tandon/bak air |
| Multi-tenant | **Tidak** — satu masjid. Skema DB diberi kolom `mosque_id` nullable sebagai jaga-jaga murah, tanpa RLS multi-tenant, tanpa UI multi-masjid |

## 2. Hardware (per node ruangan)

**Koreksi penting dari ide awal:** sensor metana (MQ-4) DIBATALKAN — metana tidak berbau
dan tidak berkorelasi dengan toilet kotor. Bau toilet = amonia (NH₃) + hidrogen sulfida (H₂S).
Pengganti: sensor VOC digital.

| Komponen | Fungsi | Catatan |
|---|---|---|
| ESP32 board hemat daya (FireBeetle ESP32-E) | Otak node | **Jangan** DevKitC murah — bocor 10-20mA saat deep sleep. Pilih ESP32 penuh (bukan C3): wake dari 5-8 reed + PIR butuh banyak pin RTC |
| SGP40 + SHT31 (I²C) | Indeks bau VOC + suhu/kelembapan | Digital, kompensasi kelembapan bawaan — cocok lingkungan lembap masjid. Pakai mode low-power resmi Sensirion. Ruangan panjang: pasang node di tengah plafon/jalur ventilasi; kalibrasi 2 minggu mengungkap titik buta |
| Reed switch × 5-8 per ruangan | Hitung pemakaian (pintu tutup→buka = 1) | Kabel ke node ruangan, bukan node per bilik. Jika satu ruangan >8 bilik: tambah ekspander MCP23017 (~Rp 20rb), pin INT-nya ke GPIO RTC agar tetap bisa membangunkan ESP32 |
| PIR AM312 × 1 | Okupansi ruangan | Low-power (~15µA), untuk gerbang notifikasi |
| JSN-SR04T (waterproof) | Level air bak/tandon | Air habis = darurat lebih parah dari bau. Cek jarak tandon saat survei — mungkin perlu node kecil terpisah |
| Probe lantai basah | Deteksi genangan/bocor | Pasif, murah, sinyal yang tak bisa ditangkap sensor gas |
| 18650 + TP4056 + holder | Daya | Tidak ada listrik di toilet → wajib baterai |
| Enclosure tahan lembap | Pelindung | Pasang tinggi, jauh dari jangkauan & cipratan |

**Ditolak/ditunda:** MQ-4 & semua seri MQ (heater rakus daya, mustahil di baterai),
sensor level sabun (finicky — diganti checklist manual), flow meter YF-S201 (invasif, catat untuk v3).

## 3. Arsitektur Firmware (baterai)

- **Deep sleep** sebagai kondisi default.
- Bangun via **interrupt** (reed/PIR): catat hitungan di RTC RAM, <100ms, **tanpa WiFi**, tidur lagi.
- Bangun **terjadwal tiap 5 menit** (fix): sampling SGP40 + SHT31 + ultrasonik + probe, upload batch via HTTPS, tidur.
- Target umur baterai: **±1-1,5 bulan** per charge → charging jadi rutinitas bulanan marbot, dibantu notif baterai lemah.
- **WiFi**: ada di masjid tapi sinyal di toilet belum diverifikasi → survei dengan HP di titik pasang; jika ≤2 bar, tambah repeater (~Rp 150-200rb, item budget kondisional).

## 4. Backend & Aplikasi

- **Stack: Supabase + Next.js** (stack yang sudah dikuasai dari restaurant-pos & sekolah-beasiswa).
- Ingestion: ESP32 → HTTPS POST → **Supabase Edge Function** (validasi API key per-device) → Postgres.
- Dashboard Next.js + **Supabase Realtime** (status berubah live). Hosting Vercel free tier.
- Volume: 2-3 node × 288 upload/hari ≈ ~1.700 baris/hari — aman di free tier.

### Logika "perlu dibersihkan" (di Edge Function, ESP32 hanya kirim data mentah)

Notifikasi jika **salah satu**: VOC > ambang, ATAU pemakaian sejak bersih terakhir > N (awal: 15),
ATAU > T jam sejak bersih terakhir (awal: 5 jam) — **TAPI ditahan selama PIR mendeteksi ruangan ramai**,
dikirim setelah sepi. Minggu 1-2 = periode kalibrasi ambang (VOC Index SGP40 relatif terhadap baseline).

## 5. Notifikasi & Alur Kerja Petugas

- Kanal utama: **Telegram Bot** (gratis, API resmi, tanpa risiko banned — menang atas WA gateway Fonnte yang ~Rp 1jt/tahun + melanggar ToS).
- Konsekuensi yang diterima: **onboarding marbot = tugas proyek** (install Telegram, nada notif khusus, pelatihan singkat).
- Lapisan kedua: web push di dashboard.
- **Loop konfirmasi**: tombol "✅ Sudah Dibersihkan" langsung di pesan Telegram → reset penghitung.
  **Trust-but-verify**: jika 30-45 menit kemudian VOC tidak turun signifikan → notif ulang "bau masih terdeteksi".

## 6. Pengguna & Peran

| Peran | Antarmuka | Kemampuan |
|---|---|---|
| Marbot | Telegram saja | Terima notif, tombol konfirmasi, checklist manual (sabun dll.) |
| Pengurus/takmir | Dashboard (Supabase Auth) | Status live, riwayat, grafik, laporan, atur ambang & jadwal |
| Jamaah | Halaman publik via QR di pintu toilet, tanpa login | Lihat status + tombol "Laporkan kotor" (rate-limited) — sensor manusia gratis |

## 7. Fitur yang Dikonfirmasi

1. **Integrasi jadwal sholat (versi lengkap)** — API MyQuran/Aladhan: reminder pre-emptive 45 menit sebelum Jumat ("bersihkan + cek air"), penahan notif saat jam sholat, anotasi grafik per waktu sholat.
2. **Laporan mingguan otomatis** via Telegram ke pengurus: total pemakaian, frekuensi pembersihan, tren bau, kejadian air habis/banjir. (Statistik respons agregat netral, tanpa nama — leaderboard marbot DITOLAK.)
3. **Monitoring kesehatan sistem** (wajib): node tidak lapor >15 menit → alert offline; baterai <20% → reminder charge.
4. Dashboard: status live per ruangan, riwayat & grafik VOC/pemakaian/air.
5. Halaman publik QR + laporan jamaah.

**Ditolak:** ML/prediksi adaptif (belum ada data), skor 0-100 berbobot (tidak transparan),
WA gateway, full SaaS multi-masjid, leaderboard marbot.

## 8. Estimasi Budget Hardware

| Item | Perkiraan |
|---|---|
| Node ruangan (ESP32 + SGP40 + SHT31 + PIR + 5-8 reed + probe + baterai + enclosure) | ~Rp 650-750rb × 2 = Rp 1,3-1,5jt |
| Sensor tandon JSN-SR04T (+ node kecil jika tandon jauh) | Rp 50-150rb |
| Repeater WiFi (kondisional, tergantung survei) | Rp 150-200rb |
| MCP23017 ekspander (kondisional, jika satu ruangan >8 bilik) | Rp 20-40rb |
| Cadangan + ongkir + tak terduga | ~Rp 200rb |
| **Total** | **± Rp 1,7-2,0 juta** |
| Biaya bulanan software (Supabase + Vercel + Telegram free tier) | **Rp 0** |

## 9. Urutan Eksekusi (paralel)

1. **Minggu ini**: survei lokasi (titik pasang, sinyal WiFi, jumlah bilik, posisi tandon) + pesan semua komponen (pengiriman 3-14 hari).
2. **Sambil menunggu**: bangun app Next.js + Supabase + bot Telegram dengan **simulator ESP32** (script Node yang POST data palsu tiap 5 menit) — app selesai & teruji sebelum hardware tiba.
3. **Hardware tiba**: firmware (deep sleep + interrupt + sampling + HTTPS), integrasi, pasang.
4. **2 minggu pertama terpasang**: periode kalibrasi ambang, lalu aktifkan notifikasi penuh.

## Langkah berikutnya

Jalankan `/write-a-prd` dengan dokumen ini sebagai bahan → `/prd-to-plan` untuk memecah jadi fase
tracer-bullet. Firmware ESP32 dikerjakan dengan skill `do-work-embedded`, app dengan `do-work`.
