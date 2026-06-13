// Generator data simulator — murni & deterministik (rng di-inject).
// Skenario tumbuh per fase (plan): fase 1 cukup "normal"; nama-nama lain
// (bau_tinggi, jumat_ramai, air_habis, banjir, baterai_lemah, offline,
// bersih_palsu) menyusul di fase yang membutuhkannya.

import type { IngestPayload } from "../supabase/functions/_shared/contract";

export type ScenarioName =
  | "normal"
  | "bau_tinggi"
  | "bersih_palsu"
  | "jumat_ramai"
  | "air_habis"
  | "banjir"
  | "baterai_lemah";

export type DeviceKind = "room_node" | "tank_node";

export interface DeviceSimState {
  kind: DeviceKind;
  seq: number;
  /** Kumulatif per label bilik — meniru counter RTC RAM firmware. */
  stallCounts: Record<string, number>;
  batteryPct: number;
  vocIndex: number;
  tankLevelPct: number;
}

export interface TickOptions {
  now: Date;
  rng: () => number;
  scenario: ScenarioName;
}

export function createDeviceState(
  kind: DeviceKind,
  stallLabels: string[],
): DeviceSimState {
  const stallCounts: Record<string, number> = {};
  for (const label of stallLabels) stallCounts[label] = 0;
  return {
    kind,
    seq: -1,
    stallCounts,
    batteryPct: 100,
    vocIndex: 100,
    tankLevelPct: 85,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function nextTick(
  state: DeviceSimState,
  opts: TickOptions,
): { state: DeviceSimState; payload: IngestPayload } {
  const { rng } = opts;
  const next: DeviceSimState = {
    ...state,
    stallCounts: { ...state.stallCounts },
    seq: state.seq + 1,
  };

  // Baterai turun pelan di semua jenis node
  next.batteryPct = clamp(state.batteryPct - rng() * 0.05, 0, 100);

  if (next.kind === "room_node") {
    // Pemakaian bilik: 0-2 kunjungan per bilik per tick (skenario normal)
    let newUsage = 0;
    for (const label of Object.keys(next.stallCounts)) {
      const visits = rng() < 0.25 ? (rng() < 0.3 ? 2 : 1) : 0;
      next.stallCounts[label] += visits;
      newUsage += visits;
    }

    // VOC: bau_tinggi/bersih_palsu/jumat_ramai/banjir paksa range tinggi
    if (
      opts.scenario === "bau_tinggi" ||
      opts.scenario === "bersih_palsu" ||
      opts.scenario === "jumat_ramai"
    ) {
      next.vocIndex = clamp(180 + (rng() - 0.5) * 30, 155, 210);
    } else {
      const drift = (rng() - 0.5) * 8;
      next.vocIndex = clamp(state.vocIndex + drift + newUsage * 2, 60, 200);
    }

    // baterai_lemah: baterai habis cepat ke < 20%
    if (opts.scenario === "baterai_lemah") {
      next.batteryPct = clamp(state.batteryPct - rng() * 15, 0, 100);
    }

    const payload: IngestPayload = {
      seq: next.seq,
      sampled_at: opts.now.toISOString(),
      metrics: {
        voc_index: Math.round(next.vocIndex),
        temp_c: Math.round((27 + rng() * 4) * 10) / 10,
        rh_pct: Math.round((70 + rng() * 15) * 10) / 10,
        battery_pct: Math.round(next.batteryPct * 10) / 10,
        // banjir: flood = true
        flood: opts.scenario === "banjir" ? true : false,
      },
      // jumat_ramai: PIR tinggi di awal (seq 0-4), lalu sepi — mensimulasi habis sholat
      pir_count:
        opts.scenario === "jumat_ramai"
          ? next.seq < 5
            ? Math.floor(rng() * 5) + 3   // 3-7 trigger saat ramai
            : 0                             // sepi setelah seq 5
          : newUsage + (rng() < 0.3 ? 1 : 0),
      stall_counts: Object.entries(next.stallCounts).map(
        ([stall_label, cumulative_count]) => ({ stall_label, cumulative_count }),
      ),
    };
    return { state: next, payload };
  }

  // tank_node: level air turun pelan, sesekali naik (diisi ulang)
  // air_habis: level turun cepat ke bawah 20%
  const isAirHabis = opts.scenario === "air_habis";
  const refill = !isAirHabis && rng() < 0.02;
  next.tankLevelPct = refill
    ? 95
    : isAirHabis
    ? clamp(state.tankLevelPct - rng() * 10, 0, 100)
    : clamp(state.tankLevelPct - rng() * 0.8, 0, 100);

  const payload: IngestPayload = {
    seq: next.seq,
    sampled_at: opts.now.toISOString(),
    metrics: {
      tank_level_pct: Math.round(next.tankLevelPct * 10) / 10,
      battery_pct: Math.round(next.batteryPct * 10) / 10,
    },
  };
  return { state: next, payload };
}
