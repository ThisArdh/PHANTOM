import { describe, expect, it } from "vitest";
import { latestBySeq, usageTotalFromCumulative } from "./roomStatus";

describe("usageTotalFromCumulative", () => {
  it("menjumlahkan nilai kumulatif TERBARU per bilik, tahan duplikat & out-of-order", () => {
    const rows = [
      // Bilik A: seq 5 (count 10) datang, lalu duplikat seq 5, lalu seq 4 telat (count 8)
      { stall_id: "A", seq: 5, cumulative_count: 10 },
      { stall_id: "A", seq: 5, cumulative_count: 10 },
      { stall_id: "A", seq: 4, cumulative_count: 8 },
      // Bilik B: hanya seq 2 (count 3)
      { stall_id: "B", seq: 2, cumulative_count: 3 },
    ];

    // Terbaru per bilik: A=10 (seq 5), B=3 (seq 2) → total 13.
    // Duplikat tidak menggandakan; seq 4 yang telat tidak menurunkan nilai.
    expect(usageTotalFromCumulative(rows)).toBe(13);
  });

  it("mengembalikan 0 untuk array kosong", () => {
    expect(usageTotalFromCumulative([])).toBe(0);
  });
});

describe("latestBySeq", () => {
  it("memilih baris dengan seq tertinggi", () => {
    const rows = [
      { seq: 3, voc_index: 90 },
      { seq: 7, voc_index: 140 },
      { seq: 5, voc_index: 100 },
    ];
    expect(latestBySeq(rows)?.voc_index).toBe(140);
  });

  it("mengembalikan undefined untuk array kosong", () => {
    expect(latestBySeq([])).toBeUndefined();
  });
});
