import { domainMatches, type MailDocument } from "@/lib/ingest/mail";
import { buildNotice, fieldAfter, firstLink, jobFromSignals } from "@/lib/ingest/sites/helpers";
import type { SiteParser } from "@/lib/ingest/sites/standard";

const DOMAINS = ["bizreach.jp", "bizreach.co.jp", "cr-support.jp"];

function hidden(value: string | null): boolean {
  if (!value) return false;
  return /非公開|非表示|開封すると/.test(value);
}

export const bizreachParser: SiteParser = {
  id: "bizreach",
  source: "BIZREACH",
  domains: DOMAINS,
  matches(mail: MailDocument) {
    return domainMatches(mail.fromEmail, DOMAINS) || /ビズリーチ|BizReach/i.test(mail.subject);
  },
  parse(mail) {
    const companyField = fieldAfter(mail.text, ["企業名", "会社名"]);
    const concealed = hidden(companyField) || /開封すると表示/.test(mail.text);
    const company = concealed ? "非公開" : companyField || "";
    const position = fieldAfter(mail.text, ["職種", "ポジション", "募集職種"]) || "";
    const url = firstLink(mail.links, DOMAINS);
    if (!company && !position && !url) return null;
    const hunter = mail.text.match(/ヘッドハンター\s+(.+?)\s*様/);
    const senderName = hunter?.[1] || mail.fromName || "ビズリーチ";
    return buildNotice({
      mail,
      source: "BIZREACH",
      kind: "scout",
      senderName,
      senderKind: /ヘッドハンター|エージェント/.test(mail.text) ? "AGENT" : "RECRUITER",
      parser: "bizreach",
      createScout: true,
      jobs: [
        jobFromSignals(mail.text, {
          companyName: company || "非公開",
          position: position || mail.subject,
          url,
          notes: concealed ? "회사명은 메일을 열어야 보입니다." : undefined,
        }),
      ],
    });
  },
};
