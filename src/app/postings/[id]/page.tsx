import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updatePosting } from "@/lib/actions";
import { companyTypeLabel, housingLabel, sourceLabel, stageLabel, STATUS_LABEL } from "@/lib/constants";
import { loadPostingDetail } from "@/lib/loaders";
import { formatRemote, formatSalary } from "@/lib/format";
import { pipClass, scoreTone } from "@/lib/styles";
import { DeletePosting } from "@/components/postings/delete-posting";
import { PostingForm } from "@/components/postings/posting-form";
import { PageHeader } from "@/components/ui/page-header";
import { RouteSkeleton } from "@/components/ui/route-skeleton";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const posting = await loadPostingDetail(id);
  if (!posting) notFound();
  const update = updatePosting.bind(null, posting.id);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker={posting.companyName}
        title={posting.position}
        description={`${sourceLabel(posting.source)} · ${companyTypeLabel(posting.companyType)} · 등록 ${posting.createdLabel}`}
        action={
          <div className="flex items-center gap-2">
            {posting.url ? (
              <a href={posting.url} target="_blank" rel="noreferrer" className="text-sm text-accent hover:underline">
                공고 열기
              </a>
            ) : null}
            <DeletePosting id={posting.id} label={`${posting.companyName} ${posting.position}`} />
          </div>
        }
      />

      <section className="mb-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs text-muted">적합도</p>
            <p className={`font-mono text-5xl tabular-nums tracking-tight ${scoreTone(posting.fit.score)}`}>
              {posting.fit.score}
              <span className="ml-1 text-lg text-faint">/ {posting.fit.maxScore}</span>
            </p>
          </div>
          <p className="max-w-xs text-right text-sm text-muted">
            {formatSalary(posting.salaryMin, posting.salaryMax)}
            <br />
            {formatRemote(posting.remoteDays)} · {housingLabel(posting.housingAllowance)}
            <br />
            {posting.location || "근무지 미정"}
          </p>
        </div>
        <div
          className="mt-4 h-1 overflow-hidden rounded-full bg-raised"
          role="meter"
          aria-label="적합도"
          aria-valuemin={0}
          aria-valuemax={posting.fit.maxScore}
          aria-valuenow={posting.fit.score}
        >
          <div className="h-full bg-accent" style={{ width: `${Math.min(100, (posting.fit.score / posting.fit.maxScore) * 100)}%` }} />
        </div>
        <ul className="mt-4 divide-y divide-line">
          {posting.fit.criteria.map((row) => (
            <li key={row.id} className="flex items-center gap-3 py-2.5 text-sm">
              <span className={`size-2 shrink-0 rounded-full ${pipClass(row.status)}`} aria-hidden />
              <span className="w-16 shrink-0 text-muted">{row.label}</span>
              <span className="w-12 shrink-0 text-xs text-faint">{STATUS_LABEL[row.status]}</span>
              <span className="min-w-0 flex-1 truncate">{row.reason}</span>
              <span className="font-mono text-xs tabular-nums text-muted">
                {row.earned}
                <span className="text-faint">/{row.maxPoints}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-sm font-medium">단계 기록</h2>
        {posting.history.length === 0 ? (
          <p className="mt-3 text-sm text-muted">기록이 없습니다.</p>
        ) : (
          <ol className="mt-4 space-y-4 border-l border-line pl-4">
            {posting.history.map((event) => (
              <li key={event.id} className="relative">
                <span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-accent ring-4 ring-surface" />
                <p className="font-mono text-[11px] text-faint">{event.label}</p>
                <p className="text-sm">
                  {event.fromStage
                    ? `${stageLabel(event.fromStage)} → ${stageLabel(event.toStage)}`
                    : `등록 · ${stageLabel(event.toStage)}`}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {posting.techStack.length > 0 ? (
        <ul className="mb-4 flex flex-wrap gap-1.5">
          {posting.techStack.map((tech) => (
            <li key={tech} className="rounded-md bg-surface px-2 py-1 font-mono text-xs text-muted ring-1 ring-inset ring-line">
              {tech}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-medium">수정</h2>
        <Link href={`/postings?q=${encodeURIComponent(posting.companyName)}`} className="text-xs text-muted hover:text-ink">
          이 회사의 다른 공고
        </Link>
      </div>
      <PostingForm
        action={update}
        submitLabel="변경 저장"
        sharedPostingCount={posting.sharedPostingCount}
        initial={{
          companyName: posting.companyName,
          position: posting.position,
          url: posting.url,
          source: posting.source,
          salaryMin: posting.salaryMin,
          salaryMax: posting.salaryMax,
          remoteDays: posting.remoteDays,
          companyType: posting.companyType,
          housingAllowance: posting.housingAllowance,
          location: posting.location,
          techStack: posting.techStack.join(", "),
          notes: posting.notes,
          stage: posting.stage,
        }}
      />
    </div>
  );
}

export const metadata = { title: "공고 상세" };

export default function PostingDetailPage({ params }: PageProps<"/postings/[id]">) {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <Detail params={params} />
    </Suspense>
  );
}
