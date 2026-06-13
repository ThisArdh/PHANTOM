import { createHash } from "node:crypto";

export function isRoomCoolingDown(
  lastReportAt: string | null,
  nowMs: number,
  cooldownMinutes: number,
): boolean {
  if (!lastReportAt) return false;
  const elapsedMs = nowMs - Date.parse(lastReportAt);
  return elapsedMs < cooldownMinutes * 60_000;
}

export function isVisitorCoolingDown(
  lastVisitAt: string | null,
  nowMs: number,
  cooldownMinutes: number,
): boolean {
  if (!lastVisitAt) return false;
  const elapsedMs = nowMs - Date.parse(lastVisitAt);
  return elapsedMs < cooldownMinutes * 60_000;
}

export function hashVisitor(ip: string, userAgent: string): string {
  return createHash("sha256")
    .update(`${ip}|${userAgent}`)
    .digest("hex")
    .slice(0, 16);
}
