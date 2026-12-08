import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Phase 1 lets every request through.
 * A later single-user password can redirect HTML navigations without a
 * session cookie to /login from here, and enforce the same secret in
 * src/lib/auth.ts before any read or write.
 */
export function proxy(request: NextRequest) {
  void request;
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
