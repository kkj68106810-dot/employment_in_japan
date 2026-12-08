import type { ScoutRules } from "@/config/scout";
import { scoutRules } from "@/config/scout";

export type ScoutTiming = {
  replied: boolean;
  receivedAt: Date;
};

export type ScoutStatusFilter = "all" | "unreplied" | "stale";

const DAY_MS = 24 * 60 * 60 * 1000;

/** True when a scout has gone unanswered for more than `staleAfterDays`. */
export function isScoutStale(
  scout: ScoutTiming,
  now: Date,
  rules: ScoutRules = scoutRules,
): boolean {
  if (scout.replied) return false;
  const elapsed = now.getTime() - scout.receivedAt.getTime();
  return elapsed > rules.staleAfterDays * DAY_MS;
}

export function parseScoutStatus(value: string | undefined): ScoutStatusFilter {
  if (value === "unreplied" || value === "stale") return value;
  return "all";
}

export function matchesScoutStatus(
  scout: ScoutTiming,
  status: ScoutStatusFilter,
  now: Date,
  rules: ScoutRules = scoutRules,
): boolean {
  if (status === "all") return true;
  if (status === "unreplied") return !scout.replied;
  return isScoutStale(scout, now, rules);
}
