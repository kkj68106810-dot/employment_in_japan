import { extractLinks, htmlToText } from "@/lib/extract/html-text";
import { parseAddress, type MailDocument } from "@/lib/ingest/mail";

type GmailHeader = { name?: string; value?: string };
type GmailPart = {
  mimeType?: string;
  headers?: GmailHeader[];
  body?: { data?: string };
  parts?: GmailPart[];
};

export type GmailMessage = {
  id?: string;
  internalDate?: string;
  payload?: GmailPart;
};

export function decodeBase64Url(data: string): string {
  const pad = data.length % 4 === 0 ? "" : "=".repeat(4 - (data.length % 4));
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64").toString("utf8");
}

function header(headers: GmailHeader[] | undefined, name: string): string {
  const found = headers?.find((item) => item.name?.toLowerCase() === name.toLowerCase());
  return found?.value?.trim() ?? "";
}

function walk(part: GmailPart | undefined, visit: (part: GmailPart) => void) {
  if (!part) return;
  visit(part);
  for (const child of part.parts ?? []) walk(child, visit);
}

export function decodeGmailMessage(message: GmailMessage): MailDocument {
  const headers = message.payload?.headers;
  const from = header(headers, "from");
  const subject = header(headers, "subject");
  const dateHeader = header(headers, "date");
  const parsedDate = dateHeader ? new Date(dateHeader) : null;
  const internal = message.internalDate ? new Date(Number(message.internalDate)) : null;
  const date = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : internal;

  let plain = "";
  let html = "";
  walk(message.payload, (part) => {
    if (!part.body?.data) return;
    const text = decodeBase64Url(part.body.data);
    if (part.mimeType === "text/plain") plain += text;
    if (part.mimeType === "text/html") html += text;
  });

  const plainText = plain.trim();
  const htmlText = html ? htmlToText(html) : "";
  const text = plainText.length >= 40 || !htmlText ? plainText : htmlText;
  const address = parseAddress(from);
  return {
    messageId: message.id ?? "",
    from,
    fromName: address.name,
    fromEmail: address.email,
    subject,
    date: date && !Number.isNaN(date.getTime()) ? date : null,
    text,
    links: extractLinks(`${html}\n${plain}\n${htmlText}`),
  };
}
