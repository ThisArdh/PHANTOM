// Logika murni deteksi insiden perangkat — tanpa efek samping, dapat diuji di Node/Deno.

export type IncidentType = "water_low" | "flood" | "battery_low" | "offline";
export type IncidentAction = "open" | "close" | "noop";

export function isWaterLow(tankLevelPct: number | null, thresholdPct: number): boolean {
  return tankLevelPct !== null && tankLevelPct < thresholdPct;
}

export function isBatteryLow(batteryPct: number | null, thresholdPct: number): boolean {
  return batteryPct !== null && batteryPct < thresholdPct;
}

export function isFlood(flood: boolean | null | undefined): boolean {
  return flood === true;
}

export function isDeviceOffline(
  lastSeenAt: string | null,
  nowMs: number,
  offlineMinutes: number,
): boolean {
  if (!lastSeenAt) return false;
  return (nowMs - new Date(lastSeenAt).getTime()) / 60_000 > offlineMinutes;
}

/**
 * Menentukan apakah insiden perlu dibuka, ditutup, atau diabaikan:
 *   terpenuhi && belum terbuka  → "open"
 *   tidak terpenuhi && terbuka  → "close"
 *   lainnya                     → "noop"
 */
export function evaluateIncident(conditionMet: boolean, hasOpenIncident: boolean): IncidentAction {
  if (conditionMet && !hasOpenIncident) return "open";
  if (!conditionMet && hasOpenIncident) return "close";
  return "noop";
}
