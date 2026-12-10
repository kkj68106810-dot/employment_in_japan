import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { gmailAuthUrl, readGmailConfig } from "@/lib/ingest/gmail";

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const config = readGmailConfig();
  if (!config) return NextResponse.redirect(new URL("/import?error=config", origin));

  const state = randomBytes(24).toString("hex");
  const response = NextResponse.redirect(gmailAuthUrl(state, config));
  response.cookies.set("gmail_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return response;
}
