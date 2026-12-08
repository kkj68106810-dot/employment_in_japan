import { describe, expect, it } from "vitest";
import { isScoutStale, matchesScoutStatus } from "@/lib/scout-rules";

const now = new Date("2026-06-10T00:00:00.000Z");
const day = 24 * 60 * 60 * 1000;

describe("unreplied scouts", () => {
  it("does not flag a scout that was answered", () => {
    expect(
      isScoutStale({ replied: true, receivedAt: new Date(now.getTime() - 10 * day) }, now),
    ).toBe(false);
  });

  it("does not flag an unreplied scout at exactly 3 days", () => {
    expect(
      isScoutStale({ replied: false, receivedAt: new Date(now.getTime() - 3 * day) }, now),
    ).toBe(false);
  });

  it("flags an unreplied scout after more than 3 days", () => {
    expect(
      isScoutStale({ replied: false, receivedAt: new Date(now.getTime() - 3 * day - 1) }, now),
    ).toBe(true);
  });

  it("reads the threshold from the rules argument", () => {
    const recent = { replied: false, receivedAt: new Date(now.getTime() - 2 * day) };
    expect(isScoutStale(recent, now, { staleAfterDays: 1 })).toBe(true);
    expect(matchesScoutStatus(recent, "stale", now, { staleAfterDays: 5 })).toBe(false);
    expect(matchesScoutStatus(recent, "unreplied", now)).toBe(true);
  });
});
