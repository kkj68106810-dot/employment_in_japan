import { companyKey, positionKey } from "@/lib/companies";
import { normalizePostingUrl } from "@/lib/extract/source-from-url";
import type { ParsedNotice, ExtractedJob } from "@/lib/ingest/types";

const PLACEHOLDER_COMPANIES = new Set(["非公開", "미확인", "不明", "비공개"]);

export type ExistingIndex = {
  messageKeys: Set<string>;
  urls: Set<string>;
  titles: Set<string>;
};

export type PlannedSkip = {
  kind: "posting" | "message";
  title: string;
  detail: string;
  reason: string;
};

export type ImportPlan = {
  messageKey: string;
  source: string;
  parser: string;
  subject: string;
  receivedAt: Date;
  senderName: string;
  senderKind: string;
  skipMessage: boolean;
  createScout: boolean;
  companyHint: string;
  jobs: ExtractedJob[];
  skipped: PlannedSkip[];
  claimedUrls: string[];
  claimedTitles: string[];
};

export function titleDedupeKey(company: string, position: string): string | null {
  const name = company.trim();
  if (!name || !position.trim()) return null;
  if (PLACEHOLDER_COMPANIES.has(name) || name.startsWith("非公開")) return null;
  return `${companyKey(name)}\n${positionKey(position)}`;
}

export function planNotice(notice: ParsedNotice, messageKey: string, existing: ExistingIndex): ImportPlan {
  const base = {
    messageKey,
    source: notice.source,
    parser: notice.parser,
    subject: notice.subject,
    receivedAt: notice.receivedAt,
    senderName: notice.senderName,
    senderKind: notice.senderKind,
    companyHint: notice.jobs.find((job) => job.companyName && !PLACEHOLDER_COMPANIES.has(job.companyName))?.companyName ?? "",
  };

  if (existing.messageKeys.has(messageKey)) {
    return {
      ...base,
      skipMessage: true,
      createScout: false,
      jobs: [],
      skipped: [
        {
          kind: "message",
          title: notice.subject || "(제목 없음)",
          detail: notice.senderName,
          reason: "이미 가져온 메일",
        },
      ],
      claimedUrls: [],
      claimedTitles: [],
    };
  }

  const urls = new Set(existing.urls);
  const titles = new Set(existing.titles);
  const jobs: ExtractedJob[] = [];
  const skipped: PlannedSkip[] = [];
  const claimedUrls: string[] = [];
  const claimedTitles: string[] = [];

  for (const job of notice.jobs) {
    const urlKey = normalizePostingUrl(job.url);
    if (urlKey && urls.has(urlKey)) {
      skipped.push({
        kind: "posting",
        title: job.position || job.companyName,
        detail: job.companyName,
        reason: "같은 공고 URL",
      });
      continue;
    }
    const titleKey = titleDedupeKey(job.companyName, job.position);
    if (titleKey && titles.has(titleKey)) {
      skipped.push({
        kind: "posting",
        title: job.position,
        detail: job.companyName,
        reason: "같은 회사와 포지션",
      });
      continue;
    }
    jobs.push(job);
    if (urlKey) {
      urls.add(urlKey);
      claimedUrls.push(urlKey);
    }
    if (titleKey) {
      titles.add(titleKey);
      claimedTitles.push(titleKey);
    }
  }

  return {
    ...base,
    skipMessage: false,
    createScout: notice.createScout,
    jobs,
    skipped,
    claimedUrls,
    claimedTitles,
  };
}
