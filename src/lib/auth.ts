import "server-only";

/**
 * Phase 1 is a single-user app and does not ask for a password.
 *
 * To add one later:
 * 1. Set APP_PASSWORD in the environment.
 * 2. Replace requireUser() so it checks a session cookie. A Next.js 16
 *    proxy file (src/proxy.ts) is the place for the optimistic redirect.
 * 3. Every server action already calls requireUser(), so the check lands
 *    on creates, edits, deletes, and stage moves together.
 *
 * Until that check exists, setting APP_PASSWORD fails closed. Actions throw
 * instead of serving an app that only looks protected.
 */
export function passwordGateEnabled(): boolean {
  return Boolean(process.env.APP_PASSWORD);
}

export async function requireUser(): Promise<void> {
  if (!passwordGateEnabled()) return;
  throw new Error(
    "APP_PASSWORD is set, but the single-user gate is not implemented yet. Unset APP_PASSWORD, or add the check in src/lib/auth.ts.",
  );
}
