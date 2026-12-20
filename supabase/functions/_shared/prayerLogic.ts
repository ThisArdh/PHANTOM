/**
 * isPrayerWindow — true jika nowMs jatuh dalam jendela [prayer - before, prayer + after)
 * untuk salah satu waktu sholat dalam array.
 */
export function isPrayerWindow(
  prayerTimesMs: number[],
  nowMs: number,
  beforeMs: number,
  afterMs: number,
): boolean {
  return prayerTimesMs.some(
    (p) => nowMs >= p - beforeMs && nowMs < p + afterMs,
  );
}

/**
 * isFridayReminderDue — true jika hari ini Jumat dan nowMs berada dalam window pengingat
 * [dhuhr - reminderMs, dhuhr - reminderMs + windowMs).
 */
export function isFridayReminderDue(
  dhuhrMs: number,
  nowMs: number,
  isFriday: boolean,
  reminderMs: number,
  windowMs: number,
): boolean {
  if (!isFriday) return false;
  const windowStart = dhuhrMs - reminderMs;
  const windowEnd = windowStart + windowMs;
  return nowMs >= windowStart && nowMs < windowEnd;
}

/**
 * parseTimeToMs — konversi "HH:MM" (waktu lokal) + tanggal ISO + offset UTC ke epoch ms.
 */
export function parseTimeToMs(
  timeStr: string,
  dateStr: string,
  utcOffsetHours: number,
): number {
  const [h, m] = timeStr.split(":").map(Number);
  const midnightUTC = Date.parse(`${dateStr}T00:00:00Z`);
  return midnightUTC + (h * 3600 + m * 60 - utcOffsetHours * 3600) * 1000;
}

/**
 * localDateStr — tanggal "YYYY-MM-DD" menurut zona waktu lokal masjid (UTC+offset),
 * bukan tanggal UTC. Antara 00:00–07:00 WIB tanggal UTC masih "kemarin", sehingga
 * lookup prayer_times memakai tanggal UTC akan mengambil jadwal hari yang salah.
 */
export function localDateStr(nowMs: number, utcOffsetHours: number): string {
  return new Date(nowMs + utcOffsetHours * 3_600_000).toISOString().slice(0, 10);
}

/** formatLocalHHMM — epoch ms → "HH:MM" waktu lokal (UTC+offset). */
export function formatLocalHHMM(ms: number, utcOffsetHours: number): string {
  return new Date(ms + utcOffsetHours * 3_600_000).toISOString().slice(11, 16);
}
