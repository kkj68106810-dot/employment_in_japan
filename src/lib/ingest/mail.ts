import { extractLinks } from "@/lib/extract/html-text";
import { htmlToText } from "@/lib/extract/html-text";

export type MailDocument = {
  messageId: string;
  from: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  date: Date | null;
  text: string;
  links: string[];
};

export function decodeQuotedPrintable(input: string): string {
  const marks = input.match(/=[0-9A-F]{2}/gi);
  if (!marks || marks.length < 4) return input;
  const stripped = input.replace(/=\r?\n/g, "");
  const bytes: number[] = [];
  for (let i = 0; i < stripped.length; i += 1) {
    if (stripped[i] === "=" && /^[0-9A-F]{2}/i.test(stripped.slice(i + 1, i + 3))) {
      bytes.push(Number.parseInt(stripped.slice(i + 1, i + 3), 16));
      i += 2;
      continue;
    }
    const code = stripped.charCodeAt(i);
    bytes.push(code <= 0xff ? code : 0x3f);
  }
  return Buffer.from(bytes).toString("utf8");
}

export function decodeMimeWords(value: string): string {
  return value.replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (_all, _charset: string, encoding: string, data: string) => {
    try {
      if (encoding.toUpperCase() === "B") return Buffer.from(data, "base64").toString("utf8");
      return decodeQuotedPrintable(data.replace(/_/g, " "));
    } catch {
      return data;
    }
  });
}

export function parseAddress(from: string): { name: string; email: string } {
  const decoded = decodeMimeWords(from).trim();
  const match = decoded.match(/^(.*)<([^>]+)>\s*$/);
  if (!match) {
    if (decoded.includes("@")) return { name: "", email: decoded.replace(/^mailto:/i, "").trim() };
    return { name: decoded, email: "" };
  }
  const name = match[1].replace(/^["'\s]+|["'\s]+$/g, "").trim();
  return { name, email: match[2].trim() };
}

function headerValue(header: string, name: string): string {
  const lines = header.split(/\r?\n/);
  const unfolded: string[] = [];
  for (const line of lines) {
    if (/^[ \t]/.test(line) && unfolded.length > 0) unfolded[unfolded.length - 1] += ` ${line.trim()}`;
    else unfolded.push(line);
  }
  const prefix = new RegExp(`^${name}\\s*:\\s*`, "i");
  const found = unfolded.find((line) => prefix.test(line));
  return found ? decodeMimeWords(found.replace(prefix, "").trim()) : "";
}

function parseEmailDate(value: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseRawMail(raw: string, messageId = ""): MailDocument {
  const normalized = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const splitAt = normalized.search(/\n\n/);
  let header = "";
  let body = normalized.trim();
  if (splitAt >= 0 && /^(from|subject|date|to|x-koho-fixture)\s*:/im.test(normalized.slice(0, splitAt))) {
    header = normalized.slice(0, splitAt);
    body = normalized.slice(splitAt + 2);
  }
  const from = headerValue(header, "from");
  const subject = headerValue(header, "subject");
  const date = parseEmailDate(headerValue(header, "date"));
  const decodedBody = decodeQuotedPrintable(body);
  const text = /<[a-z][\s\S]*>/i.test(decodedBody) ? htmlToText(decodedBody) : decodedBody.trim();
  const address = parseAddress(from);
  const links = extractLinks(`${decodedBody}\n${text}`);
  return {
    messageId,
    from,
    fromName: address.name,
    fromEmail: address.email,
    subject,
    date,
    text,
    links,
  };
}

export function emailDomain(email: string): string {
  return email.split("@")[1]?.trim().toLowerCase() ?? "";
}

export function domainMatches(email: string, domains: readonly string[]): boolean {
  const host = emailDomain(email);
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}
