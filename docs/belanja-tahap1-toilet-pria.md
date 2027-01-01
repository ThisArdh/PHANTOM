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

### B. Komponen kecil

| ✓ | Barang | Jumlah | Perkiraan |
|---|---|---|---|
| ☐ | Kit resistor (ada 1 MΩ, 100 kΩ, 1 kΩ) + kapasitor 100 nF | 1 kit + 20 pcs | Rp25–45rb |
| ☐ | Perfboard 5×7 cm | 2 | Rp6–12rb |
| ☐ | Pin header jantan & betina, kabel jumper | 1 set | Rp15–30rb |
| ☐ | Kabel JST PH2.0 2-pin | 2 | Rp4–8rb |
| ☐ | Terminal block sekrup 2-pin | 10 | Rp8–15rb |
| | **Subtotal** | | **Rp60–110rb** |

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
