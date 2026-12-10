import { lookup } from "node:dns/promises";
import { assertPublicHttpUrl, GuardError, isAuthUrl, isBlockedAddress, loginWallError } from "@/lib/extract/guard";

const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 8;

type LookupFn = typeof lookup;

export type FetchPageDeps = {
  fetchImpl?: typeof fetch;
  lookupImpl?: LookupFn;
};

async function assertResolved(hostname: string, lookupImpl: LookupFn): Promise<void> {
  const host = hostname.replace(/^\[|\]$/g, "");
  if (isBlockedAddress(host)) throw new GuardError("이 주소는 가져올 수 없습니다.");
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return;
  let records: { address: string }[];
  try {
    records = await lookupImpl(host, { all: true, verbatim: true });
  } catch {
    throw new GuardError("주소를 찾지 못했습니다.");
  }
  if (records.length === 0 || records.some((record) => isBlockedAddress(record.address))) {
    throw new GuardError("이 주소는 가져올 수 없습니다.");
  }
}

async function readLimited(response: Response): Promise<string> {
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_BYTES) {
    throw new GuardError("페이지가 너무 큽니다.");
  }
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new GuardError("페이지가 너무 큽니다.");
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

export async function fetchPublicHtml(rawUrl: string, deps: FetchPageDeps = {}): Promise<{ url: string; html: string }> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const lookupImpl = deps.lookupImpl ?? lookup;
  let current = assertPublicHttpUrl(rawUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    await assertResolved(current.hostname, lookupImpl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetchImpl(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          accept: "text/html,application/xhtml+xml;q=0.9,text/plain;q=0.5",
          "user-agent": "koho-job-tracker/0.1 (personal job hunt; local)",
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        await response.body?.cancel();
        if (!location) throw new GuardError("리다이렉트 주소가 없습니다.");
        current = assertPublicHttpUrl(new URL(location, current).toString());
        continue;
      }
      if (!response.ok) {
        if (isAuthUrl(current.toString()) || response.status === 401 || response.status === 403) throw loginWallError();
        throw new GuardError(`페이지를 열지 못했습니다 (${response.status}).`);
      }
      if (isAuthUrl(current.toString())) throw loginWallError();
      const type = response.headers.get("content-type") ?? "";
      if (type && !/text\/html|application\/xhtml\+xml|text\/plain/i.test(type)) {
        throw new GuardError("HTML 페이지가 아닙니다.");
      }
      const html = await readLimited(response);
      return { url: current.toString(), html };
    } catch (error) {
      if (error instanceof GuardError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new GuardError("응답 시간이 초과되었습니다.");
      }
      throw new GuardError("페이지를 가져오지 못했습니다.");
    } finally {
      clearTimeout(timer);
    }
  }

  if (isAuthUrl(current.toString())) throw loginWallError();
  throw new GuardError("리다이렉트가 너무 많습니다.");
}
