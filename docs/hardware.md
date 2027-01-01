# Desain Hardware PHANTOM

Rancangan rangkaian dan daftar belanja untuk 3 node: **Node Toilet Pria**, **Node Toilet Wanita**, dan **Node Tandon**. Titik awalnya adalah `plans/keputusan-desain-toilet-masjid.md` §2. Beberapa bagian sengaja saya kembangkan; perubahannya dirangkum di bawah. Untuk urusan hardware, dokumen ini yang berlaku.

## 0. Yang berubah dari dokumen keputusan

| Bagian | Sebelumnya | Sekarang | Alasan |
|---|---|---|---|
| Reed per bilik | Langsung ke pin ESP32; MCP23017 hanya kalau >8 bilik | **Selalu lewat MCP23017** | Wake tidak macet saat pintu tertutup lama, buka/tutup sama-sama terdeteksi, dan muat sampai 16 bilik (§2.3) |
| Sensor bau + suhu/RH | SGP40 + SHT31 | **BME680** (Bosch), satu modul | SGP40 tidak dijual di marketplace lokal, sedangkan BME680 mudah didapat di Tokopedia. Satu modul sudah berisi sensor gas VOC, suhu, kelembapan, dan tekanan. Library resmi Bosch (BSEC) punya mode *ultra low power* yang membaca tiap 5 menit, sama dengan jadwal node. Keluarannya indeks kualitas udara 0–500, jadi kontrak ingest tidak berubah. |
| Baterai | 1× 18650 + TP4056 | **2× 18650 paralel**, tanpa TP4056 | Umur ±3 bulan, bukan ±1,5 bulan, sehingga marbot cukup mengganti baterai per triwulan. Charger sudah ada di board. |
| Penggantian baterai | Charge di tempat | **Tukar paket baterai** (ada paket cadangan + charger eksternal) | Marbot tidak perlu membawa kabel USB ke plafon; node mati paling lama 1 menit |
| Air habis | Hanya ultrasonik tiap 10–15 menit | Ultrasonik + **pelampung batas bawah** | Pelampung langsung membangunkan node saat air hampir habis, jadi alert terkirim dalam hitungan detik. Juga jadi cadangan kalau ultrasonik salah baca karena embun di dalam tandon. |
| Box | IP65 tertutup rapat | IP65 + **ventilasi membran** | Mencegah embun terperangkap di dalam box akibat perubahan suhu siang/malam |
| Input kabel panjang | Langsung | **Resistor seri 1 kΩ + 100 nF** di tiap jalur reed | Melindungi MCP23017 dari lonjakan listrik statis dan gangguan di kabel bermeter-meter |

Yang tidak berubah: sensor bau tetap jenis MOX digital yang hemat daya (bukan sensor MQ), PIR AM312, JSN-SR04T, probe banjir, FireBeetle 2 ESP32-E, dan kontrak ingest.

> **Belum diverifikasi.** Nomor GPIO di bawah memakai penomoran chip ESP32, bukan label di board. Cocokkan dengan pinout FireBeetle 2 ESP32-E (DFRobot DFR0654) saat barang datang. Harga adalah perkiraan marketplace Indonesia dan bisa meleset.

## 1. Gambaran sistem

```
                         WiFi 2.4 GHz masjid (+ repeater bila sinyal ≤ 2 bar)
                                        │  HTTPS POST tiap 5 menit
        ┌───────────────────────────────┼───────────────────────────────┐
        │                               │                               │
┌───────┴────────┐             ┌────────┴───────┐              ┌────────┴───────┐
│ Node Toilet    │             │ Node Toilet    │              │ Node Tandon    │
│ Pria (plafon)  │             │ Wanita (plafon)│              │ (tutup tandon) │
│ VOC, suhu, RH, │             │ (sama)         │              │ jarak air →    │
│ PIR, banjir,   │             │                │              │ level %        │
│ reed bilik ×N  │             │                │              │                │
└───────┬────────┘             └────────────────┘              └────────────────┘
        │ kabel alarm di dalam trunking
   ┌────┴────┬────────┬────────┐
 reed 1   reed 2  …  reed 8   (satu di kusen pintu tiap bilik)
```

Setiap node bertenaga baterai 18650 dan berada dalam deep sleep hampir sepanjang waktu. Node bangun karena tiga hal:

- **Timer 5 menit:** membaca sensor lalu upload. Node tandon cukup tiap 10–15 menit.
- **Pintu bilik membuka atau menutup:** node mencatat hitungan di RTC RAM tanpa WiFi, lalu tidur lagi dalam waktu kurang dari 100 ms.
- **PIR mendeteksi gerakan:** menambah `pir_count`.

## 2. Node ruangan (×2)

### 2.1 Diagram blok

```
                 ┌──────────────────────────── FireBeetle 2 ESP32-E ───────────────────────────┐
 2×18650 ─ JST PH2.0 ─► BAT (charger bawaan, isi lewat USB-C)                    ukur baterai bawaan│
                 │ 3V3 ──┬──────────┬──────────┬──────────┬──────────┐                          │
                 │       │          │          │          │          │                          │
                 │ GPIO21 SDA ──────┼── BME680 ───────────┼── MCP23017 (0x20)                   │
                 │ GPIO22 SCL ──────┘  (0x77)              │   GPA0..GPA7 ◄── reed 1..8        │
                 │ GPIO39 ◄──────────────────────── INT (aktif HIGH, mirror A/B)               │
                 │ GPIO36 ◄── OUT  PIR AM312                                                    │
                 │ GPIO26 ──[1k]──► probe A   ┐ probe banjir di lantai                          │
                 │ GPIO35 ◄──────── probe B   ┘ + 1 MΩ ke GND                                   │
                 └──────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Tabel pin

| Fungsi | GPIO ESP32 | Catatan |
|---|---|---|
| I²C SDA | 21 | Dipakai bersama BME680 dan MCP23017. Alamatnya tidak bentrok: BME680 0x77 (atau 0x76, tergantung jumper modul) dan MCP23017 0x20. |
| I²C SCL | 22 | Pull-up 10 kΩ biasanya sudah ada di modul, jadi tidak perlu ditambah. |
| INT MCP23017 | 39 | Pin RTC khusus input. Dipakai sebagai sumber wake `ext1` (ANY_HIGH). |
| PIR AM312 | 36 | Pin RTC khusus input. Dipakai sebagai sumber wake `ext1`. |
| Penggerak probe banjir | 26 | Diberi HIGH hanya ±10 ms saat sampling supaya probe tidak cepat berkarat dan tidak boros daya. |
| Baca probe banjir | 35 | Masuk ADC1, karena ADC2 tidak bisa dipakai saat WiFi menyala. |
| Tegangan baterai | (pin bawaan board) | Biarkan pin ini kosong. Cek di skematik FireBeetle pin mana yang terhubung ke pembagi tegangan baterai. |

Hindari GPIO 0, 2, 12, dan 15 untuk sensor. Keempatnya pin strapping: kalau levelnya salah saat boot, misalnya ada pintu yang tertutup, ESP32 bisa gagal menyala.

### 2.3 Reed switch per bilik lewat MCP23017

**Ini beda dari dokumen keputusan.** Di sana MCP23017 hanya ditambahkan kalau satu ruangan punya lebih dari 8 bilik. Di sini saya pasang MCP23017 sejak awal, dengan dua alasan:

1. **Wake yang tidak macet.** Reed yang langsung ke pin ESP32 akan terus memicu wake selama pintu tertutup, karena level pinnya tertahan. MCP23017 memakai mode *interrupt-on-change*. Pin INT-nya naik saat ada pintu yang berubah posisi, lalu turun lagi begitu ESP32 membaca register. Jadi buka dan tutup sama-sama terdeteksi, dan node bisa tidur lagi.
2. **Jumlah pin cukup.** Pin RTC yang benar-benar keluar di FireBeetle terbatas. Dengan ekspander, 8 bilik plus PIR plus probe banjir bisa muat, dan masih bisa ditambah sampai 16 bilik tanpa mengubah desain.

Biaya tambahannya sekitar Rp 30rb per node.

Cara merangkai:

- Kaki 1 reed ke GPAx (atau GPBx) **lewat resistor seri 1 kΩ**. Kaki 2 ke GND.
- Pasang **pull-up eksternal 1 MΩ** dari GPAx ke 3V3, lalu **matikan pull-up internal** MCP. Pull-up internal 100 kΩ menyedot 33 µA untuk setiap pintu yang tertutup, sedangkan 1 MΩ hanya 3,3 µA.
- Pasang **kapasitor 100 nF** dari GPAx ke GND di sisi node. Ini meredam gangguan dari kabel panjang sekaligus berfungsi sebagai debounce ±0,1 detik.
- Hubungkan **RESET ke 3V3**, karena pin ini tidak boleh dibiarkan mengambang. A0, A1, dan A2 ke GND, sehingga alamatnya 0x20.
- Register `IOCON`: `MIRROR=1` (INTA dan INTB digabung), `ODR=0`, `INTPOL=1` (INT aktif HIGH, cocok dengan ext1 ANY_HIGH).
- Setel `GPINTEN` = semua bilik dan `INTCON` = 0 (bandingkan dengan nilai sebelumnya). Firmware membaca `INTCAP` atau `GPIO`, mendeteksi transisi tutup→buka (= 1 pemakaian), lalu menambah counter kumulatif sesuai kontrak ingest.

Gunakan reed tipe **kontak pintu kabel MC-38**, yang biasa dipakai untuk alarm. Magnet dipasang di daun pintu, saklar di kusen. Satu kabel 2-core cukup untuk satu bilik. Dua bilik yang bersebelahan bisa berbagi satu kabel alarm 4-core.

### 2.4 Sensor udara (BME680)

> Pada casing 3D print, "rumah sensor" ini sudah menyatu: kantong sensor tertutup di dalam casing bundar, dengan kisi lengkung di wajah cover.


- Pasang di **luar kotak elektronik**, dalam rumah sensor berlubang, misalnya tutup ventilasi kecil, dengan kabel I²C maksimal ±30 cm. Hadapkan lubangnya ke bawah supaya tidak kena cipratan dan debu tidak mengendap.
- **Jangan pakai lem atau sealant silikon** di dekat BME680. Uap siloksan dari silikon merusak lapisan sensor VOC secara permanen. Untuk menutup lubang kabel, pakai cable gland atau sealant non-silikon.
- **Firmware (Fase F1):** pakai library Bosch BSEC dalam mode *ULP* (satu pengukuran per 300 detik). Simpan *state* BSEC di RTC RAM setiap siklus dan ke flash sesekali (mis. tiap 6 jam), supaya hasil kalibrasinya tidak hilang saat baterai diganti. Bangun karena pintu bilik tidak perlu membaca sensor; ikuti jadwal yang diminta BSEC.
- Suhu dan kelembapan dibaca dari BME680 yang sama. Efek panas pemanas gasnya sudah dikompensasi oleh BSEC.
- Letakkan di tengah plafon atau jalur ventilasi, jangan tepat di atas pintu masuk (lihat dokumen keputusan §2).

### 2.5 Probe banjir

- Dua **baut stainless M4** dengan jarak ±5 mm, ditanam di potongan PVC atau akrilik. Kepala baut berada ±2–3 mm di atas lantai, di titik yang paling cepat tergenang, misalnya dekat floor drain.
- Saat lantai kering, pembacaan ≈ 0 V. Saat tergenang, air keran (puluhan kΩ) menaikkan pembacaan ADC mendekati 3,3 V. Ambang awal sekitar 1 V, nanti dikalibrasi.
- Probe hanya diberi arus saat sampling, jadi tidak perlu modul sensor hujan LM393 yang boros dan cepat berkarat.

### 2.6 Daya

- **Paket baterai = 2× 18650 paralel** dalam holder 2-slot, keluar ke konektor JST PH2.0. Pakai sel asli dengan merek dan model yang sama, misalnya Samsung 35E, LG MJ1, atau Panasonic NCR18650B. Hindari sel bertuliskan "9900 mAh"; itu hampir pasti palsu.
- **Sebelum dua sel dipasang paralel, tegangannya harus sama** (selisih <0,05 V; isi penuh keduanya dulu di charger). Sel yang tegangannya beda akan saling mengisi dengan arus besar.
- Pakai sel **berproteksi** (±69 mm, jadi pastikan holdernya muat), atau pasang modul proteksi 1S (DW01) pada paket. Charger bawaan FireBeetle tidak melindungi baterai dari pengosongan berlebih.
- FireBeetle 2 ESP32-E punya **charger Li-ion bawaan** lewat USB-C, jadi **TP4056 tidak perlu**.
- **Rutinitas marbot:** beli satu paket cadangan per node plus charger 18650 eksternal. Saat notifikasi baterai lemah datang, cabut paket lama, pasang paket cadangan, lalu isi paket lama di charger. Node mati paling lama 1 menit, dan counter bilik aman karena sudah tersimpan di server.
- Arus tidur FireBeetle bisa ditekan lebih rendah dengan memutus *low-power pad* atau jumper LED daya. Ikuti wiki DFRobot.

#### Perkiraan anggaran daya (2× 18650 3000 mAh, ±5000 mAh terpakai)

| Konsumen | Rata-rata |
|---|---|
| WiFi + HTTPS tiap 5 menit (±3–4 detik × ±120 mA) | ±1,5 mA |
| Deep sleep ESP32 + MCP23017 + PIR + BME680 tidur | ±0,05 mA |
| BME680 (mode ULP BSEC, tiap 300 detik) | ±0,1 mA |
| Wake karena pintu (±2× per pemakaian, tanpa WiFi) | ±0,05 mA |
| **Total** | **±1,7–1,8 mA → ±110 hari (±3 bulan)** |

Dengan satu sel saja, hasilnya ±50 hari (target lama 1–1,5 bulan). Dua sel menggandakan umur itu, dengan catatan WiFi harus tersambung cepat. Caranya: IP statis serta channel dan BSSID disimpan di RTC RAM (pekerjaan firmware, Fase F1). Kalau sinyal lemah, waktu tersambung bisa berlipat dan umur baterai turun drastis. Survei sinyal WiFi itu penting.

Penghematan lain di sisi firmware: tetap sampling tiap 5 menit, tetapi **upload dua pembacaan sekaligus tiap 10 menit**, kecuali ada kejadian penting (melewati ambang bau, banjir, atau baterai lemah) yang langsung dikirim. Konsumsi WiFi turun hampir setengah tanpa mengubah kontrak ingest (dua POST dalam satu sambungan). Alert offline (>15 menit) tetap aman. Ini keputusan untuk Fase F1.

## 3. Node tandon (×1)

```
 2×18650 ─► FireBeetle 2 ESP32-E
            3V3 ──► S  AO3401 (P-MOSFET)  D ──► VCC JSN-SR04T
                        G ──┬── 100 kΩ ke 3V3 (default MATI)
                            └── GPIO4   (LOW = sensor menyala)
            GPIO25 ──► TRIG
            GPIO26 ◄── ECHO   (aman langsung, karena sensor diberi daya 3,3 V)
            GPIO39 ◄──┬── 1 MΩ ke 3V3 + 100 nF ke GND
                      └── pelampung batas bawah ── GND
            GND ─────► GND
```

- **JSN-SR04T versi 3.0** bekerja di 3,0–5,5 V. Dengan diberi daya dari rail 3V3, pin ECHO sudah 3,3 V sehingga tidak perlu pembagi tegangan. Kalau ternyata dapat versi lama (khusus 5 V), pakai pembagi 10 kΩ/20 kΩ di ECHO.
- Sensor ini menyedot beberapa mA saat diam, jadi **dayanya diputus dengan P-MOSFET** di antara pembacaan. Sebelum sensor dimatikan, setel TRIG ke LOW supaya sensor tidak mendapat daya balik lewat pin sinyal.
- **Zona buta ±25 cm.** Pasang transduser minimal 25 cm di atas permukaan air saat tandon penuh, di tengah tutup, dan jauh dari pancuran air masuk.
- Saat survei, ukur dua jarak: dari transduser ke dasar (tandon kosong) dan dari transduser ke air (tandon penuh). Firmware memakai keduanya untuk menghitung `tank_level_pct`.
- **Pelampung batas bawah:** saklar pelampung digantung dari tutup tandon dengan tali atau pipa PVC, di ketinggian ±15–20% isi. Pilih saklar yang menutup saat air turun melewatinya (atau balik logikanya di firmware). Pin ini menjadi sumber wake (`ext0`, level LOW). Begitu air turun, node langsung bangun, membaca ultrasonik, dan mengirim data, sehingga server membuka insiden `water_low` tanpa menunggu jadwal. Selama tandon masih kosong, sumber wake ini dinonaktifkan sampai pelampung naik lagi, supaya node tidak bangun terus-menerus.
- Pilihan alternatif: kalau tandonnya dekat salah satu toilet, JSN-SR04T bisa dipasang di node ruangan itu, sehingga tidak perlu node ketiga. Kode backend sudah mendukung `tank_node` sebagai perangkat terpisah, jadi desain di atas yang paling aman.

## 4. Daftar belanja

> **Daftar final untuk belanja ada di [`daftar-belanja.md`](daftar-belanja.md)**, dengan jumlah total untuk ketiga node. Box ABS dan rumah sensor di tabel bawah bisa diganti casing 3D print di [`../hardware/enclosure/`](../hardware/enclosure/README.md). Tabel di bawah dipertahankan sebagai rincian per node.

### 4.1 Per node ruangan (beli ×2)

| # | Barang | Jml | Perkiraan |
|---|---|---|---|
| 1 | FireBeetle 2 ESP32-E (DFRobot DFR0654). **Bukan** ESP32 DevKitC biasa. | 1 | Rp 150–220rb |
| 2 | Modul BME680 (I²C) | 1 | Rp 160–325rb |
| 3 | — (suhu/RH sudah ada di BME680) | — | — |
| 4 | Modul MCP23017 (I²C, mis. CJMCU-2317) | 1 | Rp 25–40rb |
| 5 | PIR AM312 | 1 | Rp 10–15rb |
| 6 | Sensor pintu magnet kabel MC-38 (jumlah bilik + 1 cadangan) | 6–9 | Rp 60–100rb |
| 7 | Kabel alarm 4-core. Panjang tergantung survei, ±30–50 m per ruangan. | 1 roll / meteran | Rp 100–200rb |
| 8 | Trunking/duct kabel + klip | secukupnya | Rp 30–60rb |
| 9 | Resistor 1 MΩ, 100 kΩ, 1 kΩ + kapasitor 100 nF (beli kit, dipakai ke-3 node) | — | Rp 15–25rb |
| 10 | Baut stainless M4 + potongan PVC/akrilik (probe banjir) + kabel 2-core | 1 set | Rp 10–20rb |
| 11 | Baterai 18650 asli berproteksi 3000–3500 mAh (2 terpasang + 2 paket cadangan) | 4 | Rp 240–360rb |
| 12 | Holder 18650 2-slot + kabel konektor JST PH2.0 (1 terpasang + 1 cadangan) | 2 | Rp 15–30rb |
| 13 | Box ABS IP65 ±115×90×55 mm | 1 | Rp 30–50rb |
| 14 | Rumah sensor berlubang / tutup ventilasi kecil | 1 | Rp 10–20rb |
| 15 | Cable gland PG7 + ventilasi membran (vent plug M12) | 4 + 1 | Rp 20–35rb |
| 16 | PCB lubang (perfboard), terminal block sekrup, pin header, kabel jumper | 1 set | Rp 20–35rb |
| | **Subtotal per node** | | **± Rp 890rb – 1,54jt** |

### 4.2 Node tandon (×1)

| # | Barang | Jml | Perkiraan |
|---|---|---|---|
| 1 | FireBeetle 2 ESP32-E | 1 | Rp 150–220rb |
| 2 | JSN-SR04T **v3.0** (waterproof, kabel 2,5 m) | 1 | Rp 60–100rb |
| 3 | MOSFET AO3401 (SOT-23, + adaptor/board SOT-23) atau modul load switch | 1 | Rp 5–15rb |
| 4 | Baterai 18650 (2 terpasang + 2 cadangan) + holder 2-slot ×2 | 1 set | Rp 255–390rb |
| 5 | Box ABS IP65 + cable gland + ventilasi membran | 1 | Rp 50–80rb |
| 6 | Saklar pelampung (float switch) + tali/pipa PVC + kabel 2-core | 1 | Rp 20–40rb |
| 7 | Perfboard + terminal + resistor | 1 set | Rp 15–25rb |
| | **Subtotal** | | **± Rp 550–870rb** |

### 4.3 Kondisional dan alat

| Barang | Kapan perlu | Perkiraan |
|---|---|---|
| Repeater WiFi 2.4 GHz | Sinyal di titik pasang ≤ 2 bar | Rp 150–250rb |
| Charger 18650 eksternal (min. 2 slot, mis. Nitecore/Liitokala) | Wajib, untuk paket cadangan | Rp 80–200rb |
| Multimeter dengan rentang µA (200 µA) | Wajib untuk mengukur arus tidur di bench (Fase F1) | Rp 80–200rb |
| Solder + timah + flux, kabel USB-C data | Kalau belum punya | Rp 100–200rb |
| Silica gel sachet kecil | Di dalam box elektronik (bukan di rumah sensor) | Rp 10rb |

### 4.4 Total kasar

| | |
|---|---|
| 2 node ruangan | Rp 1,78 – 3,07jt |
| 1 node tandon | Rp 550 – 870rb |
| Charger 18650 eksternal | Rp 80 – 200rb |
| Cadangan, ongkir, dan tak terduga | ±Rp 200rb |
| **Total (tanpa alat & barang kondisional)** | **± Rp 2,6 – 4,3jt** |

Total ini lebih besar dari estimasi Rp 1,7–2,0jt di dokumen keputusan. Bagian terbesarnya baterai: 12 sel 18650 (6 terpasang + 6 cadangan) sekitar Rp 720rb–1,1jt. Sebagai gantinya, marbot cukup tukar baterai per triwulan dan tidak pernah mengisi di tempat.

**Kalau mau berhemat:** lewati paket cadangan dulu (−6 sel, −3 holder, sekitar −Rp 400–600rb). Charger eksternal juga tidak perlu, karena baterai bisa diisi lewat USB-C board dengan node diturunkan sebentar. Hasilnya ±Rp 2,1–3,4jt, dan paket cadangan bisa dibeli belakangan.

## 5. Sensor tambahan (opsional)

Semua sensor di bagian ini **tidak wajib** untuk versi pertama. Setiap metrik baru perlu ditambahkan ke kontrak ingest sebagai field opsional, ditambah kolom database, tampilan dashboard, dan aturan notifikasi. Artinya perlu satu fase software tersendiri, dan kontrak ingest yang selama ini dibekukan ikut berubah.

### 5.1 Kapan toren perlu dikuras

Sensor murah tidak bisa langsung "melihat" lumut di dinding toren atau endapan di dasarnya. Karena itu saya sarankan tiga lapis, dari yang paling murah dan paling bisa diandalkan:

**Lapis 1: hitung pemakaian air sejak terakhir dikuras (Rp 0, tanpa sensor baru).**
Node tandon sudah mengukur level air. Setiap penurunan level dikalikan kapasitas toren menghasilkan liter air yang terpakai. Endapan di dasar toren bertambah seiring banyaknya air yang masuk, jadi angka ini indikator yang masuk akal.

- Dashboard menampilkan: *"±18.400 L sejak dikuras 74 hari lalu"*.
- Pengingat Telegram muncul saat salah satu batas terlewati, mana yang lebih dulu: volume tertentu, atau waktu tertentu (umumnya toren dikuras tiap 3–6 bulan; batasnya bisa diatur di Pengaturan).
- Marbot menekan **"Sudah dikuras"** di Telegram atau dashboard untuk mengulang hitungan dari nol.
- Data yang perlu dicatat saat survei: kapasitas toren (liter) dan tinggi air saat penuh.

**Lapis 2: sensor kekeruhan di pipa keluar toren (±Rp 100–200rb, eksperimental).**
Modul turbidity analog, misalnya DFRobot SEN0189 atau modul turbidity generik. Air yang keruh di pipa keluar adalah tanda endapan sudah ikut terbawa. Kelemahannya:

- **Bagian atas probe tidak tahan air.** Probe tidak bisa dicelup ke dalam toren; harus dipasang di wadah sampel bening yang dialiri dari pipa keluar, jadi perlu sedikit kerja pipa.
- Butuh 5 V dan ±40 mA, jadi dayanya diputus di antara pembacaan (cukup tiap 1 jam).
- Jendela optiknya sendiri bisa kotor dan perlu dilap saat toren dikuras.

Cocok sebagai data pelengkap, jangan dijadikan satu-satunya dasar.

**Lapis 3: foto mingguan isi toren (±Rp 100–150rb, eksperimental).**
ESP32-CAM dengan LED flash di bawah tutup toren mengambil satu foto seminggu sekali. Pengurus melihat sendiri ada lumut atau endapan, tanpa perlu naik ke atap. Kendalanya: lensa bisa berembun di dalam toren yang lembap, dan perlu baterai sendiri. Fotonya disimpan di Supabase Storage.

**Saran saya:** mulai dengan **lapis 1** karena gratis, langsung berguna, dan cukup tepat. Lapis 2 atau 3 bisa ditambah nanti kalau ternyata pengingat volume/waktu masih kurang.

### 5.2 Sensor lain yang layak dipertimbangkan

| Sensor | Mendeteksi | Perkiraan | Nilai tambah | Catatan |
|---|---|---|---|---|
| **BH1750** (cahaya, I²C) di node ruangan | Lampu toilet menyala terus padahal ruangan sepi berjam-jam | Rp 15–25rb | Sedang. Menghemat listrik masjid. | Sangat hemat daya dan langsung masuk bus I²C yang sama (alamat 0x23). Dicek bersama PIR: lampu menyala dan tidak ada gerakan selama lebih dari N jam berarti ada notifikasi. Paling murah dan paling gampang ditambahkan. |
| **Pelampung batas atas** di node tandon | Air meluap karena pompa tidak berhenti | Rp 15–30rb | Rendah–sedang | Ultrasonik sebenarnya sudah bisa mendeteksi level >98%. Pelampung atas hanya cadangan kalau ultrasonik salah baca. |
| **Sensor amonia elektrokimia** (mis. Winsen ZE03-NH3 / ME3-NH3) | Bau pesing (amonia) | Rp 600rb – 1,2jt | Tergantung hasil kalibrasi | Bukan sensor MQ, jadi tidak boros daya. Hanya perlu kalau selama 2 minggu kalibrasi ternyata SGP40 kurang peka terhadap bau pesing. Mahal, jadi tunggu data dulu. |

Yang **sengaja tidak saya usulkan**: seri MQ (sudah ditolak karena pemanasnya boros daya), sensor level sabun (sudah diganti checklist manual), dan flow meter (sudah dicatat untuk v3).

## 6. Survei sebelum belanja

Hasil survei menentukan jumlah reed, panjang kabel, dan perlu tidaknya repeater.

- [ ] Jumlah bilik di toilet pria dan wanita (menentukan jumlah MC-38).
- [ ] Rute dan panjang kabel dari tiap pintu bilik ke titik node di plafon.
- [ ] Jenis pintu dan kusen (ada ruang untuk menempel magnet dan saklar?).
- [ ] Sinyal WiFi 2.4 GHz di titik pasang node (cek di HP; ≤ 2 bar → beli repeater).
- [ ] Titik lantai yang paling cepat tergenang (untuk probe banjir).
- [ ] Lokasi tandon, jarak ke toilet, tinggi tutup, serta jarak air saat penuh dan kosong.
- [ ] Apakah tutup tandon bisa dibor dan dilewati tali atau pipa pelampung.
- [ ] Kapasitas toren (liter) dan kapan terakhir dikuras. Ini untuk menghitung pemakaian air sejak terakhir dikuras (§5.1).
- [ ] Ada stopkontak di dekat tandon? Kalau ada, node tandon bisa memakai adaptor 5 V tanpa baterai.

## 7. Urutan merakit

1. **Bench test per modul:** FireBeetle + BME680 di breadboard, jalankan contoh BSEC, baca lewat serial.
2. Tambahkan MCP23017 + 2–3 reed. Pastikan wake dari INT bekerja dan hitungan bertambah saat pintu dibuka.
3. Ukur arus tidur dengan multimeter rentang µA. Targetnya puluhan µA, bukan mA.
4. Uji upload ke `ingest` memakai key perangkat asli. Data harus muncul di dashboard (Fase F1, kriteria penerimaan pertama).
5. Pindahkan rangkaian ke perfboard, masukkan ke box, lalu pasang dan jalani kalibrasi 2 minggu.
