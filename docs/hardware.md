# Desain Hardware PHANTOM

Rancangan rangkaian dan daftar belanja untuk 3 node: **Node Toilet Pria**, **Node Toilet Wanita**, dan **Node Tandon**. Pilihan sensornya mengikuti `plans/keputusan-desain-toilet-masjid.md` §2. Dokumen ini menjabarkan cara merangkainya.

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
 18650 ─ JST PH2.0 ─► BAT (charger bawaan, isi lewat USB-C)                    ukur baterai bawaan│
                 │ 3V3 ──┬──────────┬──────────┬──────────┬──────────┐                          │
                 │       │          │          │          │          │                          │
                 │ GPIO21 SDA ──────┼── SGP40 ─┼── SHT31 ─┼── MCP23017 (0x20)                   │
                 │ GPIO22 SCL ──────┘  (0x59)     (0x44)   │   GPA0..GPA7 ◄── reed 1..8        │
                 │ GPIO39 ◄──────────────────────── INT (aktif HIGH, mirror A/B)               │
                 │ GPIO36 ◄── OUT  PIR AM312                                                    │
                 │ GPIO26 ──[1k]──► probe A   ┐ probe banjir di lantai                          │
                 │ GPIO35 ◄──────── probe B   ┘ + 1 MΩ ke GND                                   │
                 └──────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Tabel pin

| Fungsi | GPIO ESP32 | Catatan |
|---|---|---|
| I²C SDA | 21 | Dipakai bersama SGP40, SHT31, dan MCP23017. Alamatnya tidak bentrok (0x59, 0x44, 0x20). |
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

- Kaki 1 reed ke GPAx (atau GPBx). Kaki 2 ke GND.
- Pasang **pull-up eksternal 1 MΩ** dari GPAx ke 3V3, lalu **matikan pull-up internal** MCP. Pull-up internal 100 kΩ menyedot 33 µA untuk setiap pintu yang tertutup, sedangkan 1 MΩ hanya 3,3 µA.
- Pasang **kapasitor 100 nF** dari GPAx ke GND di sisi node. Ini meredam gangguan dari kabel panjang sekaligus berfungsi sebagai debounce ±0,1 detik.
- Hubungkan **RESET ke 3V3**, karena pin ini tidak boleh dibiarkan mengambang. A0, A1, dan A2 ke GND, sehingga alamatnya 0x20.
- Register `IOCON`: `MIRROR=1` (INTA dan INTB digabung), `ODR=0`, `INTPOL=1` (INT aktif HIGH, cocok dengan ext1 ANY_HIGH).
- Setel `GPINTEN` = semua bilik dan `INTCON` = 0 (bandingkan dengan nilai sebelumnya). Firmware membaca `INTCAP` atau `GPIO`, mendeteksi transisi tutup→buka (= 1 pemakaian), lalu menambah counter kumulatif sesuai kontrak ingest.

Gunakan reed tipe **kontak pintu kabel MC-38**, yang biasa dipakai untuk alarm. Magnet dipasang di daun pintu, saklar di kusen. Satu kabel 2-core cukup untuk satu bilik. Dua bilik yang bersebelahan bisa berbagi satu kabel alarm 4-core.

### 2.4 Sensor udara (SGP40 + SHT31)

- Pasang di **luar kotak elektronik**, dalam rumah sensor berlubang, misalnya tutup ventilasi kecil, dengan kabel I²C maksimal ±30 cm. Hadapkan lubangnya ke bawah supaya tidak kena cipratan dan debu tidak mengendap.
- **Jangan pakai lem atau sealant silikon** di dekat SGP40. Uap siloksan dari silikon merusak lapisan sensor VOC secara permanen. Untuk menutup lubang kabel, pakai cable gland atau sealant non-silikon.
- Letakkan di tengah plafon atau jalur ventilasi, jangan tepat di atas pintu masuk (lihat dokumen keputusan §2).

### 2.5 Probe banjir

- Dua **baut stainless M4** dengan jarak ±5 mm, ditanam di potongan PVC atau akrilik. Kepala baut berada ±2–3 mm di atas lantai, di titik yang paling cepat tergenang, misalnya dekat floor drain.
- Saat lantai kering, pembacaan ≈ 0 V. Saat tergenang, air keran (puluhan kΩ) menaikkan pembacaan ADC mendekati 3,3 V. Ambang awal sekitar 1 V, nanti dikalibrasi.
- Probe hanya diberi arus saat sampling, jadi tidak perlu modul sensor hujan LM393 yang boros dan cepat berkarat.

### 2.6 Daya

- **18650 asli dengan proteksi**, misalnya Samsung 35E, LG MJ1, atau Panasonic NCR18650B. Hindari sel bertuliskan "9900 mAh"; itu hampir pasti palsu. Sel berproteksi sedikit lebih panjang (±69 mm), jadi pastikan holdernya muat.
- FireBeetle 2 ESP32-E punya **charger Li-ion bawaan** lewat USB-C, jadi **TP4056 tidak perlu**. TP4056 di dokumen keputusan hanya diperlukan kalau board yang dipakai tidak punya charger.
- **Opsi praktis untuk marbot:** beli 1–2 sel cadangan dan charger 18650 eksternal. Saat notifikasi baterai lemah datang, cukup tukar selnya, tanpa perlu mencabut node.
- Arus tidur FireBeetle bisa ditekan lebih rendah dengan memutus *low-power pad* atau jumper LED daya. Ikuti wiki DFRobot.

#### Perkiraan anggaran daya (18650 3000 mAh, ±2500 mAh terpakai)

| Konsumen | Rata-rata |
|---|---|
| WiFi + HTTPS tiap 5 menit (±3–4 detik × ±120 mA) | ±1,5 mA |
| Deep sleep ESP32 + MCP23017 + PIR + SHT31 | ±0,05 mA |
| SGP40 (mode low-power Sensirion) | ±0,2–0,4 mA |
| Wake karena pintu (±2× per pemakaian, tanpa WiFi) | ±0,05 mA |
| **Total** | **±1,8–2,0 mA → ±50 hari** |

Angka ini masuk dalam target 1–1,5 bulan di dokumen keputusan, dengan catatan WiFi harus tersambung cepat. Caranya: IP statis serta channel dan BSSID disimpan di RTC RAM (pekerjaan firmware, Fase F1). Kalau sinyal lemah, waktu tersambung bisa berlipat dan umur baterai turun drastis. Survei sinyal WiFi itu penting.

## 3. Node tandon (×1)

```
 18650 ─► FireBeetle 2 ESP32-E
            3V3 ──► S  AO3401 (P-MOSFET)  D ──► VCC JSN-SR04T
                        G ──┬── 100 kΩ ke 3V3 (default MATI)
                            └── GPIO4   (LOW = sensor menyala)
            GPIO25 ──► TRIG
            GPIO27 ◄── ECHO   (aman langsung, karena sensor diberi daya 3,3 V)
            GND ─────► GND
```

- **JSN-SR04T versi 3.0** bekerja di 3,0–5,5 V. Dengan diberi daya dari rail 3V3, pin ECHO sudah 3,3 V sehingga tidak perlu pembagi tegangan. Kalau ternyata dapat versi lama (khusus 5 V), pakai pembagi 10 kΩ/20 kΩ di ECHO.
- Sensor ini menyedot beberapa mA saat diam, jadi **dayanya diputus dengan P-MOSFET** di antara pembacaan. Sebelum sensor dimatikan, setel TRIG ke LOW supaya sensor tidak mendapat daya balik lewat pin sinyal.
- **Zona buta ±25 cm.** Pasang transduser minimal 25 cm di atas permukaan air saat tandon penuh, di tengah tutup, dan jauh dari pancuran air masuk.
- Saat survei, ukur dua jarak: dari transduser ke dasar (tandon kosong) dan dari transduser ke air (tandon penuh). Firmware memakai keduanya untuk menghitung `tank_level_pct`.
- Pilihan alternatif: kalau tandonnya dekat salah satu toilet, JSN-SR04T bisa dipasang di node ruangan itu, sehingga tidak perlu node ketiga. Kode backend sudah mendukung `tank_node` sebagai perangkat terpisah, jadi desain di atas yang paling aman.

## 4. Daftar belanja

### 4.1 Per node ruangan (beli ×2)

| # | Barang | Jml | Perkiraan |
|---|---|---|---|
| 1 | FireBeetle 2 ESP32-E (DFRobot DFR0654). **Bukan** ESP32 DevKitC biasa. | 1 | Rp 150–220rb |
| 2 | Modul SGP40 (I²C) | 1 | Rp 100–180rb |
| 3 | Modul SHT31 (I²C, mis. GY-SHT31-D) | 1 | Rp 40–70rb |
| 4 | Modul MCP23017 (I²C, mis. CJMCU-2317) | 1 | Rp 25–40rb |
| 5 | PIR AM312 | 1 | Rp 10–15rb |
| 6 | Sensor pintu magnet kabel MC-38 (jumlah bilik + 1 cadangan) | 6–9 | Rp 60–100rb |
| 7 | Kabel alarm 4-core. Panjang tergantung survei, ±30–50 m per ruangan. | 1 roll / meteran | Rp 100–200rb |
| 8 | Trunking/duct kabel + klip | secukupnya | Rp 30–60rb |
| 9 | Resistor 1 MΩ, 100 kΩ, 1 kΩ + kapasitor 100 nF (beli kit) | — | Rp 15–25rb |
| 10 | Baut stainless M4 + potongan PVC/akrilik (probe banjir) + kabel 2-core | 1 set | Rp 10–20rb |
| 11 | Baterai 18650 asli berproteksi 3000–3500 mAh | 1 | Rp 60–90rb |
| 12 | Holder 18650 + kabel konektor JST PH2.0 | 1 | Rp 8–15rb |
| 13 | Box ABS IP65 ±115×90×55 mm | 1 | Rp 30–50rb |
| 14 | Rumah sensor berlubang / tutup ventilasi kecil | 1 | Rp 10–20rb |
| 15 | Cable gland PG7 | 4 | Rp 10–15rb |
| 16 | PCB lubang (perfboard), terminal block sekrup, pin header, kabel jumper | 1 set | Rp 20–35rb |
| | **Subtotal per node** | | **± Rp 680rb – 1,15jt** |

### 4.2 Node tandon (×1)

| # | Barang | Jml | Perkiraan |
|---|---|---|---|
| 1 | FireBeetle 2 ESP32-E | 1 | Rp 150–220rb |
| 2 | JSN-SR04T **v3.0** (waterproof, kabel 2,5 m) | 1 | Rp 60–100rb |
| 3 | MOSFET AO3401 (SOT-23, + adaptor/board SOT-23) atau modul load switch | 1 | Rp 5–15rb |
| 4 | Baterai 18650 + holder | 1 | Rp 70–105rb |
| 5 | Box ABS IP65 + cable gland | 1 | Rp 40–65rb |
| 6 | Perfboard + terminal + resistor | 1 set | Rp 15–25rb |
| | **Subtotal** | | **± Rp 340–530rb** |

### 4.3 Kondisional dan alat

| Barang | Kapan perlu | Perkiraan |
|---|---|---|
| Repeater WiFi 2.4 GHz | Sinyal di titik pasang ≤ 2 bar | Rp 150–250rb |
| 2 sel 18650 cadangan + charger 18650 eksternal | Opsi tukar baterai | Rp 150–250rb |
| Multimeter dengan rentang µA (200 µA) | Wajib untuk mengukur arus tidur di bench (Fase F1) | Rp 80–200rb |
| Solder + timah + flux, kabel USB-C data | Kalau belum punya | Rp 100–200rb |
| Silica gel sachet kecil | Di dalam box elektronik (bukan di rumah sensor) | Rp 10rb |

### 4.4 Total kasar

| | |
|---|---|
| 2 node ruangan | Rp 1,36 – 2,3jt |
| 1 node tandon | Rp 340 – 530rb |
| Cadangan, ongkir, dan tak terduga | ±Rp 200rb |
| **Total (tanpa alat & barang kondisional)** | **± Rp 1,9 – 3,0jt** |

Total ini lebih besar dari estimasi Rp 1,7–2,0jt di dokumen keputusan. Penyebabnya node tandon dihitung sebagai node penuh, MCP23017 dipasang sejak awal, dan harga modul sensor diambil di batas atas. Batas bawahnya masih dekat dengan estimasi awal.

## 5. Survei sebelum belanja

Hasil survei menentukan jumlah reed, panjang kabel, dan perlu tidaknya repeater.

- [ ] Jumlah bilik di toilet pria dan wanita (menentukan jumlah MC-38).
- [ ] Rute dan panjang kabel dari tiap pintu bilik ke titik node di plafon.
- [ ] Jenis pintu dan kusen (ada ruang untuk menempel magnet dan saklar?).
- [ ] Sinyal WiFi 2.4 GHz di titik pasang node (cek di HP; ≤ 2 bar → beli repeater).
- [ ] Titik lantai yang paling cepat tergenang (untuk probe banjir).
- [ ] Lokasi tandon, jarak ke toilet, tinggi tutup, serta jarak air saat penuh dan kosong.
- [ ] Ada stopkontak di dekat tandon? Kalau ada, node tandon bisa memakai adaptor 5 V tanpa baterai.

## 6. Urutan merakit

1. **Bench test per modul:** FireBeetle + SHT31 + SGP40 di breadboard, baca lewat serial.
2. Tambahkan MCP23017 + 2–3 reed. Pastikan wake dari INT bekerja dan hitungan bertambah saat pintu dibuka.
3. Ukur arus tidur dengan multimeter rentang µA. Targetnya puluhan µA, bukan mA.
4. Uji upload ke `ingest` memakai key perangkat asli. Data harus muncul di dashboard (Fase F1, kriteria penerimaan pertama).
5. Pindahkan rangkaian ke perfboard, masukkan ke box, lalu pasang dan jalani kalibrasi 2 minggu.
