/**
 * Phase 1 is a single-user app with no login.
 *
 * When a password is added, enforce it here and reject the action before any
 * write. Pair it with src/proxy.ts, which can redirect anonymous page loads
 * to /login. Every loader and server action already calls requireUser(), so
 * the check has one home.
 */
export async function requireUser(): Promise<{ id: "local" }> {
  return { id: "local" };
}
