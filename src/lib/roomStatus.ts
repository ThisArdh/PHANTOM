// Agregasi murni untuk dashboard — bekerja di atas counter KUMULATIF dari perangkat
// (kontrak: supabase/functions/_shared/contract.ts). Tahan duplikat dan out-of-order
// karena selalu memilih nilai dengan seq tertinggi, bukan menjumlahkan kejadian.

export interface StallCountRow {
  stall_id: string;
  seq: number;
  cumulative_count: number;
}

/** Total pemakaian ruangan = jumlah nilai kumulatif terbaru (seq tertinggi) tiap bilik. */
export function usageTotalFromCumulative(rows: StallCountRow[]): number {
  const latestPerStall = new Map<string, StallCountRow>();
  for (const row of rows) {
    const current = latestPerStall.get(row.stall_id);
    if (!current || row.seq > current.seq) {
      latestPerStall.set(row.stall_id, row);
    }
  }
  let total = 0;
  for (const row of latestPerStall.values()) total += row.cumulative_count;
  return total;
}

/** Baris dengan seq tertinggi — pembacaan terbaru sebuah perangkat. */
export function latestBySeq<T extends { seq: number }>(
  rows: T[],
): T | undefined {
  let latest: T | undefined;
  for (const row of rows) {
    if (!latest || row.seq > latest.seq) latest = row;
  }
  return latest;
}
