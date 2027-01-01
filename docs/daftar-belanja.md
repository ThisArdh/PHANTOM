# Daftar Belanja PHANTOM

Satu daftar untuk semuanya: **2 node toilet** (pria dan wanita) + **1 node tandon** + casing 3D print. Jumlah di bawah sudah total untuk ketiga node, jadi tinggal dicentang saat belanja.

Alasan pemilihan komponen dan rangkaiannya ada di [`hardware.md`](hardware.md). Desain casingnya ada di [`../hardware/enclosure/`](../hardware/enclosure/README.md).

> Harga adalah perkiraan marketplace Indonesia (Tokopedia/Shopee) dan bisa meleset. **Lakukan survei lokasi dulu** (§ Survei di `hardware.md`). Jumlah reed dan panjang kabel bergantung pada hasilnya.

## A. Modul elektronik

| ✓ | Barang | Jumlah | Perkiraan total |
|---|---|---|---|
| ☐ | FireBeetle 2 ESP32-E (DFRobot DFR0654). **Bukan** ESP32 DevKitC biasa, yang boros saat tidur. | 3 | Rp 450–660rb |
| ☐ | Modul BME680 (I²C): sensor bau + suhu + kelembapan + tekanan dalam satu modul | 2 | Rp 320–650rb |
| ☐ | Modul MCP23017 (I²C, mis. CJMCU-2317) | 2 (+1 cadangan) | Rp 75–120rb |
| ☐ | PIR AM312 | 2 (+1 cadangan) | Rp 30–45rb |
| ☐ | JSN-SR04T **versi 3.0** (waterproof, bisa 3,3 V) | 1 | Rp 60–100rb |
| ☐ | Saklar pelampung (float switch) vertikal | 1 | Rp 15–30rb |
| ☐ | MOSFET AO3401 + papan adaptor SOT-23 ke DIP | 2 + 2 | Rp 10–20rb |
| ☐ | Sensor pintu magnet kabel MC-38 | jumlah bilik + 2 (mis. 12–18) | Rp 90–200rb |
| | **Subtotal** | | **Rp 1,05–1,83jt** |

## B. Komponen kecil & perakitan

| ✓ | Barang | Jumlah | Perkiraan total |
|---|---|---|---|
| ☐ | Kit resistor (pastikan ada 1 MΩ, 100 kΩ, 1 kΩ) + kapasitor keramik 100 nF | 1 kit + 30 pcs | Rp 25–45rb |
| ☐ | Perfboard 6×8 cm untuk node toilet + 5×7 cm (dipotong 5×3 cm) untuk node tandon | 2 + 2 | Rp 14–28rb |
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
| ☐ | Dempul non-silikon (plastisin epoksi atau busa). **Jangan silikon**, karena merusak sensor gas BME680. | 1 | Rp 10–25rb |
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
| A + B + C + D + E (cetak sendiri) | **± Rp 2,5 – 4,3jt** |
| Versi hemat: tanpa paket baterai cadangan (−6 sel, −3 holder) dan tanpa charger eksternal (isi lewat USB-C board) | **± Rp 2,1 – 3,5jt** |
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

## Link toko (hasil pencarian 1 Januari 2027)

Harga dan stok marketplace cepat berubah, dan keaslian barang tidak bisa saya pastikan dari hasil pencarian. **Cek ulang spesifikasi, rating toko, dan ulasan sebelum membayar.**

| Barang | Link | Harga terlihat | Catatan |
|---|---|---|---|
| FireBeetle 2 ESP32-E | [easyware-id](https://www.tokopedia.com/easyware-id/firebeetle-2-esp32-e-iot-microcontroller-with-header-supports-wi-fi-bluetooth-1731002972299756672) · [it-electro](https://www.tokopedia.com/it-electro/firebeetle-esp32-e-iot-microcontroller-with-header-supports-wi-fi-b) | Rp235–245rb | Stok easyware tinggal sedikit. Pastikan "FireBeetle **2** ESP32-E". |
| **BME680** | [hwthinker](https://www.tokopedia.com/hwthinker/modul-bme680-temperature-humidity-pressure-air-quality-gas-sensor) · [it-electro](https://www.tokopedia.com/it-electro/bme680-temperature-humidity-pressure-air-quality-gas-sensor-module) · [akhishop MCU-680](https://www.tokopedia.com/akhishop/mcu-680-bme680-temperature-humidity-pressure-sensor-module) · [DFRobot Fermion](https://www.tokopedia.com/khursiot/dfrobot-fermion-bme680-environmental-sensor-breakout) | Rp160–325rb | Menggantikan SGP40 (tidak ada di toko lokal) dan SHT40. Pastikan chipnya **BME680**, bukan BME280 yang tidak punya sensor gas. Stok beberapa toko tinggal sedikit. |
| MCP23017 | [it-electro](https://www.tokopedia.com/it-electro/mcp23017-serial-interface-module-iic-i2c-spi-mcp23s17-bidirectional-16) · [rajacell](https://www.tokopedia.com/rajacell/mcp23017-spi-mcp23s17-10mhz-bidirectional-16-bit-i-o-expander-arduino) | Rp54–58rb | Pastikan versi I²C (MCP23017, bukan MCP23S17). |
| PIR AM312 | [hayashiindonesia](https://www.tokopedia.com/hayashiindonesia/pir-human-motion-detector-module-sensor-gerak-mini-body-sr301-am312) · [tekno-kreasi](https://www.tokopedia.com/tekno-kreasi-elektronik/pir-sensor-am312-sensor-gerak) | Rp17–35rb | Jangan tertukar dengan HC-SR501 yang besar. |
| JSN-SR04T | [protronics-robotics](https://www.tokopedia.com/protronics-robotics/jsn-sr04t-waterproof-ultrasonic-module-distance-sensor) · [sensorku-bekasi](https://www.tokopedia.com/sensorku-bekasi/sensor-jarak-distance-ultrasonic-waterproof-jsn-sr04t-dengan-kabel) | s.d. Rp100rb | Listing jarang menyebut versi. **Tanya penjual apakah v3.0** (bisa 3,3 V). Kalau versi lama, pakai pembagi tegangan di ECHO. |
| Saklar pelampung | [jogjarobotika 52 mm](https://www.tokopedia.com/jogjarobotika/water-level-float-switch-52mm-sensor-switch-saklar-pelampung-air) | ±Rp18rb | Cukup untuk sinyal ke ESP32. Jangan dipakai langsung untuk pompa. |
| AO3401 | [AO3401 A19T](https://shop-id.tokopedia.com/pdp/mosfet-ao3401-p-channel-4-2a-30v-sot-23-untuk-elektronik/1729744634989610948) | murah | P-channel, marking A19T. |
| MC-38 | [best-ay](https://www.tokopedia.com/best-ay/mc-38-magnetic-door-switch-arduino-sensor-pintu-jendela-magnet-mc38) · [cncstorejogja](https://www.tokopedia.com/cncstorejogja/sensor-pintu-jendela-door-window-magnet-magnetic-reedswitch-mc-38-mc38) | Rp7–23rb | Kabel bawaan ±30 cm, lalu disambung kabel alarm. Tipe NO/NC sama-sama bisa. |
| Baterai 18650 | [cari Molicel P30B / M35A](https://www.tokopedia.com/find/baterai-molicel-18650-p30b) | ±Rp100rb/sel | Samsung 35E asli hampir tidak ada yang wajar harganya di Tokopedia. Molicel lebih mudah dicari dari toko vape resmi. **Sel ini tanpa proteksi**, jadi tambahkan modul proteksi di bawah. |
| Modul proteksi 1S (DW01 + 8205A) | [supreme 3A](https://www.tokopedia.com/supreme/1s-li-ion-lithium-18650-bms-battery-charger-board-module-3-7v-3a) · [electron 2–3A](https://www.tokopedia.com/electron/bms-1s-battery-protection-charging-board-1s-18650-3-7v-4-2v-2a-3a) | Rp2–12rb | Satu per paket baterai (6 buah). Dipasang di antara holder dan konektor JST. |
| Holder 2×18650 (paralel, 3,7 V) | [digpart](https://www.tokopedia.com/digpart/dudukan-baterai-2x-18650-battery-holder-plastic-battery-storage) | ±Rp11rb | Pastikan keluarannya 3,7 V (paralel), **bukan** 7,4 V (seri). |
| Charger 18650 | [LiitoKala Lii-202](https://www.tokopedia.com/anniashop/liitokala-lii-202-charger-baterai-2-slot-18650-26650-usb-c-powerbank) | ±Rp102rb | 2 slot, USB-C. Butuh adaptor 5 V 2 A untuk mengisi 2 sel sekaligus. |
| Kabel 4-core | [cari kabel sensor isi 4 shielded](https://www.tokopedia.com/find/kabel-shielded-4-core) | bervariasi | Kabel sensor/alarm 22–24 AWG, 100 m. Kabel telepon 4 core juga bisa. |
| Cable gland PG7 | [cari cable gland PG7](https://www.tokopedia.com/find/cable-gland-pg7) | ±Rp2rb/pcs | Nylon IP68, rentang kabel sekitar 3–6 mm. |
| Insert panas M3 | [grosirresa, 100 pcs](https://www.tokopedia.com/grosirresa/m2-m2-5-m3-m4-m5-m6-m8-m10-brass-heat-insert-nut-double-twill-knurle-molding-injection-embedment-thread-hot-melt-nuts-3d-printer-1732086864652829901) | murah | Pilih M3, OD ±4–4,6 mm, panjang 4–5,7 mm. Sesuaikan lubang `INSERT_D` di `node-tandon.scad`. |
| Filamen PETG putih 1 kg | [cari PETG white](https://www.tokopedia.com/find/petg-white) | Rp165–195rb | Contoh: R3Dmaker, KREAfil, atau SUNLU. |
| Vent membran M12 | — | — | **Tidak ketemu di Tokopedia.** Opsional: lubangnya bisa ditutup cable gland PG7 kosong, atau titip beli di AliExpress ("M12 breather vent"). |
