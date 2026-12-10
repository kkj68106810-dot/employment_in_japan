export class GuardError extends Error {
  readonly loginWall: boolean;

  constructor(message: string, loginWall = false) {
    super(message);
    this.name = "GuardError";
    this.loginWall = loginWall;
  }
}

const LOGIN_MESSAGE = "이 페이지는 로그인 뒤에 있습니다. 화면의 글을 붙여 넣으면 같은 방식으로 채웁니다.";

export function isAuthUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();
  if (/\/(login|sign_in|signin|sessions\/new|users\/sign_in)(\/|$)/.test(path)) return true;
  if (/\/auth(\/|$)/.test(path) || /\/u\/login(\/|$)/.test(path)) return true;
  if (host.startsWith("auth.")) return true;
  if (/\/error\/\d+/.test(path) && (host.startsWith("id.") || host.includes("auth"))) return true;
  return false;
}

export function loginWallError(): GuardError {
  return new GuardError(LOGIN_MESSAGE, true);
}

function stripBrackets(hostname: string): string {
  return hostname.replace(/^\[|\]$/g, "").toLowerCase();
}

function ipv4Parts(host: string): number[] | null {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!match) return null;
  const parts = match.slice(1).map((part) => Number(part));
  if (parts.some((part) => part > 255)) return null;
  return parts;
}

export function isBlockedAddress(address: string): boolean {
  const host = stripBrackets(address.trim());
  if (!host) return true;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (host === "0.0.0.0" || host === "::" || host === "::1" || host === "metadata.google.internal") return true;

  const v4 = ipv4Parts(host);
  if (v4) {
    const [a, b] = v4;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (host.includes(":")) {
    const head = host.split("::")[0] ?? "";
    if (host === "::1" || head.startsWith("fc") || head.startsWith("fd") || head.startsWith("fe80")) return true;
  }
  return false;
}

/** Accept only public http(s) URLs. DNS is checked separately before the request. */
export function assertPublicHttpUrl(raw: string): URL {
  const trimmed = raw.trim();
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new GuardError("주소를 확인해 주세요.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new GuardError("http 또는 https 주소만 가져올 수 있습니다.");
  }
  if (url.username || url.password) {
    throw new GuardError("이 주소는 가져올 수 없습니다.");
  }
  const host = stripBrackets(url.hostname);
  if (!host || isBlockedAddress(host)) {
    throw new GuardError("이 주소는 가져올 수 없습니다.");
  }
  return url;
}
