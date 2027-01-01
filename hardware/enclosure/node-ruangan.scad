// PHANTOM — casing node ruangan (dipasang di plafon toilet)
// Bentuk bundar pipih ala detektor asap: Ø150 × 33 mm.
// Dua bagian: BASE (disekrup ke plafon) + COVER (dikunci putar 3 titik, seperti tutup lampu plafon).
//
// Koordinat rakitan: z = 0 permukaan cover yang menghadap ke bawah (ke ruangan),
// z = H_TOTAL sisi yang menempel plafon.
//
// Render:  openscad -D 'part="cover"' -o cover.stl node-ruangan.scad
//          part = "cover" | "base" | "assembly" | "exploded"
// Cetak:   cover menghadap bawah (wajah di bed), base dibalik (sisi plafon di bed).
//          Didesain tanpa support. Bahan: PETG (tahan lembap & hangat). Jangan PLA.

part = "assembly";

$fn = 160;
eps = 0.01;

// ---------- Dimensi utama ----------
R_OUT      = 75;     // jari-jari luar
H_TOTAL    = 33.4;   // tinggi total terpasang
FACE_T     = 2.4;    // tebal wajah cover
SKIRT_T    = 3.2;    // tebal dinding cover
CHAMFER    = 3.5;    // chamfer tepi wajah (45°, aman dicetak tanpa support)
FLANGE_T   = 3.0;    // tebal flens base di tepi
FLOOR_T    = 4.0;    // tebal lantai base di dalam
RIM_T      = 1.8;    // tebal dinding bibir base
RIM_H      = 14;     // tinggi bibir base (dari bawah flens)
CLR        = 0.2;    // kelonggaran radial cover ↔ bibir

R_SKIRT_IN = R_OUT - SKIRT_T;          // 71.8
R_RIM_OUT  = R_SKIRT_IN - CLR;         // 71.6
R_RIM_IN   = R_RIM_OUT - RIM_T;        // 69.8
Z_SKIRT_TOP = H_TOTAL - FLANGE_T;      // 30.4  (tepi atas cover = bawah flens)
Z_FLOOR     = H_TOTAL - FLOOR_T;       // 29.4  (permukaan dalam lantai base)

// ---------- Kunci putar (bayonet) ----------
LUG_N      = 3;
LUG_ANG    = 10;     // lebar sudut tonjolan (°) ≈ 12,5 mm
LUG_DR     = 1.6;    // tonjolan radial keluar
LUG_Z0     = 20.4;   // z bawah tonjolan
LUG_Z1     = 24.4;   // z atas tonjolan (sisi plafon, ber-chamfer)
SLOT_ANG   = 15;     // lebar jalur masuk vertikal (°)
TWIST_ANG  = 32;     // jarak putar untuk mengunci (°); searah jarum jam dilihat dari bawah
GROOVE_DR  = 1.9;    // kedalaman alur di dinding cover

// ---------- Tata letak dalam (sumbu: +y ke arah kantong sensor) ----------
BATT   = [42, 78];   // holder 2×18650 paralel (x, y) ± 1 mm
BATT_C = [-27, 0];   // pusat dudukan baterai
PCB    = [60, 80];   // perfboard 6×8 cm
PCB_C  = [26, 0];
PCB_HOLE = [56, 76]; // jarak lubang perfboard 6×8 (pusat ke pusat) — cek papanmu
STANDOFF_H = 6;

POCKET   = [34, 20]; // kantong sensor BME680 (ukuran dalam)
POCKET_C = [0, 53];
POCKET_W = 1.6;

PIR_C    = [0, -52]; // lensa PIR AM312
PIR_D    = 10.4;     // diameter lubang lensa — UKUR PIR-mu, sesuaikan
PIR_BOSS = 6;        // tinggi tabung penjepit PIR

CABLE_C  = [40, -48]; // lubang masuk kabel reed (lewat alur di balik base)
SCREW_C  = [[-35, -50], [35, -50]]; // sekrup plafon (kepala countersunk di dalam)

// =====================================================================
module ring_sector(r0, r1, z0, z1, a0, a1) {
  // potongan cincin dari sudut a0 ke a1
  rotate([0, 0, a0])
    rotate_extrude(angle = a1 - a0, $fn = 240)
      translate([r0, z0]) square([r1 - r0, z1 - z0]);
}

module profile_sector(pts, a0, a1) {
  rotate([0, 0, a0]) rotate_extrude(angle = a1 - a0, $fn = 240) polygon(pts);
}

// ---------------------------- COVER ----------------------------------
module cover_shell() {
  rotate_extrude($fn = 240)
    polygon([
      [0, 0],
      [R_OUT - CHAMFER, 0],
      [R_OUT, CHAMFER],
      [R_OUT, Z_SKIRT_TOP],
      [R_SKIRT_IN, Z_SKIRT_TOP],
      [R_SKIRT_IN, FACE_T],
      [0, FACE_T],
    ]);
}

module cover_bayonet_cuts() {
  for (i = [0 : LUG_N - 1]) {
    a = i * 360 / LUG_N;
    // jalur masuk vertikal (terbuka ke tepi atas)
    ring_sector(R_SKIRT_IN - 0.5, R_SKIRT_IN + GROOVE_DR, LUG_Z0 - 0.6, Z_SKIRT_TOP + 1,
                a - SLOT_ANG / 2, a + SLOT_ANG / 2);
    // alur putar horizontal; atapnya chamfer 45° supaya tidak butuh support
    profile_sector([
        [R_SKIRT_IN - 0.5, LUG_Z0 - 0.6],
        [R_SKIRT_IN + GROOVE_DR, LUG_Z0 - 0.6],
        [R_SKIRT_IN + GROOVE_DR, LUG_Z1 - 1.4],
        [R_SKIRT_IN, LUG_Z1 - 1.4 + GROOVE_DR],
        [R_SKIRT_IN - 0.5, LUG_Z1 - 1.4 + GROOVE_DR],
      ], a - SLOT_ANG / 2 - TWIST_ANG, a + SLOT_ANG / 2);
    // takik kecil penanda "terkunci" di ujung alur
    ring_sector(R_SKIRT_IN - 0.5, R_SKIRT_IN + GROOVE_DR + 0.4, LUG_Z0 - 0.6, LUG_Z0 + 1.2,
                a - TWIST_ANG - LUG_ANG / 2, a - TWIST_ANG + LUG_ANG / 2);
  }
}

module grille_cuts() {
  // kisi lengkung konsentris di atas kantong sensor — "alis" di wajah cover
  for (r = [45.5, 49.5, 53.5, 57.5, 61.5]) {
    half = asin(min(1, 13.5 / r));
    intersection() {
      translate([0, 0, -1]) difference() {
        cylinder(r = r + 0.9, h = FACE_T + 2);
        translate([0, 0, -1]) cylinder(r = r - 0.9, h = FACE_T + 4);
      }
      translate([0, 0, -1]) rotate([0, 0, 90 - half])
        rotate_extrude(angle = 2 * half, $fn = 240) square([R_OUT, FACE_T + 2]);
    }
  }
}

module face_details() {
  // alur hias melingkar tipis 0.4 mm di wajah
  translate([0, 0, -eps]) difference() {
    cylinder(r = 66.6, h = 0.4);
    translate([0, 0, -1]) cylinder(r = 65.8, h = 2);
  }
  // lubang lensa PIR dengan countersink lembut
  translate([PIR_C[0], PIR_C[1], -1]) cylinder(d = PIR_D, h = FACE_T + 2);
  translate([PIR_C[0], PIR_C[1], -eps]) cylinder(d1 = PIR_D + 3, d2 = PIR_D, h = 1.5);
}

module pir_boss() {
  translate([PIR_C[0], PIR_C[1], FACE_T - eps]) difference() {
    cylinder(d = PIR_D + 3.2, h = PIR_BOSS);
    translate([0, 0, -1]) cylinder(d = PIR_D + 0.2, h = PIR_BOSS + 2);
    // celah supaya tabung sedikit lentur menjepit PIR
    translate([-0.6, -10, 1.5]) cube([1.2, 20, PIR_BOSS]);
  }
}

module cover() {
  difference() {
    union() { cover_shell(); pir_boss(); }
    cover_bayonet_cuts();
    grille_cuts();
    face_details();
  }
}

// ----------------------------- BASE ----------------------------------
module base_body() {
  // flens tepi + lantai
  translate([0, 0, Z_SKIRT_TOP]) cylinder(r = R_OUT, h = FLANGE_T);
  translate([0, 0, Z_FLOOR]) cylinder(r = R_RIM_OUT, h = FLOOR_T);
  // bibir tempat kunci putar
  translate([0, 0, Z_SKIRT_TOP - RIM_H])
    difference() {
      cylinder(r = R_RIM_OUT, h = RIM_H + eps);
      translate([0, 0, -1]) cylinder(r = R_RIM_IN, h = RIM_H + 2);
    }
  // tonjolan bayonet (sisi plafon di-chamfer — sisi ini menghadap bed saat base dicetak terbalik)
  for (i = [0 : LUG_N - 1])
    profile_sector([
        [R_RIM_IN + 0.5, LUG_Z0],
        [R_RIM_OUT + LUG_DR, LUG_Z0],
        [R_RIM_OUT + LUG_DR, LUG_Z1 - LUG_DR - 0.3],
        [R_RIM_OUT, LUG_Z1 - 0.3],
        [R_RIM_IN + 0.5, LUG_Z1 - 0.3],
      ], i * 360 / LUG_N - TWIST_ANG - LUG_ANG / 2, i * 360 / LUG_N - TWIST_ANG + LUG_ANG / 2);
}

module battery_cradle() {
  w = 1.6; h = 8;
  translate([BATT_C[0], BATT_C[1], Z_FLOOR - h + eps])
    difference() {
      translate([-(BATT[0] / 2 + w), -(BATT[1] / 2 + w), 0])
        cube([BATT[0] + 2 * w, BATT[1] + 2 * w, h]);
      translate([-BATT[0] / 2, -BATT[1] / 2, -1]) cube([BATT[0], BATT[1], h + 2]);
      // bukaan jari di sisi panjang untuk mengangkat paket baterai
      for (s = [-1, 1]) translate([s * (BATT[0] / 2 + w / 2) - 3, -9, -1]) cube([6, 18, h + 2]);
    }
}

module standoffs() {
  for (sx = [-1, 1], sy = [-1, 1])
    translate([PCB_C[0] + sx * PCB_HOLE[0] / 2, PCB_C[1] + sy * PCB_HOLE[1] / 2, Z_FLOOR - STANDOFF_H + eps])
      difference() {
        cylinder(d = 6.5, h = STANDOFF_H);
        translate([0, 0, -1]) cylinder(d = 2.5, h = STANDOFF_H); // sekrup tapping M3 / M2.5
      }
}

module sensor_pocket() {
  // dinding kantong naik sampai 0,6 mm dari wajah cover → ruang sensor terpisah dari elektronik
  z0 = FACE_T + 0.6;
  translate([POCKET_C[0], POCKET_C[1], z0])
    difference() {
      translate([-(POCKET[0] / 2 + POCKET_W), -(POCKET[1] / 2 + POCKET_W), 0])
        cube([POCKET[0] + 2 * POCKET_W, POCKET[1] + 2 * POCKET_W, Z_FLOOR - z0 + eps]);
      translate([-POCKET[0] / 2, -POCKET[1] / 2, -1]) cube([POCKET[0], POCKET[1], Z_FLOOR]);
      // celah kabel I²C 6×3 mm di sisi dalam (tutup dengan dempul non-silikon)
      translate([-3, -(POCKET[1] / 2 + POCKET_W) - 1, Z_FLOOR - z0 - 6]) cube([6, POCKET_W + 2, 3]);
    }
}

module base_cuts() {
  // lubang kabel + alur tersembunyi di balik base (kabel merayap di plafon lalu masuk dari bawah base)
  translate([CABLE_C[0], CABLE_C[1], Z_FLOOR - 1]) cylinder(d = 12, h = FLOOR_T + 2);
  a = atan2(CABLE_C[1], CABLE_C[0]);
  rotate([0, 0, a]) translate([norm(CABLE_C), -6, H_TOTAL - 2.5]) cube([R_OUT, 12, 3]);
  // sekrup plafon: countersunk dari dalam
  for (p = SCREW_C) translate([p[0], p[1], 0]) {
    translate([0, 0, Z_FLOOR - 1]) cylinder(d = 4.4, h = FLOOR_T + 2);
    translate([0, 0, Z_FLOOR - eps]) cylinder(d1 = 8.6, d2 = 4.4, h = 2.1);
  }
  // slot tali velcro pengikat holder baterai
  for (sy = [-22, 22]) translate([BATT_C[0] - 10, sy - 1.5, Z_FLOOR - 1]) cube([20, 3, FLOOR_T + 2]);
  // lubang kabel ke kantong sensor dari elektronik ada di dinding kantong (lihat sensor_pocket)
  // tanda arah putar di flens (panah kecil timbul dihilangkan → cukup takik)
  translate([R_OUT - 1.2, -1, Z_SKIRT_TOP - eps]) cube([2, 2, FLANGE_T + 1]);
}

module base() {
  difference() {
    union() { base_body(); battery_cradle(); standoffs(); sensor_pocket(); }
    base_cuts();
  }
}

// ---------------------------- PILIH ----------------------------------
if (part == "cover") cover();
else if (part == "base") translate([0, 0, H_TOTAL]) rotate([180, 0, 0]) base();
else if (part == "exploded") { color("WhiteSmoke") cover(); color("Silver") translate([0, 0, 45]) base(); }
else if (part == "assembly") { color("WhiteSmoke") cover(); color("Silver") base(); }
