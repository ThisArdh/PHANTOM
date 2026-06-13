export interface DayStats {
  avgVoc: number | null;
  maxVoc: number | null;
  totalUsage: number;
  cleaningCount: number;
  avgResponseMinutes: number | null;
}

export function computeDayStats(params: {
  vocReadings: (number | null)[];
  totalUsage: number;
  cleaningCount: number;
  responseTimes: number[]; // minutes
}): DayStats {
  const { vocReadings, totalUsage, cleaningCount, responseTimes } = params;
  const valid = vocReadings.filter((v): v is number => v !== null);

  const avgVoc = valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  const maxVoc = valid.length > 0 ? Math.max(...valid) : null;
  const avgResponseMinutes =
    responseTimes.length > 0
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      : null;

  return { avgVoc, maxVoc, totalUsage, cleaningCount, avgResponseMinutes };
}

function esc(text: string): string {
  return String(text).replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, "\\$&");
}

function fmtNum(n: number | null, decimals = 0): string {
  if (n === null) return "\\-";
  return esc(n.toFixed(decimals));
}

export interface WeeklyReportParams {
  weekStart: string; // "YYYY-MM-DD"
  weekEnd: string;
  rooms: {
    name: string;
    totalUsage: number;
    avgVoc: number | null;
    maxVoc: number | null;
    cleaningCount: number;
    avgResponseMinutes: number | null;
    jamaahReportCount: number;
  }[];
  incidentCounts: { water_low: number; flood: number; offline: number };
  totalJamaahReports: number;
}

export function formatWeeklyReport(params: WeeklyReportParams): string {
  const { weekStart, weekEnd, rooms, incidentCounts, totalJamaahReports } = params;

  const [ys, ms, ds] = weekStart.split("-");
  const [ye, me, de] = weekEnd.split("-");
  const header = `📊 *Laporan Mingguan*\n${esc(`${ds}/${ms}/${ys}`)} — ${esc(`${de}/${me}/${ye}`)}`;

  const roomLines = rooms.map(r => {
    return [
      `\n🚽 *${esc(r.name)}*`,
      `  Pemakaian: ${fmtNum(r.totalUsage)} kali`,
      `  VOC rata\\-rata/maks: ${fmtNum(r.avgVoc, 0)} / ${fmtNum(r.maxVoc, 0)}`,
      `  Pembersihan: ${fmtNum(r.cleaningCount)} kali`,
      `  Respons rata\\-rata: ${r.avgResponseMinutes !== null ? fmtNum(r.avgResponseMinutes, 0) + " mnt" : "\\-"}`,
      `  Laporan jamaah: ${fmtNum(r.jamaahReportCount)}`,
    ].join("\n");
  }).join("\n");

  const incLines = [
    `\n⚠️ *Insiden Minggu Ini*`,
    `  Air habis: ${esc(String(incidentCounts.water_low))}x`,
    `  Banjir: ${esc(String(incidentCounts.flood))}x`,
    `  Node offline: ${esc(String(incidentCounts.offline))}x`,
    `  Laporan jamaah: ${esc(String(totalJamaahReports))}x`,
  ].join("\n");

  return [header, roomLines, incLines].join("\n");
}
