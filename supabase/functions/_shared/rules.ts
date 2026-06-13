// Logika evaluasi aturan kotor — murni tanpa efek samping, dapat diuji di Node/Deno.
// Dipanggil dari ingest setelah menyimpan reading; threshold dibaca dari tabel settings.

export interface DirtyRules {
  vocThreshold: number;
  usageThreshold: number;
  timeHours: number;
}

export function evaluateDirty(params: {
  vocIndex: number | null;
  usageSinceClean: number;
  hoursSinceClean: number;
  rules: DirtyRules;
}): { dirty: boolean; reason: string | null } {
  const { vocIndex, usageSinceClean, hoursSinceClean, rules } = params;

  if (vocIndex !== null && vocIndex > rules.vocThreshold) {
    return { dirty: true, reason: `Indeks bau tinggi (VOC: ${vocIndex})` };
  }
  if (usageSinceClean >= rules.usageThreshold) {
    return {
      dirty: true,
      reason: `Jumlah pemakaian tinggi (${usageSinceClean} kali sejak bersih terakhir)`,
    };
  }
  if (hoursSinceClean >= rules.timeHours) {
    return {
      dirty: true,
      reason: `Waktu terlalu lama sejak bersih terakhir (${Math.round(hoursSinceClean)} jam)`,
    };
  }

  return { dirty: false, reason: null };
}
