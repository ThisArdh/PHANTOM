import { describe, expect, it } from "vitest";
import { isInCalibration, computePercentile, suggestThresholds } from "./calibrationLogic";

describe("isInCalibration", () => {
  const now = new Date("2026-06-13T10:00:00Z").getTime();

  it("null → tidak kalibrasi", () => {
    expect(isInCalibration(null, now)).toBe(false);
  });

  it("tanggal di masa lalu → tidak kalibrasi", () => {
    expect(isInCalibration("2026-06-12T00:00:00Z", now)).toBe(false);
  });

  it("tanggal di masa depan → kalibrasi aktif", () => {
    expect(isInCalibration("2026-06-27T00:00:00Z", now)).toBe(true);
  });

  it("tepat saat ini (batas) → tidak kalibrasi", () => {
    expect(isInCalibration(new Date(now).toISOString(), now)).toBe(false);
  });
});

describe("computePercentile", () => {
  it("array kosong → null", () => {
    expect(computePercentile([], 90)).toBeNull();
  });

  it("satu elemen → elemen itu sendiri", () => {
    expect(computePercentile([100], 90)).toBe(100);
  });

  it("P50 dari [1,2,3,4,5] → 3", () => {
    expect(computePercentile([1, 2, 3, 4, 5], 50)).toBe(3);
  });

  it("P90 dari [1..10] → 9 atau 10", () => {
    const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const p90 = computePercentile(arr, 90);
    expect(p90).toBeGreaterThanOrEqual(9);
    expect(p90!).toBeLessThanOrEqual(10);
  });

  it("urutan acak → sama dengan urutan terurut", () => {
    expect(computePercentile([5, 1, 3, 2, 4], 50)).toBe(computePercentile([1, 2, 3, 4, 5], 50));
  });
});

describe("suggestThresholds", () => {
  it("data kosong → null", () => {
    expect(suggestThresholds({ vocReadings: [], usagePerDay: [], vocP: 90, usageP: 90 })).toBeNull();
  });

  it("hanya voc kosong → null", () => {
    expect(suggestThresholds({ vocReadings: [], usagePerDay: [5, 10], vocP: 90, usageP: 90 })).toBeNull();
  });

  it("hanya usage kosong → null", () => {
    expect(suggestThresholds({ vocReadings: [100, 120], usagePerDay: [], vocP: 90, usageP: 90 })).toBeNull();
  });

  it("menghasilkan threshold berbasis persentil", () => {
    const voc = [50, 80, 100, 120, 150, 200];
    const usage = [5, 8, 10, 12];
    const result = suggestThresholds({ vocReadings: voc, usagePerDay: usage, vocP: 90, usageP: 75 });
    expect(result).not.toBeNull();
    expect(result!.suggestedVocThreshold).toBeGreaterThan(0);
    expect(result!.suggestedUsageThreshold).toBeGreaterThan(0);
  });

  it("threshold voc di-floor ke integer", () => {
    const result = suggestThresholds({ vocReadings: [101, 102, 103], usagePerDay: [5], vocP: 50, usageP: 50 });
    expect(Number.isInteger(result!.suggestedVocThreshold)).toBe(true);
    expect(Number.isInteger(result!.suggestedUsageThreshold)).toBe(true);
  });
});
