import { describe, expect, it } from "vitest";
import { validatePayload } from "./contract";

describe("validatePayload", () => {
  it("menerima payload node ruangan yang valid", () => {
    const result = validatePayload({
      seq: 42,
      sampled_at: "2026-06-12T07:05:00.000Z",
      metrics: {
        voc_index: 113,
        temp_c: 29.4,
        rh_pct: 78.2,
        battery_pct: 91,
        flood: false,
      },
      pir_count: 3,
      stall_counts: [
        { stall_label: "Bilik 1", cumulative_count: 17 },
        { stall_label: "Bilik 2", cumulative_count: 9 },
      ],
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.seq).toBe(42);
      expect(result.payload.stall_counts).toHaveLength(2);
    }
  });

  it("menerima payload node tandon (tanpa stall_counts/pir)", () => {
    const result = validatePayload({
      seq: 7,
      sampled_at: "2026-06-12T07:05:00.000Z",
      metrics: { tank_level_pct: 64.5, battery_pct: 88 },
    });
    expect(result.ok).toBe(true);
  });

  it("menolak payload tanpa seq", () => {
    const result = validatePayload({
      sampled_at: "2026-06-12T07:05:00.000Z",
      metrics: {},
    });
    expect(result).toEqual({ ok: false, reason: expect.stringContaining("seq") });
  });

  it("menolak seq negatif atau pecahan", () => {
    for (const seq of [-1, 3.5]) {
      const result = validatePayload({
        seq,
        sampled_at: "2026-06-12T07:05:00.000Z",
        metrics: {},
      });
      expect(result.ok).toBe(false);
    }
  });

  it("menolak sampled_at yang bukan timestamp", () => {
    const result = validatePayload({ seq: 1, sampled_at: "kemarin sore", metrics: {} });
    expect(result.ok).toBe(false);
  });

  it("menolak cumulative_count negatif", () => {
    const result = validatePayload({
      seq: 1,
      sampled_at: "2026-06-12T07:05:00.000Z",
      metrics: {},
      stall_counts: [{ stall_label: "Bilik 1", cumulative_count: -2 }],
    });
    expect(result).toEqual({
      ok: false,
      reason: expect.stringContaining("cumulative_count"),
    });
  });

  it("menolak metrik non-angka (mis. voc_index NaN/string)", () => {
    for (const voc of [Number.NaN, "tinggi"]) {
      const result = validatePayload({
        seq: 1,
        sampled_at: "2026-06-12T07:05:00.000Z",
        metrics: { voc_index: voc },
      });
      expect(result.ok).toBe(false);
    }
  });
});
