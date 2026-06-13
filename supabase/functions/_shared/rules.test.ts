import { describe, expect, it } from "vitest";
import { evaluateDirty, type DirtyRules } from "./rules";

const base: DirtyRules = { vocThreshold: 150, usageThreshold: 15, timeHours: 5 };

describe("evaluateDirty — aturan VOC", () => {
  it("VOC melebihi ambang → kotor dengan alasan bau", () => {
    const r = evaluateDirty({ vocIndex: 155, usageSinceClean: 0, hoursSinceClean: 0, rules: base });
    expect(r.dirty).toBe(true);
    expect(r.reason).toMatch(/bau/i);
  });

  it("VOC tepat di ambang → tidak kotor", () => {
    const r = evaluateDirty({ vocIndex: 150, usageSinceClean: 0, hoursSinceClean: 0, rules: base });
    expect(r.dirty).toBe(false);
  });

  it("VOC null → tidak memicu aturan bau", () => {
    const r = evaluateDirty({ vocIndex: null, usageSinceClean: 0, hoursSinceClean: 0, rules: base });
    expect(r.dirty).toBe(false);
  });
});

describe("evaluateDirty — aturan pemakaian", () => {
  it("pemakaian >= ambang → kotor dengan alasan pemakaian", () => {
    const r = evaluateDirty({ vocIndex: 100, usageSinceClean: 15, hoursSinceClean: 0, rules: base });
    expect(r.dirty).toBe(true);
    expect(r.reason).toMatch(/pemakaian/i);
  });

  it("pemakaian di bawah ambang → tidak kotor", () => {
    const r = evaluateDirty({ vocIndex: 100, usageSinceClean: 14, hoursSinceClean: 0, rules: base });
    expect(r.dirty).toBe(false);
  });
});

describe("evaluateDirty — aturan waktu", () => {
  it("jam >= ambang → kotor dengan alasan waktu", () => {
    const r = evaluateDirty({ vocIndex: 100, usageSinceClean: 0, hoursSinceClean: 5, rules: base });
    expect(r.dirty).toBe(true);
    expect(r.reason).toMatch(/waktu/i);
  });

  it("jam di bawah ambang → tidak kotor", () => {
    const r = evaluateDirty({ vocIndex: 100, usageSinceClean: 0, hoursSinceClean: 4.9, rules: base });
    expect(r.dirty).toBe(false);
  });
});

describe("evaluateDirty — semua normal", () => {
  it("semua di bawah ambang → tidak kotor, reason null", () => {
    const r = evaluateDirty({ vocIndex: 100, usageSinceClean: 5, hoursSinceClean: 1, rules: base });
    expect(r.dirty).toBe(false);
    expect(r.reason).toBeNull();
  });
});
