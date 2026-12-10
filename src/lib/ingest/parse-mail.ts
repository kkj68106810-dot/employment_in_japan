import { parseGeneric } from "@/lib/ingest/generic";
import type { MailDocument } from "@/lib/ingest/mail";
import { SITE_PARSERS } from "@/lib/ingest/sites";
import type { ParsedNotice } from "@/lib/ingest/types";

export function parseMail(mail: MailDocument): ParsedNotice {
  for (const parser of SITE_PARSERS) {
    if (!parser.matches(mail)) continue;
    const parsed = parser.parse(mail);
    if (parsed && (parsed.jobs.length > 0 || parsed.createScout)) return parsed;
    return parseGeneric(mail, parser.source, "generic");
  }
  return parseGeneric(mail, "OTHER", "generic");
}
