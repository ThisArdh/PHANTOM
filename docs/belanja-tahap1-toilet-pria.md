# Belanja Tahap 1: Toilet Pria

Desain lengkap (lihat [`hardware.md`](hardware.md)), tetapi dipasang di **toilet pria saja** dulu. Node tandon dipisah sebagai **tambahan opsional**. Toilet wanita menyusul dengan daftar yang sama seperti bagian A–E di bawah.

Link toko dan catatan tiap barang ada di [`daftar-belanja.md`](daftar-belanja.md) § Link toko. Harga adalah perkiraan dari pencarian 1 Januari 2027 dan bisa berubah.

> **Hitung dulu jumlah bilik toilet pria** (= jumlah MC-38) dan ukur rute kabel dari tiap pintu bilik ke titik node di plafon sebelum belanja.

## Node toilet pria

### A. Elektronik

| ✓ | Barang | Jumlah | Perkiraan |
|---|---|---|---|
| ☐ | FireBeetle 2 ESP32-E | 1 | Rp235–245rb |
| ☐ | Modul **BME680** (bukan BME280) | 1 | Rp160–325rb |
| ☐ | Modul MCP23017 (I²C) | 1 | Rp54–58rb |
| ☐ | PIR AM312 | 2 (1 cadangan) | Rp34–70rb |
| ☐ | Sensor pintu magnet MC-38 | jumlah bilik + 1 (mis. 6–9) | Rp42–207rb |
| | **Subtotal** | | **Rp525–905rb** |

### B. Komponen kecil (rincian)

Cari dengan kata kunci di kolom terakhir. Jumlahnya sudah termasuk cadangan untuk 8 bilik. Kalau bilik lebih sedikit, tetap beli segini saja karena barangnya murah dan dijual per bungkus.

| ✓ | Barang | Spesifikasi | Jumlah | Kata kunci Tokopedia | Perkiraan |
|---|---|---|---|---|---|
| ☐ | Perfboard | **6 × 8 cm**, **double layer hijau (FR4)**, pitch 2,54 mm, ada lubang sekrup di 4 sudut (jarak pusat lubang ±56 × 76 mm) | 2 lembar | `PCB lubang 6x8 double layer` | Rp6–12rb |
| ☐ | Female header | 1 × 40 pin, pitch 2,54 mm, lurus. Dipotong sesuai jumlah pin supaya FireBeetle dan MCP23017 bisa dicabut-pasang | 3 batang | `female header 1x40 2.54` | Rp6–12rb |
| ☐ | Male header | 1 × 40 pin, pitch 2,54 mm, lurus. Untuk modul yang belum ada pin-nya dan titik sambung kabel | 2 batang | `pin header male 1x40 2.54` | Rp2–4rb |
| ☐ | Resistor 1 MΩ | 1/4 W, metal film 1 %. Pull-up reed dan pull-down probe banjir | 10 pcs | `resistor 1M 1/4 watt` | Rp2–5rb |
| ☐ | Resistor 1 kΩ | 1/4 W, metal film 1 %. Pengaman jalur reed dan penggerak probe | 10 pcs | `resistor 1K 1/4 watt` | Rp2–5rb |
| ☐ | Kapasitor 100 nF | Keramik, kode **104**, 50 V. Peredam gangguan kabel reed | 10 pcs | `kapasitor keramik 104` | Rp2–5rb |
| ☐ | Terminal block sekrup | **KF301-2P**, pitch 5,08 mm (biru). Ujung kabel tiap bilik dan probe banjir | 10 pcs | `terminal block KF301 2 pin` | Rp8–15rb |
| ☐ | Kabel JST PH2.0 2-pin | Sepasang (jantan + betina) dengan kabel. Menyambung paket baterai ke FireBeetle, jadi baterai bisa dicabut | 2 pasang | `kabel JST PH 2.0 2 pin` | Rp4–8rb |
| ☐ | Kabel jumper dupont | **Female–female**, 20 cm. Dari BME680 (di kantong sensor) dan PIR ke perfboard | 1 set isi 40 | `kabel jumper dupont female female 20cm` | Rp8–12rb |
| ☐ | Kabel tunggal untuk jalur perfboard | 24 AWG solid, beberapa warna | 1 set / 3 warna | `kabel tunggal 24 AWG` | Rp10–20rb |
| ☐ | Selongsong bakar (heat shrink) | Campuran Ø2–6 mm. Menutup sambungan kabel MC-38 ke kabel 4-core | 1 pack | `heat shrink assorted` | Rp10–15rb |
| ☐ | Timah solder + flux | Timah Ø0,8 mm 63/37 ber-rosin + flux pasta | 1 + 1 | `timah solder 0.8mm`, `flux pasta` | Rp15–30rb |
| ☐ | Cable ties kecil | 100 mm | 1 pack | `cable ties 10cm` | ±Rp5rb |
| | **Subtotal** | | | | **± Rp80–150rb** |

**Tips beli:**
- Kalau membeli **FireBeetle versi "with header"**, pin jantannya sudah tersolder. Pasangkan dengan female header di perfboard supaya board bisa dicabut kalau perlu diganti.
- Resistor, kapasitor, dan header biasanya dijual per 10 atau per batang. Beli di satu toko elektronik supaya ongkirnya sekali.
- Timah, flux, dan heat shrink tidak perlu dibeli kalau sudah punya solder kit.

### C. Baterai

| ✓ | Barang | Jumlah | Perkiraan |
|---|---|---|---|
| ☐ | Molicel 18650 (P30B / M35A), beli di toko resmi | 4 (2 terpasang + 2 cadangan) | ±Rp400rb |
| ☐ | Modul proteksi 1S DW01 + 8205A | 2 | Rp4–24rb |
| ☐ | Holder 2×18650 **paralel (3,7 V)** | 2 | ±Rp22rb |
| ☐ | Charger LiitoKala Lii-202 | 1 | ±Rp102rb |
| | **Subtotal** | | **Rp530–550rb** |

### D. Pemasangan

| ✓ | Barang | Jumlah | Perkiraan |
|---|---|---|---|
| ☐ | Kabel sensor 4-core (beli per meter sesuai survei, atau 1 roll) | ±30–50 m | Rp100–300rb |
| ☐ | Trunking kabel + klip | secukupnya | Rp30–80rb |
| ☐ | Baut stainless M4×20 + mur M4 stainless (probe banjir) | 2 + 4 | Rp8–15rb |
| ☐ | Lem epoksi 2 komponen | 1 | Rp15–30rb |
| ☐ | Double tape busa outdoor | 1 | Rp15–25rb |
| ☐ | Sekrup + fisher 6 mm | 4 | Rp5–10rb |
| ☐ | Sekrup tapping M3×6 | 4 | Rp3–5rb |
| ☐ | Tali velcro | 1 | ±Rp5rb |
| ☐ | Dempul non-silikon (**jangan silikon**) | 1 | Rp10–25rb |
| ☐ | Silica gel sachet | 2 | ±Rp5rb |
| | **Subtotal** | | **Rp200–500rb** |

### E. Casing 3D (PETG putih)

| File | Jumlah | Berat |
|---|---|---|
| `node-ruangan-cover.stl` | 1 | ±89 g |
| `node-ruangan-base.stl` | 1 | ±74 g |
| `node-tandon-flood_foot.stl` (kaki probe banjir) | 1 | ±7 g |

Total sekitar 170 g:
- **Jasa cetak:** ±Rp90–250rb, sudah termasuk ongkir.
- **Cetak sendiri:** 1 rol PETG, Rp165–195rb (sisanya bisa dipakai nanti untuk toilet wanita dan node tandon).

### Total node toilet pria

| Versi | Perkiraan |
|---|---|
| **Lengkap** (2 sel + paket cadangan + charger) | **± Rp1,4–2,3jt** |
| Hemat dulu (2 sel terpasang saja, tanpa paket cadangan dan charger; isi lewat USB-C) | ± Rp1,1–2,0jt |

Angka bawah tercapai dengan BME680 termurah, MC-38 termurah, dan kabel secukupnya.

## Tambahan opsional: node tandon

Bisa dibeli bersamaan atau menyusul. Tanpa node ini, dashboard belum menampilkan level air dan peringatan air habis belum jalan.

| ✓ | Barang | Jumlah | Perkiraan |
|---|---|---|---|
| ☐ | FireBeetle 2 ESP32-E | 1 | Rp235–245rb |
| ☐ | JSN-SR04T (tanya penjual: v3.0) | 1 | Rp60–100rb |
| ☐ | Saklar pelampung | 1 | ±Rp18rb |
| ☐ | MOSFET AO3401 + adaptor SOT-23 | 1 + 1 | ±Rp10rb |
| ☐ | Molicel 18650 | 2 (+2 cadangan) | Rp200–400rb |
| ☐ | Modul proteksi DW01 + holder 2×18650 | 1–2 | Rp15–35rb |
| ☐ | Cable gland PG7 | 2 | Rp4–10rb |
| ☐ | Insert panas M3 (1 pack) + sekrup M3×8 countersunk ×4 + M3×12 + mur | — | Rp20–40rb |
| ☐ | Tali gasket Ø2 mm | 0,5 m | Rp10–20rb |
| ☐ | Casing: kotak + tutup + dudukan transduser (±108 g; ASA kalau kena matahari) | — | Rp50–150rb |
| | **Subtotal node tandon** | | **± Rp620rb–1jt** |

Charger dan kit resistor dari node toilet pria bisa dipakai bersama.

## Alat (kalau belum punya)

Solder, multimeter dengan rentang **µA** (wajib, untuk mengecek arus tidur), tang potong dan tang kupas, bor, dan kabel USB-C data: ±Rp250–500rb.
