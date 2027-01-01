// Kontrak payload ingest — BEKU sejak Fase 1 (lihat plans/plan-toilet-masjid.md).
// Dipakai oleh: Edge Function ingest (Deno), simulator (Node), dan firmware (referensi).
// Murni TS tanpa dependensi runtime apa pun agar bisa diimpor dari semua lingkungan.

export interface StallCount {
  stall_label: string;
  /** Penghitung KUMULATIF sejak boot perangkat — bukan delta. */
  cumulative_count: number;
}

export interface IngestMetrics {
  /** Indeks VOC/IAQ (1-500, relatif baseline) — dari BME680 (BSEC IAQ); dulu SGP40 VOC Index. */
  voc_index?: number;
  temp_c?: number;
  rh_pct?: number;
  battery_pct?: number;
  flood?: boolean;
  /** Hanya node tandon (kind: tank_node). */
  tank_level_pct?: number;
}

export interface IngestPayload {
  /** Nomor urut monoton per perangkat — kunci idempotensi bersama device id. */
  seq: number;
  /** ISO 8601. */
  sampled_at: string;
  metrics: IngestMetrics;
  /** Jumlah trigger PIR sejak upload terakhir (indikator ramai). */
  pir_count?: number;
  stall_counts?: StallCount[];
}

export type ValidationResult =
  | { ok: true; payload: IngestPayload }
  | { ok: false; reason: string };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isNonNegativeInt(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

const NUMERIC_METRICS = [
  "voc_index",
  "temp_c",
  "rh_pct",
  "battery_pct",
  "tank_level_pct",
] as const;

export function validatePayload(input: unknown): ValidationResult {
  if (!isRecord(input)) return { ok: false, reason: "payload bukan objek" };

  if (!isNonNegativeInt(input.seq)) {
    return { ok: false, reason: "seq harus bilangan bulat >= 0" };
  }

  if (
    typeof input.sampled_at !== "string" ||
    Number.isNaN(Date.parse(input.sampled_at))
  ) {
    return { ok: false, reason: "sampled_at harus timestamp ISO yang valid" };
  }

  if (!isRecord(input.metrics)) {
    return { ok: false, reason: "metrics harus objek" };
  }
  for (const key of NUMERIC_METRICS) {
    const v = input.metrics[key];
    if (v !== undefined && !isFiniteNumber(v)) {
      return { ok: false, reason: `metrics.${key} harus angka` };
    }
  }
  if (
    input.metrics.flood !== undefined &&
    typeof input.metrics.flood !== "boolean"
  ) {
    return { ok: false, reason: "metrics.flood harus boolean" };
  }

  if (input.pir_count !== undefined && !isNonNegativeInt(input.pir_count)) {
    return { ok: false, reason: "pir_count harus bilangan bulat >= 0" };
  }

  if (input.stall_counts !== undefined) {
    if (!Array.isArray(input.stall_counts)) {
      return { ok: false, reason: "stall_counts harus array" };
    }
    for (const item of input.stall_counts) {
      if (!isRecord(item)) {
        return { ok: false, reason: "stall_counts berisi item bukan objek" };
      }
      if (typeof item.stall_label !== "string" || item.stall_label === "") {
        return { ok: false, reason: "stall_label harus string tidak kosong" };
      }
      if (!isNonNegativeInt(item.cumulative_count)) {
        return {
          ok: false,
          reason: "cumulative_count harus bilangan bulat >= 0",
        };
      }
    }
  }

  return { ok: true, payload: input as unknown as IngestPayload };
}
