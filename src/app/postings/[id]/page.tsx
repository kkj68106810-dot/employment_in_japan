import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deletePosting } from "@/app/actions/postings";
import { companyTypeLabel, housingAllowanceLabel, sourceSiteLabel, stageLabel } from "@/config/options";
import { cardClass } from "@/components/classes";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { FitBreakdown } from "@/components/fit-breakdown";
import { PageHeader } from "@/components/page-header";
import { PostingForm } from "@/components/posting-form";
import { StageMoveForm } from "@/components/stage-move-form";
import { WithDatabase } from "@/components/with-database";
import { formatDate, formatRemote, formatSalary } from "@/lib/format";
import { postingToFormValues } from "@/lib/form-values";
import { isScoutStale } from "@/lib/scout-rules";
import { toPostingView, getPostingDetail } from "@/server/postings";

export const metadata = { title: "공고" };

export default function PostingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-ink-soft">공고를 불러오는 중…</p>}>
      <WithDatabase run={() => loadPosting(params)} />
    </Suspense>
  );
}

async function loadPosting(params: Promise<{ id: string }>) {
  await connection();
  const { id } = await params;
  const posting = await getPostingDetail(id);
  if (!posting) notFound();
  const now = new Date();
  const view = toPostingView(posting);

  return (
    <div className="space-y-8">
      <div>
        <Link href="/postings" className="text-sm text-ink-soft hover:text-ink">
          공고 목록
        </Link>
        <PageHeader title={posting.companyName} description={posting.position} />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className={cardClass}>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-ink-soft">단계</dt>
                <dd className="font-medium">{stageLabel[posting.stage]}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">출처</dt>
                <dd>{sourceSiteLabel[posting.sourceSite]}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">연봉</dt>
                <dd>{formatSalary(posting.salaryMinMan, posting.salaryMaxMan)}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">원격</dt>
                <dd>{formatRemote(posting.remoteDays)}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">회사 유형</dt>
                <dd>{companyTypeLabel[posting.companyType]}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">住宅手当</dt>
                <dd>{housingAllowanceLabel[posting.housingAllowance]}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">근무지</dt>
                <dd>{posting.location || "미기재"}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">기술 스택</dt>
                <dd>{posting.techStack || "미기재"}</dd>
              </div>
            </dl>
            {posting.postingUrl ? (
              <a
                href={posting.postingUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-4 inline-block text-sm font-medium text-seal underline-offset-2 hover:underline"
              >
                공고 열기
              </a>
            ) : null}
            {posting.notes ? <p className="mt-4 whitespace-pre-wrap text-sm leading-6">{posting.notes}</p> : null}
            <div className="mt-4 border-t border-line pt-4">
              <StageMoveForm id={posting.id} stage={posting.stage} />
            </div>
          </div>
          <div className={cardClass}>
            <FitBreakdown score={view.fit} />
          </div>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">단계 기록</h2>
        <ol className="space-y-3">
          {posting.stageEvents.map((event) => (
            <li key={event.id} className="border-l-2 border-line pl-3">
              <p className="text-xs text-ink-soft">{formatDate(event.changedAt)}</p>
              <p className="text-sm">
                {event.fromStage
                  ? `${stageLabel[event.fromStage]} → ${stageLabel[event.toStage]}`
                  : `처음 기록 · ${stageLabel[event.toStage]}`}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">연결된 스카우트</h2>
        {posting.scouts.length === 0 ? <p className="text-sm text-ink-soft">연결된 스카우트가 없습니다.</p> : null}
        <ul className="space-y-2">
          {posting.scouts.map((scout) => (
            <li key={scout.id}>
              <Link href={`/scouts/${scout.id}`} className="text-sm font-medium hover:text-seal">
                {scout.senderName}
              </Link>
              <span className="text-sm text-ink-soft">
                {" "}
                · {formatDate(scout.receivedAt)}
                {isScoutStale(scout, now) ? " · 3일 초과 미회신" : scout.replied ? " · 답장함" : " · 미회신"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">수정</h2>
        <PostingForm key={posting.updatedAt.toISOString()} values={postingToFormValues(view)} />
      </section>

      <ConfirmSubmit
        action={deletePosting}
        id={posting.id}
        label="공고 삭제"
        confirmMessage="이 공고를 삭제할까요? 단계 기록도 함께 지워지고, 연결된 스카우트는 회사 연결만 풀립니다."
      />
    </div>
  );
}
