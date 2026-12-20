// Label & warna status bersama untuk dashboard, detail ruangan, dan halaman publik.
import type { RoomState } from "@/types/db";

export const STATE_LABEL: Record<RoomState, string> = {
  BERSIH: "Bersih",
  PERLU_DIBERSIHKAN: "Perlu dibersihkan",
  MENUNGGU_KONFIRMASI: "Menunggu marbot",
  VERIFIKASI: "Dicek ulang",
};

/** Penjelasan satu kalimat untuk tiap status (untuk pengurus). */
export const STATE_HINT: Record<RoomState, string> = {
  BERSIH: "Tidak ada tanda kotor.",
  PERLU_DIBERSIHKAN: "Ambang bau, pemakaian, atau waktu terlampaui.",
  MENUNGGU_KONFIRMASI: "Marbot sudah diberi tahu, belum konfirmasi.",
  VERIFIKASI: "Baru dibersihkan — sensor sedang memastikan bau hilang.",
};

/** Kelas warna: teks, latar lembut, dan rel (garis tebal) per status. */
export const STATE_TONE: Record<RoomState, { text: string; soft: string; rail: string; dot: string }> = {
  BERSIH: { text: "text-jade-deep", soft: "bg-jade-soft", rail: "bg-jade", dot: "bg-jade" },
  PERLU_DIBERSIHKAN: { text: "text-saffron-deep", soft: "bg-saffron-soft", rail: "bg-saffron", dot: "bg-saffron" },
  MENUNGGU_KONFIRMASI: { text: "text-saffron-deep", soft: "bg-saffron-soft", rail: "bg-saffron", dot: "bg-saffron" },
  VERIFIKASI: { text: "text-iris", soft: "bg-iris-soft", rail: "bg-iris", dot: "bg-iris" },
};

export const INCIDENT_LABEL: Record<string, string> = {
  offline: "tidak mengirim data",
  battery_low: "baterai lemah",
  water_low: "air tandon rendah",
  flood: "lantai tergenang",
  jamaah_report: "dilaporkan kotor oleh jamaah",
};

/** Insiden yang butuh tindakan fisik segera. */
export const URGENT_INCIDENTS = new Set(["flood", "water_low"]);

/** Warna CSS (variabel tema) per status, untuk SVG/ring/batang. */
export const STATE_COLOR: Record<RoomState, string> = {
  BERSIH: "var(--color-jade)",
  PERLU_DIBERSIHKAN: "var(--color-saffron)",
  MENUNGGU_KONFIRMASI: "var(--color-saffron)",
  VERIFIKASI: "var(--color-iris)",
};
