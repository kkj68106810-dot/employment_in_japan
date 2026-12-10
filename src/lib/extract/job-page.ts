import type { SourceId } from "@/lib/constants";
import { htmlToText } from "@/lib/extract/html-text";
import { extractSignals, type Signals } from "@/lib/extract/signals";
import { sourceFromUrl } from "@/lib/extract/source-from-url";
import { fieldAfter } from "@/lib/ingest/sites/helpers";

export type PostingPatch = {
  companyName?: string;
  position?: string;
  url?: string;
  source?: SourceId;
  salaryMin?: number | null;
  salaryMax?: number | null;
  remoteDays?: number | null;
  companyType?: string;
  housingAllowance?: string;
  location?: string;
  techStack?: string;
  notes?: string;
};

export type PageExtraction = {
  loginWall: boolean;
  via: string;
  warnings: string[];
  patch: PostingPatch;
  salaryKnown: boolean;
  remoteKnown: boolean;
};

const BOARD_NAMES = new Set([
  "findy",
  "green",
  "bizreach",
  "ビズリーチ",
  "lapras",
  "doda",
  "マイナビ転職",
  "マイナビ",
  "forkwell",
  "wantedly",
  "japan dev",
  "linkedin",
]);

function metaContent(html: string, key: string): string {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']*)["'][^>]*>`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${key}["'][^>]*>`, "i"),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decode(match[1]).trim();
  }
  return "";
}

function decode(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num: string) => String.fromCodePoint(Number.parseInt(num, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function pageTitle(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decode(match[1]).replace(/\s+/g, " ").trim() : "";
}

function looksLikeLoginWall(html: string, pageUrl: string): boolean {
  const url = pageUrl.toLowerCase();
  if (/\/(login|sign_in|signin|sessions\/new|users\/sign_in)(\/|$|\?)/.test(url)) return true;
  const text = htmlToText(html).slice(0, 5000);
  const summary = `${metaContent(html, "og:title")}\n${metaContent(html, "og:description")}\n${metaContent(html, "description")}\n${text}`;
  const lower = summary.toLowerCase();
  const loginHits = ["ログイン", "ログインしてください", "会員登録", "サインイン", "sign in", "log in"].filter((hint) =>
    lower.includes(hint.toLowerCase()),
  ).length;
  const hasJob = /年収|職務|応募|給与|万円|jobposting|エンジニア/i.test(summary);
  if (loginHits >= 1 && !hasJob && text.length < 2800) return true;
  if (loginHits >= 2 && !hasJob) return true;
  return false;
}

type Json = Record<string, unknown>;

function asObject(value: unknown): Json | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Json;
}

function flattenLd(node: unknown, out: Json[]): void {
  if (Array.isArray(node)) {
    for (const item of node) flattenLd(item, out);
    return;
  }
  const obj = asObject(node);
  if (!obj) return;
  if (obj["@graph"]) flattenLd(obj["@graph"], out);
  out.push(obj);
}

function isJobPosting(node: Json): boolean {
  const raw = node["@type"];
  const types = Array.isArray(raw) ? raw : [raw];
  return types.some((type) => String(type).toLowerCase().endsWith("jobposting"));
}

function textValue(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  const obj = asObject(value);
  if (!obj) return "";
  if (typeof obj.name === "string") return obj.name.trim();
  return "";
}

function numberValue(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function yenToMan(amount: number | null, unitText: string): number | null {
  if (amount == null || amount <= 0) return null;
  const yearly = /month/i.test(unitText) ? amount * 12 : amount;
  const man = yearly >= 100000 ? Math.round(yearly / 10000) : Math.round(yearly);
  if (man < 150 || man > 9999) return null;
  return man;
}

function salaryFromLd(node: Json): { min: number | null; max: number | null; known: boolean } {
  const base = asObject(node.baseSalary);
  if (!base) return { min: null, max: null, known: false };
  const value = asObject(base.value) ?? base;
  const unit = typeof value.unitText === "string" ? value.unitText : "";
  const min = yenToMan(numberValue(value.minValue) ?? numberValue(value.value), unit);
  const max = yenToMan(numberValue(value.maxValue), unit);
  if (min == null && max == null) return { min: null, max: null, known: false };
  return { min, max, known: true };
}

function tidyLocation(value: string): string {
  const parts = value.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (const part of parts) {
    if (out.at(-1)?.toLowerCase() === part.toLowerCase()) continue;
    out.push(part);
  }
  return out.join(" ").slice(0, 120);
}

function locationFromLd(node: Json): string {
  const raw = node.jobLocation;
  const places = Array.isArray(raw) ? raw : [raw];
  for (const place of places) {
    const obj = asObject(place);
    const address = asObject(obj?.address) ?? obj;
    if (!address) continue;
    const parts = [address.addressRegion, address.addressLocality, address.streetAddress]
      .map((part) => (typeof part === "string" ? part.trim() : ""))
      .filter(Boolean);
    if (parts.length > 0) return tidyLocation(parts.join(" "));
  }
  return "";
}

function employmentNote(node: Json): string {
  const raw = node.employmentType;
  const types = (Array.isArray(raw) ? raw : [raw]).map((item) => String(item).toUpperCase());
  const labels: string[] = [];
  if (types.some((type) => type.includes("FULL_TIME") || type.includes("FULLTIME"))) labels.push("正社員");
  if (types.some((type) => type.includes("CONTRACTOR") || type.includes("CONTRACT"))) labels.push("契約");
  if (types.some((type) => type.includes("TEMPORARY"))) labels.push("派遣");
  if (types.some((type) => type.includes("PART_TIME"))) labels.push("アルバイト");
  return labels.length > 0 ? `고용 형태: ${labels.join(", ")}` : "";
}

function readJsonLdJobs(html: string): Json[] {
  const jobs: Json[] = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(re)) {
    try {
      const parsed = JSON.parse(decode(match[1])) as unknown;
      const nodes: Json[] = [];
      flattenLd(parsed, nodes);
      jobs.push(...nodes.filter(isJobPosting));
    } catch {
      // Ignore broken blocks. The page can still be read as text.
    }
  }
  return jobs;
}

function fromJsonLd(node: Json, pageUrl: string): PageExtraction {
  const description = htmlToText(textValue(node.description));
  const signals = extractSignals(`${textValue(node.title)}\n${description}\n${textValue(node.jobLocationType)}`);
  const salary = salaryFromLd(node);
  const location = locationFromLd(node) || signals.location;
  const warnings: string[] = [];
  const remoteKnown = signals.remoteKnown;
  const remoteDays = signals.remoteDays;
  const telecommute = String(node.jobLocationType ?? "").toUpperCase().includes("TELECOMMUTE");
  if (telecommute && !remoteKnown) {
    warnings.push("원격(TELECOMMUTE)이라고만 되어 있습니다. 주간 일수를 확인해 주세요.");
  }
  const notes = [employmentNote(node), signals.notes].filter(Boolean).join("\n");
  const org = textValue(node.hiringOrganization);
  const title = textValue(node.title);
  const patch: PostingPatch = {
    url: pageUrl,
    source: sourceFromUrl(textValue(node.url) || pageUrl),
  };
  if (org) patch.companyName = org.slice(0, 80);
  if (title) patch.position = title.slice(0, 120);
  if (salary.known || signals.salaryKnown) {
    patch.salaryMin = salary.known ? salary.min : signals.salaryMin;
    patch.salaryMax = salary.known ? salary.max : signals.salaryMax;
  }
  if (remoteKnown) patch.remoteDays = remoteDays;
  if (location) patch.location = location;
  if (signals.companyType) patch.companyType = signals.companyType;
  if (signals.housingAllowance !== "UNKNOWN") patch.housingAllowance = signals.housingAllowance;
  if (signals.techStack) patch.techStack = signals.techStack;
  if (notes) patch.notes = notes;
  if (!location && telecommute) patch.location = "フルリモート";
  return {
    loginWall: false,
    via: "JSON-LD",
    warnings,
    patch,
    salaryKnown: salary.known || signals.salaryKnown,
    remoteKnown,
  };
}

function splitTitle(title: string): { company: string; position: string } {
  const cleaned = title.replace(/\s+/g, " ").trim();
  const bracket = cleaned.match(/^【([^】]{2,40})】\s*(.{2,80})$/);
  if (bracket) return { company: bracket[1].trim(), position: bracket[2].trim() };
  const parts = cleaned.split(/\s*[/／|｜]\s*|\s+[-–—]\s+/).map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const [left, right] = parts;
    const leftJob = /エンジニア|デザイナー|マネージャ|マネージャー|職|Engineer|Designer|Manager/i.test(left);
    if (leftJob) return { position: left.slice(0, 120), company: right.slice(0, 80) };
    return { company: left.slice(0, 80), position: right.slice(0, 120) };
  }
  return { company: "", position: cleaned.slice(0, 120) };
}

function usableBoardName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || BOARD_NAMES.has(trimmed.toLowerCase())) return "";
  return trimmed.slice(0, 80);
}

function signalsPatch(signals: Signals): PostingPatch {
  const patch: PostingPatch = {};
  if (signals.salaryKnown) {
    patch.salaryMin = signals.salaryMin;
    patch.salaryMax = signals.salaryMax;
  }
  if (signals.remoteKnown) patch.remoteDays = signals.remoteDays;
  if (signals.location) patch.location = signals.location;
  if (signals.companyType) patch.companyType = signals.companyType;
  if (signals.housingAllowance !== "UNKNOWN") patch.housingAllowance = signals.housingAllowance;
  if (signals.techStack) patch.techStack = signals.techStack;
  if (signals.notes) patch.notes = signals.notes;
  return patch;
}

function mergePatch(base: PostingPatch, extra: PostingPatch): PostingPatch {
  return {
    companyName: base.companyName || extra.companyName,
    position: base.position || extra.position,
    url: base.url || extra.url,
    source: base.source ?? extra.source,
    salaryMin: base.salaryMin ?? extra.salaryMin,
    salaryMax: base.salaryMax ?? extra.salaryMax,
    remoteDays: base.remoteDays ?? extra.remoteDays,
    companyType: base.companyType || extra.companyType,
    housingAllowance: base.housingAllowance || extra.housingAllowance,
    location: base.location || extra.location,
    techStack: base.techStack || extra.techStack,
    notes: base.notes || extra.notes,
  };
}

function linesOf(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("http"));
}

function fromText(text: string, pageUrl: string, title: string, via: string): PageExtraction {
  const signals = extractSignals(`${title}\n${text}`);
  const titled = splitTitle(title);
  const labeledCompany = fieldAfter(text, ["会社名", "企業名", "社名"]);
  const labeledPosition = fieldAfter(text, ["募集ポジション", "ポジション", "職種", "募集職種", "募集"]);
  let guessedCompany = "";
  let guessedPosition = "";
  if (!labeledCompany && !labeledPosition && !titled.company && !titled.position) {
    const lines = linesOf(text).filter((line) => line.length <= 80 && !/[。！？]/.test(line));
    if (lines.length >= 2) {
      guessedCompany = lines[0];
      guessedPosition = lines[1];
    }
  }
  const patch = mergePatch(
    {
      url: pageUrl || undefined,
      source: pageUrl ? sourceFromUrl(pageUrl) : undefined,
      companyName: labeledCompany || titled.company || guessedCompany || undefined,
      position: labeledPosition || titled.position || guessedPosition || undefined,
    },
    signalsPatch(signals),
  );
  const warnings: string[] = [];
  if (!patch.companyName && !patch.position) {
    warnings.push("회사명과 포지션을 특정하지 못했습니다.");
  }
  return {
    loginWall: false,
    via,
    warnings,
    patch,
    salaryKnown: signals.salaryKnown,
    remoteKnown: signals.remoteKnown,
  };
}

export function extractJobText(text: string, pageUrl = ""): PageExtraction {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      loginWall: false,
      via: "붙여넣은 글",
      warnings: ["붙여넣은 글이 비어 있습니다."],
      patch: {},
      salaryKnown: false,
      remoteKnown: false,
    };
  }
  return fromText(trimmed, pageUrl, "", "붙여넣은 글");
}

export function extractJobPage(html: string, pageUrl: string): PageExtraction {
  const jobs = readJsonLdJobs(html);
  if (jobs.length > 0) {
    const structured = fromJsonLd(jobs[0], pageUrl);
    const extra = signalsPatch(extractSignals(htmlToText(html)));
    structured.patch = mergePatch(structured.patch, extra);
    structured.salaryKnown = structured.salaryKnown || extra.salaryMin != null || extra.salaryMax != null;
    structured.remoteKnown = structured.remoteKnown || extra.remoteDays != null;
    return structured;
  }
  if (looksLikeLoginWall(html, pageUrl)) {
    return {
      loginWall: true,
      via: "페이지",
      warnings: [],
      patch: { url: pageUrl, source: sourceFromUrl(pageUrl) },
      salaryKnown: false,
      remoteKnown: false,
    };
  }
  const title = metaContent(html, "og:title") || pageTitle(html);
  const description = metaContent(html, "og:description") || metaContent(html, "description");
  const siteName = usableBoardName(metaContent(html, "og:site_name"));
  const text = htmlToText(html);
  const extracted = fromText(`${description}\n${text}`, pageUrl, title, title && description ? "Open Graph" : "페이지 본문");
  if (siteName && !extracted.patch.companyName) extracted.patch.companyName = siteName;
  const source = sourceFromUrl(pageUrl);
  if (source !== "OTHER") extracted.patch.source = source;
  else if (!extracted.patch.source) extracted.patch.source = "OTHER";
  return extracted;
}
