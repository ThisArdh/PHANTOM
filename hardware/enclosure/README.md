# Casing 3D print PHANTOM

![Semua casing](preview/semua-casing.png)

Baris atas adalah node ruangan: wajah cover (yang terlihat dari bawah), bagian dalam cover, dan base. Baris bawah adalah node tandon: kotak, tutup, dudukan transduser, dan kaki probe banjir.

| File STL | Untuk | Jml | Bahan | Orientasi cetak | Perkiraan berat* |
|---|---|---|---|---|---|
| `stl/node-ruangan-cover.stl` | Wajah node toilet (menghadap ke bawah) | 2 | PETG putih | Wajah di bed | ±100 g |
| `stl/node-ruangan-base.stl` | Dudukan di plafon | 2 | PETG putih/abu | Sisi plafon di bed (sudah dibalik di STL) | ±110 g |
| `stl/node-tandon-box.stl` | Kotak node tandon | 1 | ASA (kena matahari) atau PETG | Sisi belakang di bed | ±90 g |
| `stl/node-tandon-lid.stl` | Tutup kotak tandon | 1 | sama dengan kotak | Wajah di bed | ±30 g |
| `stl/node-tandon-transducer_mount.stl` | Dudukan JSN-SR04T di tutup toren | 1 | PETG/ASA | Flens di bed | ±12 g |
| `stl/node-tandon-flood_foot.stl` | Kaki probe banjir (satu per toilet) | 2 | PETG | Kaki di bed | ±11 g |

\* Berat dihitung dari volume padat, jadi ini batas atas. Totalnya sekitar **600 g**, jadi **1 rol PETG 1 kg** sudah cukup untuk semuanya plus cadangan kalau ada yang gagal cetak.

Semua bagian didesain **tanpa support**. Overhang paling curam 45°, termasuk alur kunci putarnya.

## Pengaturan cetak

- **Layer 0,2 mm, 4 perimeter, infill 20–25 % gyroid, 5 lapis atas/bawah.** Dinding yang tebal membuat casing tidak tembus lembap dan lebih kokoh.
- **Jangan pakai PLA.** PLA melunak di plafon yang panas dan menyerap lembap.
- Cover node ruangan berdiameter 150 mm, jadi butuh **bed minimal 160 × 160 mm** (Ender 3, Bambu A1/A1 mini, Prusa MK3/MK4 semua cukup).
- Supaya wajah cover terlihat halus, pakai bed PEI tekstur atau kaca. Permukaan bed itulah yang menjadi permukaan depan yang terlihat.
- Tidak punya printer? Jasa cetak 3D umumnya Rp 1–2rb per gram, jadi sekitar Rp 600rb–1,2jt untuk semua part.

## Node ruangan: cara merakit

1. **Sebelum mencetak, ukur PIR AM312-mu.** Ubah `PIR_D` di `node-ruangan.scad` kalau lensanya bukan Ø10 mm. Ukur juga holder 2×18650 (`BATT`); defaultnya 42 × 78 mm.
2. Base: pasang holder baterai di dudukan dan ikat dengan tali velcro lewat 2 slot di lantai base. Perfboard 5×7 cm disekrup ke 4 tiang dengan sekrup tapping M2,5/M3 × 6.
3. Modul SGP40 dan SHT40 dimasukkan ke **kantong sensor** (kotak kecil di dekat tepi). Kabel I²C lewat celah 6×3 mm, lalu celahnya ditutup **dempul atau busa non-silikon**. Kantong ini memisahkan udara toilet dari ruang elektronik, sehingga sensor membaca udara toilet, bukan udara di dalam casing.
4. PIR ditekan ke tabung penjepit di sisi dalam cover sampai lensanya muncul di lubang wajah.
5. Base disekrup ke plafon dengan 2 sekrup kepala rata (countersunk) + fisher. Kabel reed dari trunking masuk lewat **alur tersembunyi di balik base**, lalu naik ke lubang Ø12. Kabel tidak terlihat dari bawah.
6. Pasang cover: sejajarkan 3 jalur masuk dengan 3 tonjolan, dorong ke atas, lalu **putar searah jarum jam ±30°** (dilihat dari bawah) sampai terasa mengunci. Untuk ganti baterai, putar sebaliknya.
7. Arah pemasangan: kisi lengkung (kantong sensor) diarahkan ke tengah ruangan atau jalur ventilasi.

## Node tandon: cara merakit

1. Tekan **4 insert panas M3** (Ø4 × 5,7 mm) ke tiang sudut kotak dengan solder panas.
2. Pasang 2 cable gland PG7 (kabel JSN-SR04T dan kabel pelampung) dan 1 vent membran M12 di sisi bawah kotak.
3. Tali gasket TPU/busa Ø2 mm dimasukkan ke alur di sisi dalam tutup. Lidah di bibir kotak akan menekannya sehingga rapat dari cipratan air.
4. Tutup dipasang dengan 4 sekrup M3 × 8 kepala countersunk.
5. Kotak disekrup lewat 2 slot telinga ke dinding atau tiang di dekat toren, dengan **posisi tegak dan lubang kabel menghadap ke bawah**.
6. Transduser: bor tutup toren sesuai diameter transduser, sekrup dudukan dengan 3 sekrup, lalu masukkan transduser dan kencangkan baut jepit M3. **Ukur diameter transduser dulu** dan sesuaikan `TRANS_D` di `node-tandon.scad` (defaultnya 22,5 mm).

## Kaki probe banjir

Dua baut stainless M4 × 20 dimasukkan dari bawah. Mur bawah mengatur tinggi ujung baut (±2–3 mm dari lantai), mur atas mengunci baut sekaligus menjepit kabel (pakai skun ring atau disolder). Setelah dites, rongga atas diisi **lem epoksi** supaya kedap air. Tempel kaki ke lantai di titik yang paling cepat tergenang dengan double tape busa outdoor.

## Mengubah desain

Semua ukuran adalah parameter di bagian atas file `.scad`. Buka dengan [OpenSCAD](https://openscad.org) (gratis), ubah angkanya, tekan F6, lalu ekspor STL. Untuk ekspor dari terminal:

```sh
openscad -D 'part="cover"' -o stl/node-ruangan-cover.stl node-ruangan.scad
openscad -D 'part="base"'  -o stl/node-ruangan-base.stl  node-ruangan.scad
for p in box lid transducer_mount flood_foot; do
  openscad -D "part=\"$p\"" -o stl/node-tandon-$p.stl node-tandon.scad
done
```

Gunakan `part="assembly"` atau `part="exploded"` untuk melihat rakitannya.
