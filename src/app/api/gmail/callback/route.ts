import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { exchangeAuthCode } from "@/lib/ingest/gmail";

function same(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

function fail(request: NextRequest, code: string) {
  const response = NextResponse.redirect(new URL(`/import?error=${code}`, request.nextUrl.origin));
  response.cookies.delete("gmail_oauth_state");
  return response;
}

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get("state") ?? "";
  const saved = request.cookies.get("gmail_oauth_state")?.value ?? "";
  if (!same(state, saved)) return fail(request, "state");
  if (request.nextUrl.searchParams.get("error")) return fail(request, "denied");
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return fail(request, "code");
  try {
    await exchangeAuthCode(code);
  } catch {
    return fail(request, "token");
  }
  const response = NextResponse.redirect(new URL("/import?connected=1", request.nextUrl.origin));
  response.cookies.delete("gmail_oauth_state");
  return response;
}
