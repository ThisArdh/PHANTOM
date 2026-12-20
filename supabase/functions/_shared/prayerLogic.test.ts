import { describe, expect, it } from "vitest";
import { formatLocalHHMM, isPrayerWindow, isFridayReminderDue, localDateStr, parseTimeToMs } from "./prayerLogic";

const MAGHRIB = new Date("2026-06-13T11:00:00Z").getTime();

describe("isPrayerWindow", () => {
  it("5 menit sebelum Maghrib, jendela 10 mnt sebelum → true", () =>
    expect(isPrayerWindow([MAGHRIB], MAGHRIB - 5 * 60_000, 10 * 60_000, 15 * 60_000)).toBe(true));
  it("tepat pada waktu Maghrib → true (masih dalam jendela sesudah)", () =>
    expect(isPrayerWindow([MAGHRIB], MAGHRIB, 10 * 60_000, 15 * 60_000)).toBe(true));
  it("10 mnt setelah Maghrib → true (jendela 15 mnt sesudah belum habis)", () =>
    expect(isPrayerWindow([MAGHRIB], MAGHRIB + 10 * 60_000, 10 * 60_000, 15 * 60_000)).toBe(true));
  it("tepat 15 mnt setelah Maghrib → false (batas akhir eksklusif)", () =>
    expect(isPrayerWindow([MAGHRIB], MAGHRIB + 15 * 60_000, 10 * 60_000, 15 * 60_000)).toBe(false));
  it("tepat 10 mnt sebelum Maghrib → true (batas awal inklusif)", () =>
    expect(isPrayerWindow([MAGHRIB], MAGHRIB - 10 * 60_000, 10 * 60_000, 15 * 60_000)).toBe(true));
  it("11 mnt sebelum Maghrib → false", () =>
    expect(isPrayerWindow([MAGHRIB], MAGHRIB - 11 * 60_000, 10 * 60_000, 15 * 60_000)).toBe(false));
  it("array kosong → false", () =>
    expect(isPrayerWindow([], MAGHRIB, 10 * 60_000, 15 * 60_000)).toBe(false));
  it("mencocokkan salah satu dari beberapa waktu sholat", () => {
    const ASAR = MAGHRIB - 3 * 3600_000;
    expect(isPrayerWindow([ASAR, MAGHRIB], ASAR + 5 * 60_000, 10 * 60_000, 15 * 60_000)).toBe(true);
  });
});

const DHUHR = new Date("2026-06-13T05:00:00Z").getTime();

describe("isFridayReminderDue", () => {
  it("bukan Jumat → false", () =>
    expect(isFridayReminderDue(DHUHR, DHUHR - 45 * 60_000, false, 45 * 60_000, 5 * 60_000)).toBe(false));
  it("Jumat, tepat 45 mnt sebelum Dzuhur → true", () =>
    expect(isFridayReminderDue(DHUHR, DHUHR - 45 * 60_000, true, 45 * 60_000, 5 * 60_000)).toBe(true));
  it("Jumat, 43 mnt sebelum Dzuhur → true (masih dalam window 5 mnt)", () =>
    expect(isFridayReminderDue(DHUHR, DHUHR - 43 * 60_000, true, 45 * 60_000, 5 * 60_000)).toBe(true));
  it("Jumat, tepat batas akhir window (40 mnt sebelum) → false", () =>
    expect(isFridayReminderDue(DHUHR, DHUHR - 40 * 60_000, true, 45 * 60_000, 5 * 60_000)).toBe(false));
  it("Jumat, 60 mnt sebelum Dzuhur → false (terlalu awal)", () =>
    expect(isFridayReminderDue(DHUHR, DHUHR - 60 * 60_000, true, 45 * 60_000, 5 * 60_000)).toBe(false));
  it("Jumat, saat Dzuhur (sudah lewat) → false", () =>
    expect(isFridayReminderDue(DHUHR, DHUHR, true, 45 * 60_000, 5 * 60_000)).toBe(false));
});

describe("parseTimeToMs", () => {
  it("'07:30' pada '2026-06-13' UTC+7 → 00:30 UTC", () => {
    expect(parseTimeToMs("07:30", "2026-06-13", 7)).toBe(
      Date.parse("2026-06-13T00:30:00Z"),
    );
  });
  it("'12:01' pada '2026-06-13' UTC+7 → 05:01 UTC", () => {
    expect(parseTimeToMs("12:01", "2026-06-13", 7)).toBe(
      Date.parse("2026-06-13T05:01:00Z"),
    );
  });
  it("UTC offset berbeda (UTC+0) tidak geser hari", () => {
    expect(parseTimeToMs("10:00", "2026-06-13", 0)).toBe(
      Date.parse("2026-06-13T10:00:00Z"),
    );
  });
});

describe("localDateStr — tanggal lokal masjid", () => {
  it("03:00 WIB (20:00 UTC kemarin) → tanggal lokal hari ini", () => {
    expect(localDateStr(Date.parse("2026-06-12T20:00:00Z"), 7)).toBe("2026-06-13");
  });
  it("siang WIB → sama dengan tanggal UTC", () => {
    expect(localDateStr(Date.parse("2026-06-13T05:00:00Z"), 7)).toBe("2026-06-13");
  });
});

describe("formatLocalHHMM", () => {
  it("05:01 UTC → '12:01' WIB", () => {
    expect(formatLocalHHMM(Date.parse("2026-06-13T05:01:00Z"), 7)).toBe("12:01");
  });
});
