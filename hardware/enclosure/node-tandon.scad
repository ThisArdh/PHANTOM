// PHANTOM — kotak node tandon + dudukan transduser JSN-SR04T + kaki probe banjir
//
// part = "box" | "lid" | "transducer_mount" | "flood_foot" | "assembly"
// Cetak:
//   box  : sisi belakang di bed (terbuka ke atas).          Bahan: ASA (tahan UV) atau PETG.
//   lid  : wajah depan di bed (tulisan terbaca setelah dibalik).
//   transducer_mount, flood_foot : sisi datar di bed.        Bahan: PETG.
// Semua tanpa support.

part = "assembly";
$fn = 96;
eps = 0.01;

// ---------------- Kotak ----------------
IN    = [80, 100, 34];   // dalam: lebar (x), tinggi (y, terpasang vertikal), kedalaman (z)
WALL  = 2.4;
BACK  = 3.0;
R     = 9;               // jari-jari sudut luar
LID_T = 3.0;
OUT   = [IN[0] + 2 * WALL, IN[1] + 2 * WALL];
BOSS_D = 8;              // tiang sudut untuk insert panas M3 (Ø4.0 × 5.7)
INSERT_D = 4.0;
GLAND_D = 12.6;          // PG7
TONGUE  = [1.2, 1.6];    // lidah di bibir kotak (lebar, tinggi) → masuk alur gasket di tutup
GROOVE  = [2.4, 2.2];    // alur tutup untuk tali gasket TPU/busa Ø2 mm
EAR_W   = 22;            // telinga dudukan atas & bawah

module rrect(size, r, h) {
  linear_extrude(h) offset(r) offset(-r) square(size, center = true);
}

module boss_positions() {
  for (sx = [-1, 1], sy = [-1, 1])
    translate([sx * (IN[0] / 2 - BOSS_D / 2 + 1), sy * (IN[1] / 2 - BOSS_D / 2 + 1), 0]) children();
}

module box() {
  difference() {
    union() {
      rrect(OUT, R, BACK + IN[2]);
      // telinga dudukan (sekrup ke dinding/tiang tandon)
      for (sy = [-1, 1]) translate([0, sy * (OUT[1] / 2 + 7), 0]) rrect([EAR_W + 14, 24], 7, BACK);
    }
    // ruang dalam
    translate([0, 0, BACK]) rrect([IN[0], IN[1]], R - WALL, IN[2] + 1);
    // lubang telinga (slot, supaya bisa disetel)
    for (sy = [-1, 1]) translate([0, sy * (OUT[1] / 2 + 10), -1]) hull() {
      translate([-3, 0, 0]) cylinder(d = 4.6, h = BACK + 2);
      translate([3, 0, 0]) cylinder(d = 4.6, h = BACK + 2);
    }
    // 2 lubang cable gland PG7 di sisi bawah (menghadap ke bawah → air hujan tidak masuk)
    for (sx = [-18, 18]) translate([sx, -OUT[1] / 2 - 1, BACK + IN[2] / 2]) rotate([-90, 0, 0])
      cylinder(d = GLAND_D, h = WALL + 2);
    // ventilasi membran M12 di sisi bawah, tengah
    translate([0, -OUT[1] / 2 - 1, BACK + IN[2] / 2]) rotate([-90, 0, 0]) cylinder(d = 12.2, h = WALL + 2);
  }
  // tiang sudut + lubang insert
  boss_positions() difference() {
    cylinder(d = BOSS_D, h = BACK + IN[2]);
    translate([0, 0, BACK + IN[2] - 6]) cylinder(d = INSERT_D, h = 7);
  }
  // lidah gasket di bibir
  translate([0, 0, BACK + IN[2] - eps]) difference() {
    rrect([OUT[0] - WALL, OUT[1] - WALL], R - WALL / 2, TONGUE[1]);
    translate([0, 0, -1]) rrect([OUT[0] - WALL - 2 * TONGUE[0], OUT[1] - WALL - 2 * TONGUE[0]], R - WALL / 2 - TONGUE[0], TONGUE[1] + 2);
  }
  // rel holder 2×18650 (78×42) di bagian atas, tiang perfboard 5×3 cm di bawahnya
  translate([0, 18, BACK - eps]) difference() {
    rrect([42 + 3.2, 78 + 3.2], 1, 6);
    translate([0, 0, -1]) cube([42, 78, 10], center = true);
    for (sx = [-1, 1]) translate([sx * 22, 0, 3]) cube([6, 18, 10], center = true);
  }
  for (sx = [-1, 1], sy = [-1, 1]) translate([sx * 23 + 0, -35 + sy * 13, BACK - eps]) difference() {
    cylinder(d = 6, h = 5);
    translate([0, 0, 1]) cylinder(d = 2.5, h = 5);
  }
}

module lid() {
  // dicetak wajah di bed (z=0 = wajah depan)
  difference() {
    union() {
      // wajah dengan chamfer 1,5 mm di tepi bed
      hull() {
        rrect([OUT[0] - 3, OUT[1] - 3], R - 1.5, eps);
        translate([0, 0, 1.5]) rrect(OUT, R, LID_T - 1.5);
      }
    }
    // alur gasket di sisi dalam
    translate([0, 0, LID_T - GROOVE[1]]) difference() {
      rrect([OUT[0] - WALL + GROOVE[0] - TONGUE[0], OUT[1] - WALL + GROOVE[0] - TONGUE[0]], R - WALL / 2 + 1, GROOVE[1] + 1);
      translate([0, 0, -1]) rrect([OUT[0] - WALL - GROOVE[0] - TONGUE[0], OUT[1] - WALL - GROOVE[0] - TONGUE[0]], R - WALL / 2 - 1.5, GROOVE[1] + 3);
    }
    // lubang sekrup M3 countersunk dari depan
    boss_positions() {
      translate([0, 0, -1]) cylinder(d = 3.4, h = LID_T + 2);
      translate([0, 0, -eps]) cylinder(d1 = 6.6, d2 = 3.4, h = 1.6);
    }
    // ukiran nama (dicerminkan karena dicetak terbalik)
    translate([0, -10, -eps]) mirror([0, 1, 0]) linear_extrude(0.6)
      text("PHANTOM", size = 7.5, font = "Liberation Sans:style=Bold", halign = "center", valign = "center", spacing = 1.15);
    translate([0, 2, -eps]) mirror([0, 1, 0]) linear_extrude(0.6)
      text("tandon", size = 4.5, font = "Liberation Sans", halign = "center", valign = "center", spacing = 1.2);
    // garis aksen tipis seperti level air
    for (i = [0 : 2]) translate([0, 22 + i * 4.5, -eps]) linear_extrude(0.4)
      square([44 - i * 12, 1.2], center = true);
  }
}

// ---------------- Dudukan transduser ----------------
TRANS_D = 22.5;   // diameter badan transduser JSN-SR04T — UKUR DULU, lalu sesuaikan
module transducer_mount() {
  difference() {
    union() {
      cylinder(d = 56, h = 3.2);
      cylinder(d = TRANS_D + 8, h = 12);
    }
    translate([0, 0, -1]) cylinder(d = TRANS_D + 0.3, h = 20);
    // 3 sekrup ke tutup tandon
    for (a = [90, 210, 330]) rotate([0, 0, a]) translate([21, 0, -1]) {
      cylinder(d = 3.6, h = 6);
      translate([0, 0, 3.2 - 1.6 + 1 + eps]) cylinder(d1 = 3.6, d2 = 6.8, h = 1.6);
    }
    // celah jepit + lubang baut M3 untuk mengencangkan
    translate([-0.8, 0, 4]) cube([1.6, 30, 10]);
    translate([-10, TRANS_D / 2 + 2, 8]) rotate([0, 90, 0]) cylinder(d = 3.2, h = 20);
  }
}

// ---------------- Kaki probe banjir ----------------
// Dua baut stainless M4 berjarak 9 mm (celah ±5 mm). Ujung baut 2–3 mm di atas lantai,
// disetel dengan mur atas-bawah. Rongga atas diisi lem epoksi setelah kabel disolder.
module flood_foot() {
  L = 60; W = 30; H = 9;
  difference() {
    union() {
      // badan bentuk kerikil (stadium) dengan chamfer atas
      hull() {
        for (sx = [-1, 1]) translate([sx * (L - W) / 2, 0, 3]) cylinder(d = W, h = H - 4.5);
        for (sx = [-1, 1]) translate([sx * (L - W) / 2, 0, 3]) cylinder(d = W - 3, h = H - 3);
      }
      // 3 kaki 3 mm → air genangan bisa masuk ke bawah badan
      for (p = [[-22, 0], [16, 9], [16, -9]]) translate([p[0], p[1], 0]) cylinder(d = 6, h = 3 + eps);
    }
    for (sx = [-4.5, 4.5]) translate([sx, 0, -1]) {
      cylinder(d = 4.3, h = H + 2);                                  // baut M4
      translate([0, 0, H + 1 - 3.6]) cylinder(d = 8.1, h = 4, $fn = 6); // mur M4 di atas
    }
    // rongga kabel + epoksi
    translate([0, 0, H - 3]) hull() {
      for (sx = [-4.5, 4.5]) translate([sx, 0, 0]) cylinder(d = 10, h = 4);
    }
    translate([4, -2.5, H - 3]) cube([L, 5, 4]);
  }
}

if (part == "box") box();
else if (part == "lid") lid();
else if (part == "transducer_mount") transducer_mount();
else if (part == "flood_foot") flood_foot();
else if (part == "assembly") {
  color("#d9dce4") box();
  color("#f3f3f6") translate([0, 0, BACK + IN[2] + LID_T + 25]) rotate([180, 0, 0]) lid();
  color("#c8ccd6") translate([95, 0, 0]) transducer_mount();
  color("#c8ccd6") translate([95, -70, 0]) flood_foot();
}
