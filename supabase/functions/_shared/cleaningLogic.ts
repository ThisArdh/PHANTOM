// Logika murni siklus pembersihan — tanpa efek samping, dapat diuji di Node/Deno.

export type ParsedCallback =
  | { type: "clean"; cleaningId: string }
  | { type: "checklist"; cleaningId: string; item: string }
  | { type: "unknown" };

export function parseCallback(data: string): ParsedCallback {
  if (data.startsWith("clean:")) {
    const cleaningId = data.slice(6);
    if (cleaningId) return { type: "clean", cleaningId };
  }
  if (data.startsWith("checklist:")) {
    const parts = data.split(":");
    if (parts.length === 3 && parts[1] && parts[2]) {
      return { type: "checklist", cleaningId: parts[1], item: parts[2] };
    }
  }
  return { type: "unknown" };
}

export function shouldSendHeld(params: {
  heldSince: string;
  pirCount: number | null;
  nowMs: number;
  maxHoldMinutes: number;
  /** pir_count > nilai ini → ramai (setting pir_busy_threshold, default 0). */
  pirBusyThreshold?: number;
}): { send: boolean; reason: "empty" | "timeout" | "still_busy" } {
  const { heldSince, pirCount, nowMs, maxHoldMinutes, pirBusyThreshold = 0 } = params;
  const isBusy = pirCount !== null && pirCount > pirBusyThreshold;
  if (!isBusy) return { send: true, reason: "empty" };
  const heldMinutes = (nowMs - new Date(heldSince).getTime()) / 60_000;
  if (heldMinutes >= maxHoldMinutes) return { send: true, reason: "timeout" };
  return { send: false, reason: "still_busy" };
}

export function needsReminder(
  notifiedAt: string | null,
  remindedAt: string | null,
  nowMs: number,
  reminderMinutes: number,
): boolean {
  if (!notifiedAt || remindedAt !== null) return false;
  const elapsedMinutes = (nowMs - new Date(notifiedAt).getTime()) / 60_000;
  return elapsedMinutes >= reminderMinutes;
}

export function needsVerification(
  verifyDueAt: string | null,
  verifyResult: string | null,
  nowMs: number,
): boolean {
  if (!verifyDueAt || verifyResult !== null) return false;
  return nowMs >= new Date(verifyDueAt).getTime();
}
