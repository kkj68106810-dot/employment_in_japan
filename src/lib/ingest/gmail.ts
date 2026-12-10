import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { decodeGmailMessage, type GmailMessage } from "@/lib/ingest/gmail-decode";
import type { MailDocument } from "@/lib/ingest/mail";
import { gmailSearchDomains } from "@/lib/ingest/sites";

export class GmailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GmailError";
  }
}

export type GmailConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

const SCOPE = "https://www.googleapis.com/auth/gmail.readonly";

export function readGmailConfig(): GmailConfig | null {
  const clientId = process.env.GMAIL_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim() ?? "";
  if (!clientId || !clientSecret) return null;
  const redirectUri = process.env.GMAIL_REDIRECT_URI?.trim() || "http://localhost:3000/api/gmail/callback";
  return { clientId, clientSecret, redirectUri };
}

export function tokenPath(): string {
  return path.join(process.cwd(), "data", "gmail-token.json");
}

type StoredToken = { refresh_token?: string };

export function readRefreshToken(): string {
  const fromEnv = process.env.GMAIL_REFRESH_TOKEN?.trim() ?? "";
  if (existsSync(tokenPath())) {
    try {
      const parsed = JSON.parse(readFileSync(tokenPath(), "utf8")) as StoredToken;
      if (parsed.refresh_token?.trim()) return parsed.refresh_token.trim();
    } catch {
      // Fall through to the env token. A broken file should not hide a working env value.
    }
  }
  return fromEnv;
}

export function writeRefreshToken(refreshToken: string): void {
  const file = tokenPath();
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ refresh_token: refreshToken, obtained_at: new Date().toISOString() }, null, 2), {
    mode: 0o600,
  });
  accessCache = null;
}

export function gmailStatus(): { configured: boolean; connected: boolean; redirectUri: string } {
  const config = readGmailConfig();
  return {
    configured: Boolean(config),
    connected: Boolean(config && readRefreshToken()),
    redirectUri: config?.redirectUri ?? "http://localhost:3000/api/gmail/callback",
  };
}

export function defaultGmailQuery(): string {
  const from = gmailSearchDomains().map((domain) => `from:${domain}`).join(" OR ");
  return `newer_than:45d (${from})`;
}

export function importLimit(): number {
  const raw = Number(process.env.GMAIL_IMPORT_MAX ?? 30);
  if (!Number.isFinite(raw)) return 30;
  return Math.min(50, Math.max(1, Math.floor(raw)));
}

export function gmailAuthUrl(state: string, config: GmailConfig): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", SCOPE);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("state", state);
  return url.toString();
}

let accessCache: { token: string; expiresAt: number } | null = null;

async function postToken(body: URLSearchParams): Promise<{ access_token?: string; refresh_token?: string; expires_in?: number }> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) throw new GmailError("Gmail 토큰을 받지 못했습니다. 클라이언트 ID와 비밀을 확인해 주세요.");
  return (await response.json()) as { access_token?: string; refresh_token?: string; expires_in?: number };
}

export async function exchangeAuthCode(code: string): Promise<void> {
  const config = readGmailConfig();
  if (!config) throw new GmailError("Gmail 클라이언트가 설정되지 않았습니다.");
  const token = await postToken(
    new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: "authorization_code",
    }),
  );
  if (!token.refresh_token) {
    throw new GmailError("새로고침 토큰이 없습니다. Gmail 연결을 다시 시도해 주세요.");
  }
  writeRefreshToken(token.refresh_token);
}

async function getAccessToken(): Promise<string> {
  if (accessCache && accessCache.expiresAt > Date.now() + 30_000) return accessCache.token;
  const config = readGmailConfig();
  const refreshToken = readRefreshToken();
  if (!config || !refreshToken) throw new GmailError("Gmail이 연결되지 않았습니다. 화면에서 연결하거나 메일을 붙여 넣으세요.");
  const token = await postToken(
    new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  );
  if (!token.access_token) throw new GmailError("Gmail 접근 토큰이 비어 있습니다. 다시 연결해 주세요.");
  accessCache = { token: token.access_token, expiresAt: Date.now() + (token.expires_in ?? 3600) * 1000 };
  return token.access_token;
}

async function gmailGet(pathname: string, token: string): Promise<unknown> {
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1${pathname}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (response.status === 401 || response.status === 403) {
    accessCache = null;
    throw new GmailError("Gmail 읽기 권한이 없습니다. 연결을 다시 해 주세요.");
  }
  if (!response.ok) throw new GmailError(`Gmail 요청이 실패했습니다 (${response.status}).`);
  return response.json();
}

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      out[index] = await fn(items[index]);
    }
  }
  const workers = Math.min(limit, items.length);
  if (workers === 0) return [];
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return out;
}

export async function fetchJobMails(): Promise<MailDocument[]> {
  const token = await getAccessToken();
  const query = process.env.GMAIL_IMPORT_QUERY?.trim() || defaultGmailQuery();
  const listed = (await gmailGet(
    `/users/me/messages?q=${encodeURIComponent(query)}&maxResults=${importLimit()}`,
    token,
  )) as { messages?: { id?: string }[] };
  const ids = (listed.messages ?? []).map((message) => message.id).filter((id): id is string => Boolean(id));
  return mapPool(ids, 4, async (id) => {
    const full = (await gmailGet(`/users/me/messages/${id}?format=full`, token)) as GmailMessage;
    return decodeGmailMessage(full);
  });
}
