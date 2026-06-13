import { describe, expect, it } from "vitest";
import { validatePayload } from "../supabase/functions/_shared/contract";
import { createDeviceState, nextTick } from "./scenario";

// rng deterministik sederhana untuk test (mulberry32)
function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("skenario normal — node ruangan", () => {
  it("menghasilkan payload valid dengan seq naik & counter kumulatif tidak pernah turun", () => {
    const rng = seededRng(42);
    let state = createDeviceState("room_node", ["Bilik 1", "Bilik 2", "Bilik 3"]);
    let prevCounts: Record<string, number> = {};
    let prevSeq = -1;

    for (let i = 0; i < 50; i++) {
      const tick = nextTick(state, {
        now: new Date(Date.UTC(2026, 5, 12, 7, 0, i * 10)),
        rng,
        scenario: "normal",
      });
      state = tick.state;
      const payload = tick.payload;

      const validation = validatePayload(payload);
      expect(validation.ok, `tick ${i}: ${JSON.stringify(validation)}`).toBe(true);

      expect(payload.seq).toBe(prevSeq + 1);
      prevSeq = payload.seq;

      for (const sc of payload.stall_counts ?? []) {
        const prev = prevCounts[sc.stall_label] ?? 0;
        expect(sc.cumulative_count).toBeGreaterThanOrEqual(prev);
        prevCounts[sc.stall_label] = sc.cumulative_count;
      }
    }

    // Dalam 50 tick skenario normal harus ADA pemakaian (counter bergerak)
    const totalAkhir = Object.values(prevCounts).reduce((a, b) => a + b, 0);
    expect(totalAkhir).toBeGreaterThan(0);
  });
});

describe("skenario bau_tinggi — node ruangan", () => {
  it("menghasilkan VOC > 150 di setiap tick", () => {
    const rng = seededRng(99);
    let state = createDeviceState("room_node", ["Bilik 1", "Bilik 2"]);
    for (let i = 0; i < 10; i++) {
      const tick = nextTick(state, {
        now: new Date(Date.UTC(2026, 5, 12, 8, 0, i * 10)),
        rng,
        scenario: "bau_tinggi",
      });
      state = tick.state;
      expect(validatePayload(tick.payload).ok).toBe(true);
      expect(tick.payload.metrics.voc_index).toBeGreaterThan(150);
      expect(tick.payload.stall_counts).toBeDefined();
    }
  });
});

describe("skenario jumat_ramai — node ruangan", () => {
  it("seq 0-4: VOC tinggi + pir_count > 0; seq >= 5: pir_count = 0", () => {
    const rng = seededRng(55);
    let state = createDeviceState("room_node", ["Bilik 1"]);
    for (let i = 0; i < 10; i++) {
      const tick = nextTick(state, {
        now: new Date(Date.UTC(2026, 5, 13, 11, 30, i * 10)),
        rng,
        scenario: "jumat_ramai",
      });
      state = tick.state;
      expect(tick.payload.metrics.voc_index).toBeGreaterThan(150);
      if (i < 5) {
        expect(tick.payload.pir_count).toBeGreaterThan(0);
      } else {
        expect(tick.payload.pir_count).toBe(0);
      }
    }
  });
});

describe("skenario bersih_palsu — node ruangan", () => {
  it("VOC tetap > 150 bahkan setelah konfirmasi bersih (simulasi pembersihan palsu)", () => {
    const rng = seededRng(77);
    let state = createDeviceState("room_node", ["Bilik 1"]);
    for (let i = 0; i < 10; i++) {
      const tick = nextTick(state, {
        now: new Date(Date.UTC(2026, 5, 13, 9, 0, i * 10)),
        rng,
        scenario: "bersih_palsu",
      });
      state = tick.state;
      expect(tick.payload.metrics.voc_index).toBeGreaterThan(150);
    }
  });
});

describe("skenario air_habis — node tandon", () => {
  it("tank_level_pct < 20 setelah beberapa tick drain cepat", () => {
    const rng = seededRng(11);
    let state = createDeviceState("tank_node", []);
    state = { ...state, tankLevelPct: 50 };
    let reachedLow = false;
    for (let i = 0; i < 10; i++) {
      const tick = nextTick(state, {
        now: new Date(Date.UTC(2026, 5, 13, 9, 0, i * 10)),
        rng,
        scenario: "air_habis",
      });
      state = tick.state;
      if (state.tankLevelPct < 20) reachedLow = true;
    }
    expect(reachedLow).toBe(true);
  });
});

describe("skenario banjir — node ruangan", () => {
  it("flood = true di setiap tick", () => {
    const rng = seededRng(22);
    let state = createDeviceState("room_node", ["Bilik 1"]);
    for (let i = 0; i < 5; i++) {
      const tick = nextTick(state, {
        now: new Date(Date.UTC(2026, 5, 13, 10, 0, i * 10)),
        rng,
        scenario: "banjir",
      });
      state = tick.state;
      expect(tick.payload.metrics.flood).toBe(true);
      expect(validatePayload(tick.payload).ok).toBe(true);
    }
  });
});

describe("skenario baterai_lemah — node ruangan", () => {
  it("battery_pct < 20 setelah beberapa tick drain cepat", () => {
    const rng = seededRng(33);
    let state = createDeviceState("room_node", ["Bilik 1"]);
    state = { ...state, batteryPct: 50 };
    let reachedLow = false;
    for (let i = 0; i < 10; i++) {
      const tick = nextTick(state, {
        now: new Date(Date.UTC(2026, 5, 13, 11, 0, i * 10)),
        rng,
        scenario: "baterai_lemah",
      });
      state = tick.state;
      if (state.batteryPct < 20) reachedLow = true;
    }
    expect(reachedLow).toBe(true);
  });
});

describe("skenario normal — node tandon", () => {
  it("mengirim tank_level_pct tanpa stall_counts", () => {
    const rng = seededRng(7);
    let state = createDeviceState("tank_node", []);
    const tick = nextTick(state, {
      now: new Date("2026-06-12T07:00:00Z"),
      rng,
      scenario: "normal",
    });

    expect(validatePayload(tick.payload).ok).toBe(true);
    expect(tick.payload.metrics.tank_level_pct).toBeTypeOf("number");
    expect(tick.payload.stall_counts).toBeUndefined();
    expect(tick.payload.metrics.voc_index).toBeUndefined();
  });
});
