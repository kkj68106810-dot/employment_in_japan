/** 회신 없이 이 시간보다 오래되면 목록에서 강조합니다. */
export const SCOUT_REPLY_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

export function isUnrepliedTooLong(
  scout: { replied: boolean; receivedAt: Date },
  now: Date,
): boolean {
  if (scout.replied) return false;
  return now.getTime() - scout.receivedAt.getTime() > SCOUT_REPLY_WINDOW_MS;
}
