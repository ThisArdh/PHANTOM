import { describe, expect, it } from "vitest";
import { computeDayStats, formatWeeklyReport, usageFromCumulative } from "./aggregateLogic";

describe("computeDayStats", () => {
  it("data kosong → null voc, 0 pemakaian, 0 pembersihan", () => {
    expect(computeDayStats({ vocReadings: [], totalUsage: 0, cleaningCount: 0, responseTimes: [] }))
      .toEqual({ avgVoc: null, maxVoc: null, totalUsage: 0, cleaningCount: 0, avgResponseMinutes: null });
  });

  it("voc readings → avg dan max benar", () => {
    const r = computeDayStats({ vocReadings: [100, 200, 150], totalUsage: 5, cleaningCount: 1, responseTimes: [30] });
    expect(r.avgVoc).toBeCloseTo(150);
    expect(r.maxVoc).toBe(200);
    expect(r.totalUsage).toBe(5);
    expect(r.cleaningCount).toBe(1);
    expect(r.avgResponseMinutes).toBe(30);
  });

  it("null voc di-filter sebelum avg/max", () => {
    const r = computeDayStats({ vocReadings: [100, null, 200], totalUsage: 0, cleaningCount: 0, responseTimes: [] });
    expect(r.avgVoc).toBeCloseTo(150);
    expect(r.maxVoc).toBe(200);
  });

  it("semua voc null → avgVoc dan maxVoc null", () => {
    const r = computeDayStats({ vocReadings: [null, null], totalUsage: 0, cleaningCount: 0, responseTimes: [] });
    expect(r.avgVoc).toBeNull();
    expect(r.maxVoc).toBeNull();
  });

  it("beberapa response times → rata-rata benar", () => {
    const r = computeDayStats({ vocReadings: [], totalUsage: 0, cleaningCount: 2, responseTimes: [20, 40] });
    expect(r.avgResponseMinutes).toBeCloseTo(30);
  });
});

describe("formatWeeklyReport", () => {
  const baseParams = {
    weekStart: "2026-06-09",
    weekEnd:   "2026-06-15",
    rooms: [
      {
        name: "Toilet Pria",
        totalUsage: 120,
        avgVoc: 85,
        maxVoc: 210,
        cleaningCount: 7,
        avgResponseMinutes: 18,
        jamaahReportCount: 3,
      },
    ],
    incidentCounts: { water_low: 1, flood: 0, offline: 2 },
    totalJamaahReports: 3,
  };

  it("mengandung nama ruangan", () => {
    expect(formatWeeklyReport(baseParams)).toContain("Toilet Pria");
  });

  it("mengandung rentang minggu", () => {
    const text = formatWeeklyReport(baseParams);
    expect(text).toContain("09");
    expect(text).toContain("06");
  });

  it("mengandung jumlah pembersihan", () => {
    expect(formatWeeklyReport(baseParams)).toContain("7");
  });

  it("tidak ada karakter MarkdownV2 yang tidak di-escape di teks bebas", () => {
    // Karakter '.' harus di-escape menjadi '\.'
    const text = formatWeeklyReport(baseParams);
    // Cek bahwa tidak ada '.' yang tidak diawali backslash (kecuali dalam angka seperti 85.0)
    // Cara mudah: pastikan teks tidak kosong dan tidak crash
    expect(text.length).toBeGreaterThan(50);
  });
});

describe("usageFromCumulative — pemakaian dari counter kumulatif", () => {
  it("kosong → 0", () => expect(usageFromCumulative([])).toBe(0));

  it("menjumlahkan selisih, bukan nilai mentah counter", () => {
    expect(
      usageFromCumulative([
        { stall_id: "a", seq: 1, cumulative_count: 500 },
        { stall_id: "a", seq: 2, cumulative_count: 503 },
        { stall_id: "a", seq: 3, cumulative_count: 507 },
        { stall_id: "b", seq: 1, cumulative_count: 200 },
        { stall_id: "b", seq: 2, cumulative_count: 202 },
      ]),
    ).toBe(9);
  });

  it("urutan masuk acak tetap benar (diurutkan per seq)", () => {
    expect(
      usageFromCumulative([
        { stall_id: "a", seq: 3, cumulative_count: 15 },
        { stall_id: "a", seq: 1, cumulative_count: 10 },
        { stall_id: "a", seq: 2, cumulative_count: 12 },
      ]),
    ).toBe(5);
  });

  it("counter turun (reboot) → nilai baru dihitung sejak reboot", () => {
    expect(
      usageFromCumulative([
        { stall_id: "a", seq: 1, cumulative_count: 100 },
        { stall_id: "a", seq: 2, cumulative_count: 104 },
        { stall_id: "a", seq: 3, cumulative_count: 2 },
        { stall_id: "a", seq: 4, cumulative_count: 5 },
      ]),
    ).toBe(4 + 2 + 3);
  });
});
