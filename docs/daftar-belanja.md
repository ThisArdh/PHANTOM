# Daftar Belanja PHANTOM

Satu daftar untuk semuanya: **2 node toilet** (pria dan wanita) + **1 node tandon** + casing 3D print. Jumlah di bawah sudah total untuk ketiga node, jadi tinggal dicentang saat belanja.

Alasan pemilihan komponen dan rangkaiannya ada di [`hardware.md`](hardware.md). Desain casingnya ada di [`../hardware/enclosure/`](../hardware/enclosure/README.md).

> Harga adalah perkiraan marketplace Indonesia (Tokopedia/Shopee) dan bisa meleset. **Lakukan survei lokasi dulu** (§ Survei di `hardware.md`). Jumlah reed dan panjang kabel bergantung pada hasilnya.

## A. Modul elektronik

| ✓ | Barang | Jumlah | Perkiraan total |
|---|---|---|---|
| ☐ | FireBeetle 2 ESP32-E (DFRobot DFR0654). **Bukan** ESP32 DevKitC biasa, yang boros saat tidur. | 3 | Rp 450–660rb |
| ☐ | Modul SGP40 (I²C) | 2 | Rp 200–360rb |
| ☐ | Modul SHT40 atau SHT45 (I²C) | 2 | Rp 80–160rb |
| ☐ | Modul MCP23017 (I²C, mis. CJMCU-2317) | 2 (+1 cadangan) | Rp 75–120rb |
| ☐ | PIR AM312 | 2 (+1 cadangan) | Rp 30–45rb |
| ☐ | JSN-SR04T **versi 3.0** (waterproof, bisa 3,3 V) | 1 | Rp 60–100rb |
| ☐ | Saklar pelampung (float switch) vertikal | 1 | Rp 15–30rb |
| ☐ | MOSFET AO3401 + papan adaptor SOT-23 ke DIP | 2 + 2 | Rp 10–20rb |
| ☐ | Sensor pintu magnet kabel MC-38 | jumlah bilik + 2 (mis. 12–18) | Rp 90–200rb |
| | **Subtotal** | | **Rp 1,01–1,70jt** |

## B. Komponen kecil & perakitan

| ✓ | Barang | Jumlah | Perkiraan total |
|---|---|---|---|
| ☐ | Kit resistor (pastikan ada 1 MΩ, 100 kΩ, 1 kΩ) + kapasitor keramik 100 nF | 1 kit + 30 pcs | Rp 25–45rb |
| ☐ | Perfboard 5×7 cm (1 dipotong jadi 5×3 cm untuk tandon) | 4 | Rp 12–24rb |
| ☐ | Pin header jantan & betina, kabel jumper | 1 set | Rp 15–30rb |
| ☐ | Kabel JST PH2.0 2-pin (sambungan paket baterai) | 6 | Rp 12–24rb |
| ☐ | Terminal block sekrup 2-pin pitch 5 mm (ujung kabel reed) | 20 | Rp 15–30rb |
| | **Subtotal** | | **Rp 79–153rb** |

## C. Baterai

| ✓ | Barang | Jumlah | Perkiraan total |
|---|---|---|---|
| ☐ | Baterai 18650 **asli** 3000–3500 mAh berproteksi, merek dan model sama (Samsung 35E / LG MJ1 / Panasonic NCR18650B). Jangan beli yang bertuliskan "9900 mAh". | 12 (6 terpasang + 6 cadangan) | Rp 720rb–1,08jt |
| ☐ | Holder 2×18650 paralel (3 terpasang + 3 paket cadangan) | 6 | Rp 45–90rb |
| ☐ | Charger 18650 eksternal minimal 2 slot | 1 | Rp 80–200rb |
| | **Subtotal** | | **Rp 845rb–1,37jt** |

## D. Kabel, pemasangan, dan perlengkapan casing

| ✓ | Barang | Jumlah | Perkiraan total |
|---|---|---|---|
| ☐ | Kabel alarm 4-core (panjang sesuai survei) | 1 roll 100 m | Rp 150–300rb |
| ☐ | Trunking kabel + klip | secukupnya | Rp 50–120rb |
| ☐ | Baut stainless M4×20 + mur M4 stainless (2 kaki probe banjir) | 4 + 8 | Rp 15–30rb |
| ☐ | Lem epoksi 2 komponen | 1 | Rp 15–30rb |
| ☐ | Double tape busa outdoor | 1 | Rp 15–25rb |
| ☐ | Sekrup + fisher 6 mm (plafon, dinding, tutup toren) | 10 | Rp 10–20rb |
| ☐ | Sekrup tapping M3×6 (tiang perfboard) | 12 | Rp 5–10rb |
| ☐ | Insert panas (heat-set) M3 Ø4 × 5,7 mm | 1 pack | Rp 15–30rb |
| ☐ | Sekrup M3×8 countersunk + M3×12 + mur M3 | 4 + 1 + 1 | Rp 5–10rb |
| ☐ | Cable gland PG7 + vent membran M12 (kotak tandon) | 2 + 1 | Rp 15–30rb |
| ☐ | Tali gasket TPU atau busa Ø2 mm | 0,5 m | Rp 10–20rb |
| ☐ | Tali velcro pengikat | 3 | Rp 10–15rb |
| ☐ | Dempul non-silikon (plastisin epoksi atau busa). **Jangan silikon**, karena merusak SGP40. | 1 | Rp 10–25rb |
| ☐ | Silica gel sachet kecil | 5 | Rp 5–10rb |
| | **Subtotal** | | **Rp 330–675rb** |

## E. Casing 3D print

| ✓ | Barang | Jumlah | Perkiraan total |
|---|---|---|---|
| ☐ | Filamen PETG 1 kg (putih), cukup untuk semua part (±600 g) + cadangan gagal cetak | 1 | Rp 180–260rb |
| | *atau* jasa cetak 3D (±Rp 1–2rb/gram × ±600 g) | — | Rp 600rb–1,2jt |

Kalau kotak tandon kena matahari langsung, cetak kotak dan tutupnya dengan **ASA** (±150 g) supaya tidak getas karena UV.

## Total

| | Perkiraan |
|---|---|
| A + B + C + D + E (cetak sendiri) | **± Rp 2,4 – 4,2jt** |
| Versi hemat: tanpa paket baterai cadangan (−6 sel, −3 holder) dan tanpa charger eksternal (isi lewat USB-C board) | **± Rp 2,0 – 3,4jt** |
| Kalau memakai jasa cetak 3D | tambah ±Rp 0,4–0,9jt |

## Kondisional (beli setelah survei)

| ✓ | Barang | Kapan | Perkiraan |
|---|---|---|---|
| ☐ | Repeater WiFi 2.4 GHz | Sinyal di titik pasang node ≤ 2 bar | Rp 150–250rb |
| ☐ | Modul MCP23017 tambahan | Tidak perlu sampai 16 bilik per ruangan | — |
| ☐ | Adaptor 5 V + kabel | Ada stopkontak dekat toren (node tandon tanpa baterai) | Rp 30–60rb |

## Alat (kalau belum punya)

| ✓ | Alat | Untuk |
|---|---|---|
| ☐ | Solder + timah + flux | Merakit perfboard, memasang insert panas |
| ☐ | Multimeter dengan rentang **200 µA** | Wajib: mengukur arus tidur node (target puluhan µA) |
| ☐ | Tang potong & tang kupas kabel | Kabel reed |
| ☐ | Bor + mata bor 6 mm dan sesuai diameter transduser | Fisher, tutup toren |
| ☐ | Kabel USB-C **data** | Upload firmware |
| ☐ | Printer 3D (bed ≥ 160 × 160 mm), atau pakai jasa cetak | Casing |
