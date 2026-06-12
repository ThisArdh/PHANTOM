# Plan: Sistem Pemantauan Kebersihan Toilet Masjid (IoT)

> Source PRD: `plans/prd-toilet-masjid.md` (turunan dari `plans/keputusan-desain-toilet-masjid.md`)

## Architectural decisions

Keputusan durable yang berlaku di semua fase:

- **Repo**: satu repo baru berisi `app/` (Next.js), `supabase/` (migrasi + Edge Functions), `simulator/` (Node), `firmware/` (PlatformIO). Software dibangun dengan simulator dulu; firmware menyusul saat hardware tiba.
- **Routes (Next.js)**: `/login`, `/dashboard` (status live semua ruangan), `/dashboard/rooms/[id]` (detail + grafik), `/dashboard/devices`, `/dashboard/settings`, dan halaman publik pendek `/t/[slug]` (untuk QR, tanpa login).
- **Edge Functions (service boundaries)**: `ingest` (POST dari node/simulator), `telegram-webhook` (callback tombol), `cron-tick` (tiap 5 menit: kirim notif tertahan, pengingat, verifikasi pasca-konfirmasi, deteksi offline, reminder pre-Jumat), `cron-daily` (cache jadwal sholat, agregasi harian, purge retensi), `cron-weekly` (laporan Senin pagi).
- **Kontrak ingest (beku sejak Fase 1, dipakai simulator & firmware tanpa perubahan)**: header `x-device-key` per perangkat; body berisi `seq` (nomor urut), `sampled_at`, metrik (voc_index, temp_c, rh_pct, battery_pct, flood, tank_level_pct opsional), `pir_count`, dan `stall_counts` berisi **penghitung kumulatif** per bilik. Idempotensi via pasangan unik (device, seq). Key tidak valid → 401 + tercatat.
- **Schema (Postgres; semua tabel utama punya `mosque_id` nullable, tanpa RLS multi-tenant)**:
  - `rooms` (name, slug, state, state_changed_at, calibration_until) · `stalls` (room_id, label)
  - `devices` (room_id nullable, kind: room_node|tank_node, api_key, last_seen_at, battery_pct)
  - `readings` (device_id, seq, sampled_at, metrik) · `stall_counts` (kumulatif per bilik per upload)
  - `cleanings` (room_id, triggered_at, reason, notified_at, reminded_at, confirmed_at, confirmed_by_chat_id, checklist jsonb, verify_due_at, verify_result)
  - `incidents` (type: water_low|flood|battery_low|offline|jamaah_report; opened_at, resolved_at)
  - `recipients` (chat_id, name, role: marbot|pengurus, active) · `settings` (ambang & parameter, key-value)
  - `prayer_times` (cache harian) · `daily_aggregates` (per ruangan per hari) · `jamaah_reports` (room_id, visitor_hash, created_at)
- **State machine ruangan** (kolom `rooms.state`): `BERSIH → PERLU_DIBERSIHKAN → MENUNGGU_KONFIRMASI → VERIFIKASI → BERSIH`. Pengiriman notif bisa tertahan (gerbang okupansi / jendela sholat) tanpa state terpisah — waktu tahan dicatat. Notifikasi hanya pada transisi.
- **Auth**: Supabase Auth (email/password) hanya untuk pengurus. Marbot tanpa akun (identitas = chat_id Telegram di `recipients`). Halaman publik anonim via slug. Perangkat via API key.
- **Pihak ketiga**: Telegram Bot API (sendMessage + inline keyboard + webhook) dan API jadwal sholat MyQuran/Aladhan (di-cache harian). Tidak ada yang lain.
- **Simulator**: skenario bernama yang dipakai lintas fase sebagai alat demo & uji regresi: `normal`, `bau_tinggi`, `jumat_ramai`, `air_habis`, `banjir`, `baterai_lemah`, `offline`, `bersih_palsu` (VOC tak turun setelah konfirmasi).
- **Jalur paralel firmware**: Fase F1 boleh dimulai kapan pun hardware tiba (setelah Fase 1 membekukan kontrak), berdampingan dengan fase software mana pun. Firmware dikerjakan dengan skill `do-work-embedded`, software dengan `do-work`.

---

## Phase 1: Tracer bullet inti — simulator → ingest → dashboard live

**User stories**: 12 (sebagian), 23, 28

### What to build

Jalur tertipis dari "perangkat" sampai layar: simulator (2 node ruangan + 1 node tandon, skenario `normal`) mengirim payload sesuai kontrak → `ingest` memvalidasi API key, menolak & mencatat key tidak valid, menyimpan idempotent (device+seq), memperbarui last_seen & baterai → dashboard Next.js dengan login pengurus menampilkan kartu per ruangan (VOC, suhu/RH, total pemakaian, level air, baterai) yang diperbarui live via Realtime. Migrasi tabel inti: rooms, stalls, devices, readings, stall_counts.

### Acceptance criteria

- [ ] Simulator berjalan dengan interval dipercepat; data masuk ke `readings` dan `stall_counts`
- [ ] Payload ber-API-key salah ditolak 401 dan tercatat; payload duplikat (seq sama) tidak menggandakan data
- [ ] `/dashboard` hanya bisa diakses setelah login; tanpa sesi diarahkan ke `/login`
- [ ] Kartu ruangan memperbarui angka tanpa refresh saat simulator mengirim data baru
- [ ] Penghitung pemakaian dihitung benar dari counter kumulatif (tahan duplikat/kiriman ulang)

---

## Phase 2: Otak sistem — aturan kotor + notifikasi Telegram pertama

**User stories**: 1, 29

### What to build

Evaluasi aturan OR di `ingest` membaca ambang dari `settings` (default: VOC > ambang, pemakaian sejak bersih > 15, atau > 5 jam): transisi `BERSIH → PERLU_DIBERSIHKAN` mengirim pesan Telegram ke semua marbot aktif di `recipients` (di-seed via SQL dulu) berisi nama ruangan + alasan spesifik. Notifikasi hanya saat transisi — kondisi kotor yang berlanjut tidak mengirim ulang.

### Acceptance criteria

- [ ] Skenario `bau_tinggi` → tepat satu pesan Telegram berisi ruangan + alasan bau
- [ ] Skenario pemakaian melewati N → pesan dengan alasan jumlah pemakaian; ambang waktu T jam juga teruji
- [ ] Kondisi kotor berlanjut 30+ menit → tetap hanya satu pesan
- [ ] Mengubah ambang di tabel `settings` langsung mempengaruhi evaluasi berikutnya tanpa deploy ulang

---

## Phase 3: Loop konfirmasi — tombol, checklist, verifikasi, pengingat

**User stories**: 3, 4, 5, 6

### What to build

`telegram-webhook` menangani tombol "✅ Sudah Dibersihkan": membuat record `cleanings` lengkap, me-reset baseline penghitung pemakaian, mengedit pesan menjadi terkonfirmasi, lalu menawarkan checklist opsional (sabun/tisu/gayung) via tombol lanjutan. Lahirnya `cron-tick`: pengingat satu kali bila notifikasi tak dikonfirmasi setelah X menit, dan verifikasi pasca-konfirmasi — bila VOC tidak turun signifikan dalam 30–45 menit, kirim "bau masih terdeteksi" dan kembalikan status.

### Acceptance criteria

- [ ] Tap tombol → status ruangan `BERSIH`, penghitung pemakaian mulai dari 0, pesan ter-edit dengan jam konfirmasi
- [ ] Pilihan checklist tersimpan di record pembersihan dan terlihat di dashboard
- [ ] Notifikasi tak direspons X menit → tepat satu pengingat terkirim
- [ ] Skenario `bersih_palsu` → notif "bau masih terdeteksi" muncul dalam jendela verifikasi
- [ ] Skenario normal pasca-pembersihan (VOC turun) → verifikasi lolos senyap, status tetap `BERSIH`

---

## Phase 4: Gerbang okupansi

**User stories**: 2

### What to build

Saat aturan kotor terpenuhi tapi `pir_count` menunjukkan ruangan sedang ramai, pengiriman notif ditahan; `cron-tick`/upload berikutnya mengirimkannya begitu sepi. Penahanan punya batas maksimum (failsafe) supaya notif tidak tertahan selamanya, dan waktu tahan tercatat.

### Acceptance criteria

- [ ] Skenario `jumat_ramai`: aturan terpenuhi saat ramai → tidak ada notif; setelah PIR sepi → notif terkirim otomatis
- [ ] Penahanan melewati batas maksimum → notif tetap dikirim
- [ ] Lama penahanan tercatat dan terlihat di riwayat

---

## Phase 5: Insiden & kesehatan sistem

**User stories**: 8, 9, 10, 18, 21

### What to build

Tabel `incidents` + deteksinya: air tandon di bawah ambang, lantai banjir, baterai < 20% (dari readings, dengan dedupe/histeresis — satu insiden per kejadian, tertutup otomatis saat pulih), dan node offline > 15 menit via `cron-tick` (dari last_seen). Notifikasi: air/banjir/baterai ke marbot, offline ke pengurus. Halaman `/dashboard/devices`: daftar perangkat dengan online/offline, baterai, terakhir melapor.

### Acceptance criteria

- [ ] Skenario `air_habis` → satu notif; level pulih → insiden tertutup tanpa notif spam berulang
- [ ] Skenario `banjir` dan `baterai_lemah` → notif sesuai jenisnya ke marbot
- [ ] Simulator dimatikan 15+ menit → alert offline ke pengurus; hidup kembali → insiden tertutup
- [ ] `/dashboard/devices` menampilkan status, baterai, dan waktu lapor terakhir semua perangkat

---

## Phase 6: Dashboard analitik & pengaturan

**User stories**: 12 (penuh), 13 (tanpa anotasi sholat), 16, 19, 22

### What to build

`/dashboard/rooms/[id]`: grafik riwayat VOC, pemakaian per jam, dan level air (rentang 24 jam / 7 hari / 30 hari) plus riwayat pembersihan & insiden. `/dashboard/settings`: ubah ambang (VOC, N, T) dan parameter lain dari UI, kelola penerima Telegram (tambah/hapus/role/aktif), dan ekspor CSV (readings & cleanings per rentang tanggal).

### Acceptance criteria

- [ ] Grafik menampilkan data simulator multi-hari dengan benar di ketiga rentang
- [ ] Ubah ambang dari UI → tersimpan dan dipakai evaluasi berikutnya
- [ ] Tambah penerima marbot dari UI → ia menerima notifikasi berikutnya tanpa deploy
- [ ] Unduhan CSV sesuai rentang berfungsi dan angkanya cocok dengan dashboard

---

## Phase 7: Halaman publik QR + laporan jamaah

**User stories**: 11, 25, 26, 27

### What to build

`/t/[slug]` tanpa login: status sederhana (Bersih / Perlu Perhatian / Kotor), "terakhir dibersihkan X menit lalu", dan tombol "Laporkan kotor" satu ketukan dengan cooldown per ruangan + per pengunjung (hash, tanpa data pribadi). Laporan menjadi insiden `jamaah_report`, diteruskan ke Telegram marbot, dan tampil di riwayat. Dashboard menyediakan halaman cetak QR per ruangan.

### Acceptance criteria

- [ ] Halaman publik tampil tanpa auth dan tidak mengekspos data mentah sensor maupun identitas
- [ ] Tap lapor → marbot menerima notif berisi nama ruangan; laporan tercatat di riwayat
- [ ] Laporan kedua dalam masa cooldown → ditolak halus ("laporan sudah diterima")
- [ ] Halaman cetak QR per ruangan bisa dibuka dari dashboard

---

## Phase 8: Integrasi jadwal sholat (lengkap)

**User stories**: 7, 20, 13 (anotasi)

### What to build

`cron-daily` meng-cache jadwal sholat harian dari API (kota diatur dari `/dashboard/settings`). `cron-tick` mengirim reminder pre-emptive 45 menit sebelum dzuhur Jumat ("bersihkan + cek air") dan menahan notif kotor yang jatuh di jendela waktu sholat (mekanisme tahan yang sama dengan gerbang okupansi). Grafik di detail ruangan mendapat anotasi garis waktu sholat.

### Acceptance criteria

- [ ] Jadwal hari ini ter-cache otomatis; mengganti kota di settings mengubah jadwal
- [ ] Reminder Jumat terkirim pada waktu tepat (teruji dengan waktu yang dimanipulasi/mock)
- [ ] Notif kotor di jendela sholat tertahan lalu terkirim setelah jendela berakhir
- [ ] Grafik menampilkan anotasi waktu sholat

---

## Phase 9: Laporan mingguan + agregasi harian + retensi

**User stories**: 14, 15

### What to build

`cron-daily` mengisi `daily_aggregates` (pemakaian, VOC rata-rata/maks, jumlah pembersihan, rata-rata waktu respons agregat) dan menghapus data mentah > 90 hari. `cron-weekly` Senin pagi mengirim laporan Telegram ke pengurus: ringkasan per ruangan, insiden (air/banjir/offline), laporan jamaah, dan statistik respons netral tanpa nama.

### Acceptance criteria

- [ ] Agregat harian terisi benar dari data simulator multi-hari
- [ ] Laporan mingguan terkirim lengkap dan angkanya cocok dengan dashboard
- [ ] Data mentah > 90 hari terhapus, agregat tetap utuh, grafik 30 hari tetap berfungsi

---

## Phase 10: Mode kalibrasi + usulan ambang

**User stories**: 17

### What to build

Flag kalibrasi per ruangan (dengan tanggal berakhir): selama aktif, data terkumpul normal tapi notifikasi kotor senyap — insiden keselamatan (banjir, air, baterai, offline) tetap berjalan. Dashboard menampilkan distribusi VOC & pemakaian selama periode plus usulan ambang sederhana (berbasis persentil) yang bisa diterapkan ke settings satu klik.

### Acceptance criteria

- [ ] Ruangan dalam kalibrasi tidak mengirim notif kotor; insiden keselamatan tetap terkirim
- [ ] Setelah periode berakhir, usulan ambang muncul dan bisa diterapkan satu klik
- [ ] Status kalibrasi terlihat di dashboard; halaman publik tetap tampil netral

---

## Phase 11: Web push pengurus (lapisan kedua)

**User stories**: 24

### What to build

Service worker + langganan web push dari dashboard (per browser) untuk pengurus: kejadian penting (kotor tak dikonfirmasi terlalu lama, node offline, air habis, banjir) dikirim sebagai push, dengan toggle preferensi di settings.

### Acceptance criteria

- [ ] Pengurus berlangganan dari dashboard dan menerima push saat tab dashboard tertutup
- [ ] Toggle/berhenti langganan berfungsi

---

## Phase F1: Firmware ESP32 (jalur paralel — mulai saat hardware tiba)

**User stories**: 10, 23 (perilaku nyata di perangkat)

### What to build

Proyek PlatformIO (dikerjakan dengan `do-work-embedded`). Node ruangan: deep sleep default; wake interrupt dari reed (hitungan kumulatif di RTC RAM) dan PIR (pir_count); wake timer 5 menit → baca SGP40 (mode low-power Sensirion dengan state algoritma VOC dipertahankan) + SHT31 + probe banjir + ADC baterai → HTTPS POST sesuai kontrak ingest; gagal upload → data bertahan di RTC RAM dan dikirim ulang siklus berikutnya. Node tandon: ultrasonik dengan interval lebih jarang. Logika counter/payload diuji unit di environment native; arus tidur diukur di bench.

### Acceptance criteria

- [ ] Node di bench mengirim payload valid yang diterima `ingest` dan tampil di dashboard
- [ ] Reed dibuka-tutup N kali saat WiFi dimatikan → hitungan utuh saat WiFi kembali
- [ ] Arus deep sleep terukur dalam orde puluhan µA (bukan mA)
- [ ] Proyeksi umur baterai dari pengukuran ≥ 1 bulan
- [ ] VOC index merespons wajar pada uji bau terkontrol; pelaporan persen baterai akurat ±10%

---

## Phase F2: Pemasangan lapangan + kalibrasi + onboarding

**User stories**: 17 (penerapan nyata), penutup semua story di lingkungan produksi

### What to build

Terapkan hasil survei (titik pasang, repeater bila sinyal ≤ 2 bar, MCP23017 bila ada ruangan > 8 bilik). Pasang 2 node ruangan + sensor tandon, jalankan mode kalibrasi 2 minggu, onboarding marbot (install Telegram, nada notifikasi khusus, simulasi satu siklus notif→konfirmasi), kunci ambang dari usulan kalibrasi, lalu aktifkan notifikasi penuh.

### Acceptance criteria

- [ ] Kedua node + sensor tandon melapor stabil ≥ 48 jam dari lokasi sebenarnya
- [ ] Marbot menyelesaikan satu siklus nyata: notif → bersihkan → konfirmasi → verifikasi lolos
- [ ] Ambang dikunci dari data kalibrasi dan notifikasi penuh aktif
- [ ] Pengurus menerima laporan mingguan pertama dari data nyata
