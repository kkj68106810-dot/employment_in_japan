import { createHash } from "node:crypto";
import type { MailDocument } from "@/lib/ingest/mail";

export function messageKeyFor(mail: MailDocument, channel: "gmail" | "paste"): string {
  if (channel === "gmail" && mail.messageId) return `gmail:${mail.messageId}`;
  const basis = [mail.from, mail.subject, mail.text].join("\n").normalize("NFKC").replace(/\s+/g, " ").trim();
  return `paste:${createHash("sha256").update(basis).digest("hex")}`;
}
