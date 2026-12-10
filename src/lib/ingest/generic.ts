import type { SourceId } from "@/lib/constants";
import { extractSignals } from "@/lib/extract/signals";
import type { MailDocument } from "@/lib/ingest/mail";
import { buildNotice, jobFromSignals } from "@/lib/ingest/sites/helpers";
import type { ParsedNotice } from "@/lib/ingest/types";

function looksLikeJob(mail: MailDocument): boolean {
  const blob = `${mail.subject}\n${mail.text}`;
  return mail.links.some((link) => link.startsWith("http")) || /年収|万円|エンジニア|職種|求人|ポジション|スカウト|募集/.test(blob);
}

export function parseGeneric(mail: MailDocument, source: SourceId = "OTHER", parser = "generic"): ParsedNotice {
  const signals = extractSignals(`${mail.subject}\n${mail.text}`);
  const blob = `${mail.subject}\n${mail.text}`;
  const scoutish = /スカウト|scout/i.test(blob);
  const jobs = looksLikeJob(mail)
    ? [
        jobFromSignals(`${mail.subject}\n${mail.text}`, {
          companyName: mail.fromName || mail.fromEmail.split("@")[1] || "미확인",
          position: mail.subject || "포지션 미확인",
          url: mail.links.find((link) => link.startsWith("http")) ?? "",
          notes: "[메일 수집·확인 필요] 제목, 보낸 사람, 링크에서 만들었습니다.",
        }),
      ]
    : [];

  if (jobs[0] && signals.companyType) jobs[0].companyType = signals.companyType;

  return buildNotice({
    mail,
    source,
    kind: scoutish || jobs.length === 0 ? "scout" : "digest",
    senderName: mail.fromName || mail.fromEmail || "알 수 없는 보낸 사람",
    senderKind: /ヘッドハンター|エージェント/.test(mail.text) ? "AGENT" : "RECRUITER",
    parser,
    createScout: scoutish || jobs.length === 0,
    jobs,
  });
}
