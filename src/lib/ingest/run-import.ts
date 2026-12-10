import { sourceLabel } from "@/lib/constants";
import { isCompanyType, isHousing, isSenderKind, isSource } from "@/lib/constants";
import { companyKey, upsertImportedCompany } from "@/lib/companies";
import { formatSalary } from "@/lib/format";
import { scoreFit, fitHeadline } from "@/lib/fit-score";
import { normalizePostingUrl } from "@/lib/extract/source-from-url";
import { prisma } from "@/lib/prisma-client";
import { fetchJobMails, GmailError } from "@/lib/ingest/gmail";
import type { MailDocument } from "@/lib/ingest/mail";
import { parseRawMail } from "@/lib/ingest/mail";
import { messageKeyFor } from "@/lib/ingest/message-key";
import { parseMail } from "@/lib/ingest/parse-mail";
import { planNotice, titleDedupeKey, type ExistingIndex, type ImportPlan } from "@/lib/ingest/plan";
import type { ExtractedJob } from "@/lib/ingest/types";

export type ImportRow = {
  status: "created" | "skipped";
  kind: "posting" | "scout" | "message";
  title: string;
  detail: string;
  reason?: string;
  href?: string;
  fitScore?: number;
  fitLabel?: string;
};

export type ImportReport = {
  rows: ImportRow[];
  createdPostings: number;
  createdScouts: number;
  skipped: number;
  notice?: string;
};

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function loadExisting(): Promise<ExistingIndex> {
  const [messages, postings] = await Promise.all([
    prisma.ingestedMessage.findMany({ select: { messageKey: true } }),
    prisma.posting.findMany({ select: { url: true, position: true, company: { select: { name: true } } } }),
  ]);
  const urls = new Set<string>();
  const titles = new Set<string>();
  for (const posting of postings) {
    const url = normalizePostingUrl(posting.url);
    if (url) urls.add(url);
    const title = titleDedupeKey(posting.company.name, posting.position);
    if (title) titles.add(title);
  }
  return {
    messageKeys: new Set(messages.map((message) => message.messageKey)),
    urls,
    titles,
  };
}

function postingNotes(plan: ImportPlan, job: ExtractedJob): string {
  const prefix = plan.parser === "generic" ? "" : `[메일 수집 · ${sourceLabel(plan.source)}]`;
  return [prefix, job.notes, plan.subject ? `제목: ${plan.subject}` : ""].filter(Boolean).join("\n").slice(0, 5000);
}

function scoutSummary(plan: ImportPlan): string {
  const job = plan.jobs[0];
  if (!job) return (plan.subject || "메일").slice(0, 2000);
  const salary = job.salaryMin != null || job.salaryMax != null ? formatSalary(job.salaryMin, job.salaryMax) : "";
  return [job.position, job.companyName, salary, job.location, job.url].filter(Boolean).join(" · ").slice(0, 2000);
}

function remember(existing: ExistingIndex, plan: ImportPlan) {
  existing.messageKeys.add(plan.messageKey);
  for (const url of plan.claimedUrls) existing.urls.add(url);
  for (const title of plan.claimedTitles) existing.titles.add(title);
}

async function commitPlan(plan: ImportPlan): Promise<ImportRow[]> {
  return prisma.$transaction(async (tx) => {
    const already = await tx.ingestedMessage.findUnique({ where: { messageKey: plan.messageKey } });
    if (already) {
      return [
        {
          status: "skipped" as const,
          kind: "message" as const,
          title: plan.subject || "(제목 없음)",
          detail: plan.senderName,
          reason: "이미 가져온 메일",
        },
      ];
    }

    const rows: ImportRow[] = [];
    let companyId: string | null = null;

    for (const job of plan.jobs) {
      const companyType = isCompanyType(job.companyType) ? job.companyType : "OTHER";
      const housingAllowance = isHousing(job.housingAllowance) ? job.housingAllowance : "UNKNOWN";
      const company = await upsertImportedCompany(
        {
          companyName: job.companyName || "미확인",
          companyType,
          location: job.location,
          housingAllowance,
        },
        tx,
      );
      companyId ??= company.id;
      const posting = await tx.posting.create({
        data: {
          companyId: company.id,
          position: (job.position || plan.subject || "포지션 미확인").slice(0, 120),
          url: job.url.startsWith("http") ? job.url.slice(0, 500) : "",
          source: isSource(plan.source) ? plan.source : "OTHER",
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          remoteDays: job.remoteDays,
          techStack: job.techStack.slice(0, 300),
          notes: postingNotes(plan, job),
          stage: "INTEREST",
          stageEvents: { create: { fromStage: null, toStage: "INTEREST" } },
        },
      });
      const fit = scoreFit({
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        remoteDays: job.remoteDays,
        companyType,
        housingAllowance,
        location: job.location,
      });
      rows.push({
        status: "created",
        kind: "posting",
        title: posting.position,
        detail: company.name,
        href: `/postings/${posting.id}`,
        fitScore: fit.score,
        fitLabel: fitHeadline(fit),
      });
    }

    if (!companyId && plan.companyHint) {
      const linked = await tx.company.findUnique({ where: { nameKey: companyKey(plan.companyHint) } });
      companyId = linked?.id ?? null;
    }

    if (plan.createScout) {
      const summary = scoutSummary(plan);
      const scout = await tx.scout.create({
        data: {
          source: isSource(plan.source) ? plan.source : "OTHER",
          senderName: plan.senderName.slice(0, 80) || "알 수 없는 보낸 사람",
          senderKind: isSenderKind(plan.senderKind) ? plan.senderKind : "RECRUITER",
          companyId,
          receivedAt: plan.receivedAt,
          summary: summary || plan.subject || "메일",
          replied: false,
        },
      });
      rows.push({
        status: "created",
        kind: "scout",
        title: plan.senderName,
        detail: summary,
        href: `/scouts/${scout.id}`,
      });
    }

    for (const skip of plan.skipped) {
      rows.push({ status: "skipped", kind: skip.kind, title: skip.title, detail: skip.detail, reason: skip.reason });
    }

    if (rows.length === 0) {
      rows.push({
        status: "skipped",
        kind: "message",
        title: plan.subject || "(제목 없음)",
        detail: plan.senderName,
        reason: "읽을 내용이 없습니다",
      });
    }

    await tx.ingestedMessage.create({
      data: {
        messageKey: plan.messageKey,
        source: isSource(plan.source) ? plan.source : "OTHER",
        subject: plan.subject.slice(0, 300),
        receivedAt: plan.receivedAt,
      },
    });

    return rows;
  });
}

function summarize(rows: ImportRow[], notice?: string): ImportReport {
  return {
    rows,
    createdPostings: rows.filter((row) => row.status === "created" && row.kind === "posting").length,
    createdScouts: rows.filter((row) => row.status === "created" && row.kind === "scout").length,
    skipped: rows.filter((row) => row.status === "skipped").length,
    notice,
  };
}

export async function importMails(mails: MailDocument[], channel: "gmail" | "paste"): Promise<ImportReport> {
  return enqueue(async () => {
    if (mails.length === 0) {
      return summarize([], channel === "gmail" ? "조건에 맞는 메일이 없습니다." : undefined);
    }
    const existing = await loadExisting();
    const rows: ImportRow[] = [];
    for (const mail of mails) {
      const notice = parseMail(mail);
      const plan = planNotice(notice, messageKeyFor(mail, channel), existing);
      if (plan.skipMessage) {
        rows.push(
          ...plan.skipped.map((skip) => ({
            status: "skipped" as const,
            kind: "message" as const,
            title: skip.title,
            detail: skip.detail,
            reason: skip.reason,
          })),
        );
        continue;
      }
      try {
        const written = await commitPlan(plan);
        rows.push(...written);
        if (!written.some((row) => row.reason === "이미 가져온 메일")) remember(existing, plan);
      } catch (error) {
        console.error("mail import failed", plan.subject);
        if (error instanceof Error && process.env.NODE_ENV !== "production") console.error(error.message);
        rows.push({
          status: "skipped",
          kind: "message",
          title: plan.subject || "(제목 없음)",
          detail: plan.senderName,
          reason: "저장하지 못했습니다",
        });
      }
    }
    return summarize(rows);
  });
}

export async function importFromGmailAccount(): Promise<ImportReport> {
  const mails = await fetchJobMails();
  return importMails(mails, "gmail");
}

export async function importPastedRaw(raw: string): Promise<ImportReport> {
  const mail = parseRawMail(raw);
  if (!mail.subject && !mail.text && !mail.from) {
    return summarize([
      {
        status: "skipped",
        kind: "message",
        title: "(빈 메일)",
        detail: "",
        reason: "내용이 비어 있습니다",
      },
    ]);
  }
  return importMails([mail], "paste");
}

export { GmailError };
