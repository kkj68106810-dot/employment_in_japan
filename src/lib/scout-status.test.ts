import { describe, expect, it } from "vitest";
import { SCOUT_REPLY_WINDOW_MS, isUnrepliedTooLong } from "@/lib/scout-status";

const now = new Date("2026-12-08T12:00:00.000Z");

describe("scout reply window", () => {
  it("flags unreplied scouts only after more than three days", () => {
    expect(
      isUnrepliedTooLong({ replied: false, receivedAt: new Date(now.getTime() - SCOUT_REPLY_WINDOW_MS) }, now),
    ).toBe(false);
    expect(
      isUnrepliedTooLong(
        { replied: false, receivedAt: new Date(now.getTime() - SCOUT_REPLY_WINDOW_MS - 1) },
        now,
      ),
    ).toBe(true);
    expect(
      isUnrepliedTooLong({ replied: false, receivedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000) }, now),
    ).toBe(false);
  });

  it("does not flag replies or future messages", () => {
    expect(
      isUnrepliedTooLong({ replied: true, receivedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000) }, now),
    ).toBe(false);
    expect(
      isUnrepliedTooLong({ replied: false, receivedAt: new Date(now.getTime() + 60_000) }, now),
    ).toBe(false);
  });
});
