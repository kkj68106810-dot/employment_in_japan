import type { SourceId } from "@/lib/constants";

const HOSTS: { suffix: string; source: SourceId }[] = [
  { suffix: "findy-code.io", source: "FINDY" },
  { suffix: "findy.co.jp", source: "FINDY" },
  { suffix: "green-japan.com", source: "GREEN" },
  { suffix: "bizreach.jp", source: "BIZREACH" },
  { suffix: "bizreach.co.jp", source: "BIZREACH" },
  { suffix: "lapras.com", source: "LAPRAS" },
  { suffix: "doda.jp", source: "DODA" },
  { suffix: "mynavi.jp", source: "MYNAVI" },
  { suffix: "forkwell.com", source: "FORKWELL" },
  { suffix: "wantedly.com", source: "WANTEDLY" },
  { suffix: "japan-dev.com", source: "JAPANDEV" },
  { suffix: "linkedin.com", source: "LINKEDIN" },
];

export function hostnameOf(raw: string): string {
  try {
    return new URL(raw).hostname.replace(/^\[|\]$/g, "").toLowerCase();
  } catch {
    return "";
  }
}

export function sourceFromHost(hostname: string): SourceId {
  const host = hostname.toLowerCase();
  const found = HOSTS.find((item) => host === item.suffix || host.endsWith(`.${item.suffix}`));
  return found?.source ?? "OTHER";
}

export function sourceFromUrl(raw: string): SourceId {
  return sourceFromHost(hostnameOf(raw));
}

export function normalizePostingUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    url.hash = "";
    url.hostname = url.hostname.toLowerCase();
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "gclid", "fbclid"]) {
      url.searchParams.delete(key);
    }
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
    return url.toString();
  } catch {
    return "";
  }
}
