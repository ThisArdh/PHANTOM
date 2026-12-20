import { describe, expect, it } from "vitest";
import { needsReminder, needsVerification, parseCallback, shouldSendHeld } from "./cleaningLogic";

const T = (isoOffset: string) =>
  new Date(`2026-06-13T10:00:00Z`).getTime() +
  (isoOffset.startsWith("-") ? -1 : 1) *
    parseInt(isoOffset.replace(/[+-]/, "")) *
    60_000;

describe("parseCallback", () => {
  it("parse tombol konfirmasi bersih", () => {
    const r = parseCallback("clean:abc-123");
    expect(r).toEqual({ type: "clean", cleaningId: "abc-123" });
  });

  it("parse pilihan checklist", () => {
    const r = parseCallback("checklist:abc-123:sabun");
    expect(r).toEqual({ type: "checklist", cleaningId: "abc-123", item: "sabun" });
  });

  it("data tidak dikenal → unknown", () => {
    expect(parseCallback("unknown")).toEqual({ type: "unknown" });
    expect(parseCallback("")).toEqual({ type: "unknown" });
    expect(parseCallback("checklist:hanya-dua-bagian")).toEqual({ type: "unknown" });
  });
});

describe("needsReminder", () => {
  const NOW = new Date("2026-06-13T10:00:00Z").getTime();

  it("belum diingatkan + sudah lewat batas → perlu pengingat", () => {
    expect(
      needsReminder(new Date(NOW - 31 * 60_000).toISOString(), null, NOW, 30),
    ).toBe(true);
  });

  it("belum lewat batas → belum perlu", () => {
    expect(
      needsReminder(new Date(NOW - 29 * 60_000).toISOString(), null, NOW, 30),
    ).toBe(false);
  });

  it("sudah pernah diingatkan → tidak kirim ulang", () => {
    expect(
      needsReminder(
        new Date(NOW - 60 * 60_000).toISOString(),
        new Date(NOW - 5 * 60_000).toISOString(),
        NOW,
        30,
      ),
    ).toBe(false);
  });

  it("notifiedAt null → tidak perlu", () => {
    expect(needsReminder(null, null, NOW, 30)).toBe(false);
  });
});

describe("shouldSendHeld — gerbang okupansi", () => {
  const NOW = new Date("2026-06-13T10:00:00Z").getTime();
  const HELD_30 = new Date(NOW - 30 * 60_000).toISOString();
  const HELD_61 = new Date(NOW - 61 * 60_000).toISOString();

  it("pir_count = 0 → kirim (ruangan kosong)", () => {
    const r = shouldSendHeld({ heldSince: HELD_30, pirCount: 0, nowMs: NOW, maxHoldMinutes: 60 });
    expect(r).toEqual({ send: true, reason: "empty" });
  });

  it("pir_count null → dianggap kosong → kirim", () => {
    const r = shouldSendHeld({ heldSince: HELD_30, pirCount: null, nowMs: NOW, maxHoldMinutes: 60 });
    expect(r).toEqual({ send: true, reason: "empty" });
  });

  it("masih ramai + belum timeout → tahan", () => {
    const r = shouldSendHeld({ heldSince: HELD_30, pirCount: 3, nowMs: NOW, maxHoldMinutes: 60 });
    expect(r).toEqual({ send: false, reason: "still_busy" });
  });

  it("masih ramai tapi sudah timeout → paksa kirim", () => {
    const r = shouldSendHeld({ heldSince: HELD_61, pirCount: 3, nowMs: NOW, maxHoldMinutes: 60 });
    expect(r).toEqual({ send: true, reason: "timeout" });
  });
});

describe("needsVerification", () => {
  const NOW = new Date("2026-06-13T10:00:00Z").getTime();
  const PAST = new Date(NOW - 60_000).toISOString();
  const FUTURE = new Date(NOW + 60_000).toISOString();

  it("verify_due_at sudah lewat, belum ada hasil → perlu verifikasi", () => {
    expect(needsVerification(PAST, null, NOW)).toBe(true);
  });

  it("verify_due_at di masa depan → belum waktunya", () => {
    expect(needsVerification(FUTURE, null, NOW)).toBe(false);
  });

  it("sudah ada verify_result → tidak diproses lagi", () => {
    expect(needsVerification(PAST, "ok", NOW)).toBe(false);
    expect(needsVerification(PAST, "fail", NOW)).toBe(false);
  });

  it("verify_due_at null → tidak perlu", () => {
    expect(needsVerification(null, null, NOW)).toBe(false);
  });
});

describe("shouldSendHeld — ambang PIR dari settings", () => {
  const NOW = new Date("2026-06-13T10:00:00Z").getTime();
  const HELD_10 = new Date(NOW - 10 * 60_000).toISOString();
  it("pir 2 dengan ambang 3 → dianggap sepi, kirim", () => {
    expect(
      shouldSendHeld({ heldSince: HELD_10, pirCount: 2, nowMs: NOW, maxHoldMinutes: 60, pirBusyThreshold: 3 }),
    ).toEqual({ send: true, reason: "empty" });
  });
  it("pir 4 dengan ambang 3 → masih ramai", () => {
    expect(
      shouldSendHeld({ heldSince: HELD_10, pirCount: 4, nowMs: NOW, maxHoldMinutes: 60, pirBusyThreshold: 3 }),
    ).toEqual({ send: false, reason: "still_busy" });
  });
});
