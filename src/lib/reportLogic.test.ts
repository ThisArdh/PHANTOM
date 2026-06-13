import { describe, expect, it } from "vitest";
import { isRoomCoolingDown, isVisitorCoolingDown, hashVisitor } from "./reportLogic";

const NOW = new Date("2026-06-13T10:00:00Z").getTime();

describe("isRoomCoolingDown", () => {
  it("null lastReportAt → false (room belum pernah dilaporkan)", () =>
    expect(isRoomCoolingDown(null, NOW, 30)).toBe(false));
  it("25 menit lalu dengan cooldown 30 menit → true", () =>
    expect(isRoomCoolingDown(new Date(NOW - 25 * 60_000).toISOString(), NOW, 30)).toBe(true));
  it("tepat 30 menit lalu → false (harus strictly < cooldown)", () =>
    expect(isRoomCoolingDown(new Date(NOW - 30 * 60_000).toISOString(), NOW, 30)).toBe(false));
  it("45 menit lalu → false (sudah melewati cooldown)", () =>
    expect(isRoomCoolingDown(new Date(NOW - 45 * 60_000).toISOString(), NOW, 30)).toBe(false));
});

describe("isVisitorCoolingDown", () => {
  it("null lastVisitAt → false (pengunjung belum pernah lapor)", () =>
    expect(isVisitorCoolingDown(null, NOW, 5)).toBe(false));
  it("3 menit lalu dengan cooldown 5 menit → true", () =>
    expect(isVisitorCoolingDown(new Date(NOW - 3 * 60_000).toISOString(), NOW, 5)).toBe(true));
  it("tepat 5 menit lalu → false", () =>
    expect(isVisitorCoolingDown(new Date(NOW - 5 * 60_000).toISOString(), NOW, 5)).toBe(false));
  it("10 menit lalu → false", () =>
    expect(isVisitorCoolingDown(new Date(NOW - 10 * 60_000).toISOString(), NOW, 5)).toBe(false));
});

describe("hashVisitor", () => {
  it("mengembalikan string non-kosong", () =>
    expect(hashVisitor("1.2.3.4", "Mozilla/5.0")).toBeTruthy());
  it("input sama → output sama", () =>
    expect(hashVisitor("1.2.3.4", "Mozilla/5.0")).toBe(hashVisitor("1.2.3.4", "Mozilla/5.0")));
  it("input berbeda → output berbeda", () =>
    expect(hashVisitor("1.2.3.4", "Mozilla/5.0")).not.toBe(hashVisitor("5.6.7.8", "Chrome/99")));
});
