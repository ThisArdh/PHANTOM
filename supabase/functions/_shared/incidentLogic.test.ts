import { describe, expect, it } from "vitest";
import {
  evaluateIncident,
  isBatteryLow,
  isDeviceOffline,
  isFlood,
  isWaterLow,
} from "./incidentLogic";

describe("isWaterLow", () => {
  it("null → false", () => expect(isWaterLow(null, 20)).toBe(false));
  it("50% dengan ambang 20% → false", () => expect(isWaterLow(50, 20)).toBe(false));
  it("tepat di ambang (20%) → false (harus strictly below)", () =>
    expect(isWaterLow(20, 20)).toBe(false));
  it("15% dengan ambang 20% → true", () => expect(isWaterLow(15, 20)).toBe(true));
});

describe("isBatteryLow", () => {
  it("null → false", () => expect(isBatteryLow(null, 20)).toBe(false));
  it("50% dengan ambang 20% → false", () => expect(isBatteryLow(50, 20)).toBe(false));
  it("10% dengan ambang 20% → true", () => expect(isBatteryLow(10, 20)).toBe(true));
});

describe("isFlood", () => {
  it("null → false", () => expect(isFlood(null)).toBe(false));
  it("false → false", () => expect(isFlood(false)).toBe(false));
  it("true → true", () => expect(isFlood(true)).toBe(true));
});

describe("isDeviceOffline", () => {
  const nowMs = new Date("2026-06-13T10:00:00Z").getTime();
  it("null last_seen_at → false", () =>
    expect(isDeviceOffline(null, nowMs, 15)).toBe(false));
  it("5 menit lalu → false", () =>
    expect(isDeviceOffline(new Date(nowMs - 5 * 60_000).toISOString(), nowMs, 15)).toBe(false));
  it("tepat 15 menit lalu → false (harus strictly > 15)", () =>
    expect(isDeviceOffline(new Date(nowMs - 15 * 60_000).toISOString(), nowMs, 15)).toBe(false));
  it("20 menit lalu → true", () =>
    expect(isDeviceOffline(new Date(nowMs - 20 * 60_000).toISOString(), nowMs, 15)).toBe(true));
});

describe("evaluateIncident", () => {
  it("kondisi terpenuhi, belum ada insiden → open", () =>
    expect(evaluateIncident(true, false)).toBe("open"));
  it("kondisi terpenuhi, sudah ada insiden → noop", () =>
    expect(evaluateIncident(true, true)).toBe("noop"));
  it("kondisi tidak terpenuhi, ada insiden → close", () =>
    expect(evaluateIncident(false, true)).toBe("close"));
  it("kondisi tidak terpenuhi, tidak ada insiden → noop", () =>
    expect(evaluateIncident(false, false)).toBe("noop"));
});
