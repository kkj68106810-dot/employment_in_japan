import type { SenderKindId, SourceId } from "@/lib/constants";
import { domainMatches, type MailDocument } from "@/lib/ingest/mail";
import {
  buildNotice,
  fieldAfter,
  firstLink,
  jobFromBlock,
  jobFromSignals,
  splitMarkedBlocks,
  subjectCompany,
} from "@/lib/ingest/sites/helpers";
import type { ParsedNotice } from "@/lib/ingest/types";

export type SiteParser = {
  id: string;
  source: SourceId;
  domains: readonly string[];
  matches: (mail: MailDocument) => boolean;
  parse: (mail: MailDocument) => ParsedNotice | null;
};

const COMPANY_LABELS = ["会社名", "企業名", "社名"];
const POSITION_LABELS = ["募集ポジション", "ポジション", "職種", "募集職種", "募集"];

export function standardParser(options: {
  id: string;
  source: SourceId;
  domains: readonly string[];
  subjectHints: RegExp;
  linkHosts: readonly string[];
  senderKind: SenderKindId;
  scout: boolean;
  companyFromSubject?: (subject: string) => string | null;
  senderNameFrom?: (mail: MailDocument) => string | null;
}): SiteParser {
  const matches = (mail: MailDocument) =>
    domainMatches(mail.fromEmail, options.domains) || options.subjectHints.test(mail.subject);

  return {
    id: options.id,
    source: options.source,
    domains: options.domains,
    matches,
    parse(mail) {
      const blocks = splitMarkedBlocks(mail.text);
      if (blocks.length >= 1 && /^\s*[■◆▼●]/m.test(mail.text)) {
        const jobs = blocks
          .map((block) => jobFromBlock(block, options.linkHosts))
          .filter((job): job is NonNullable<typeof job> => job != null && Boolean(job.companyName || job.position));
        if (jobs.length > 0) {
          const singleScout = options.scout && jobs.length === 1;
          return buildNotice({
            mail,
            source: options.source,
            kind: singleScout ? "scout" : "digest",
            senderName: options.senderNameFrom?.(mail) || mail.fromName || options.id,
            senderKind: options.senderKind,
            parser: options.id,
            createScout: singleScout,
            jobs,
          });
        }
      }

      const company =
        fieldAfter(mail.text, COMPANY_LABELS) ||
        options.companyFromSubject?.(mail.subject) ||
        subjectCompany(mail.subject) ||
        "";
      const position = fieldAfter(mail.text, POSITION_LABELS) || "";
      const url = firstLink(mail.links, options.linkHosts);
      if (!company && !position) return null;
      const senderName = options.senderNameFrom?.(mail) || fieldAfter(mail.text, ["担当者", "担当"]) || mail.fromName || options.id;
      return buildNotice({
        mail,
        source: options.source,
        kind: options.scout ? "scout" : "digest",
        senderName,
        senderKind: options.senderKind,
        parser: options.id,
        createScout: options.scout,
        jobs: [jobFromSignals(mail.text, { companyName: company || mail.fromName || "미확인", position: position || mail.subject, url })],
      });
    },
  };
}
