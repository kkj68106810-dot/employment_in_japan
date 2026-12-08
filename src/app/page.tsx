import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { APPLICATION_STAGES, stageLabel } from "@/config/options";
import { cardClass, primaryButtonClass, secondaryButtonClass } from "@/components/classes";
import { PageHeader } from "@/components/page-header";
import { PostingCard } from "@/components/posting-card";
import { WithDatabase } from "@/components/with-database";
import { formatAge, formatDate } from "@/lib/format";
import { isScoutStale } from "@/lib/scout-rules";
import type { PostingView } from "@/lib/posting-view";
import { listPostingViews, listRecentStageEvents } from "@/server/postings";
import { listScouts } from "@/server/scouts";

export const metadata = { title: { absolute: "오늘 · 도쿄 이직 노트" } };

export default function HomePage() {
  return (
    <div>
      <PageHeader
        title="오늘"
        description="공고 적합도, 전형 단계, 스카우트 답장을 한눈에 봅니다."
        action={
          <Link href="/postings/new" className={primaryButtonClass}>
            새 공고
          </Link>
        }
      />
      <Suspense fallback={<p className="text-sm text-ink-soft">기록을 불러오는 중…</p>}>
        <WithDatabase run={loadDashboard} />
      </Suspense>
    </div>
  );
}

async function loadDashboard() {
  await connection();
  const now = new Date();
  const [views, scouts, events] = await Promise.all([
    listPostingViews(),
    listScouts(),
    listRecentStageEvents(),
  ]);
  return <Dashboard views={views} scouts={scouts} events={events} now={now} />;
}

function Dashboard({
  views,
  scouts,
  events,
  now,
}: {
  views: PostingView[];
  scouts: Awaited<ReturnType<typeof listScouts>>;
  events: Awaited<ReturnType<typeof listRecentStageEvents>>;
  now: Date;
}) {
  const counts = new Map(APPLICATION_STAGES.map((stage) => [stage, 0]));
  for (const posting of views) counts.set(posting.stage, (counts.get(posting.stage) ?? 0) + 1);
  const active = views.filter((posting) => posting.stage !== "REJECTED_OR_HOLD");
  const pool = active.length > 0 ? active : views;
  const top = [...pool]
    .sort((a, b) => b.fit.total - a.fit.total || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);
  const stale = scouts.filter((scout) => isScoutStale(scout, now));

  if (views.length === 0 && scouts.length === 0) {
    return (
      <div className={cardClass}>
        <h2 className="text-lg font-semibold">아직 기록이 없습니다</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          공고를 직접 추가하거나, <code className="rounded bg-paper px-1">npm run db:seed</code> 로 가짜 예시를 넣을 수
          있습니다.
        </p>
        <Link href="/postings/new" className={`${primaryButtonClass} mt-4`}>
          첫 공고 추가
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {stale.length > 0 ? (
        <div className="rounded-2xl border border-seal bg-seal-soft px-4 py-3">
          <p className="font-medium text-seal">답장이 없는 스카우트가 {stale.length}건 있습니다</p>
          <p className="mt-1 text-sm text-ink">받은 지 3일이 넘은 메시지부터 확인해 보세요.</p>
          <Link href="/scouts?status=stale" className={`${secondaryButtonClass} mt-3`}>
            미회신 보기
          </Link>
        </div>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-medium text-ink-soft">단계</h2>
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {APPLICATION_STAGES.map((stage) => (
            <li key={stage} className="min-w-28 shrink-0">
              <Link href={`/postings?stage=${stage}`} className={`${cardClass} block p-3 hover:border-ink`}>
                <span className="block text-2xl font-semibold tabular-nums">{counts.get(stage) ?? 0}</span>
                <span className="text-sm text-ink-soft">{stageLabel[stage]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">적합도가 높은 공고</h2>
          <Link href="/postings?sort=score" className="text-sm font-medium text-seal">
            전체
          </Link>
        </div>
        <p className="text-sm text-ink-soft">불합격/보류는 진행 중인 공고가 있을 때 빼 둡니다.</p>
        {top.length === 0 ? <p className="text-sm text-ink-soft">아직 공고가 없습니다.</p> : null}
        <div className="grid gap-3">
          {top.map((posting) => (
            <PostingCard key={posting.id} posting={posting} compact />
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-lg font-semibold">최근 단계 변경</h2>
          {events.length === 0 ? <p className="text-sm text-ink-soft">아직 단계 기록이 없습니다.</p> : null}
          <ol className="space-y-3">
            {events.map((event) => (
              <li key={event.id} className="border-l-2 border-line pl-3">
                <p className="text-xs text-ink-soft">{formatDate(event.changedAt)}</p>
                <p className="text-sm">
                  <Link href={`/postings/${event.posting.id}`} className="font-medium hover:text-seal">
                    {event.posting.companyName}
                  </Link>
                  <span className="text-ink-soft">
                    {" "}
                    · {event.fromStage ? `${stageLabel[event.fromStage]} → ` : "처음 기록 · "}
                    {stageLabel[event.toStage]}
                  </span>
                </p>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2 className="mb-3 text-lg font-semibold">최근 스카우트</h2>
          {scouts.length === 0 ? <p className="text-sm text-ink-soft">아직 스카우트가 없습니다.</p> : null}
          <ul className="space-y-3">
            {scouts.slice(0, 5).map((scout) => {
              const late = isScoutStale(scout, now);
              const company = scout.posting?.companyName ?? scout.companyLabel ?? "회사 미연결";
              return (
                <li key={scout.id}>
                  <Link href={`/scouts/${scout.id}`} className="block rounded-xl border border-line bg-paper-2 px-3 py-2 hover:border-ink">
                    <span className="block text-sm font-medium">{company}</span>
                    <span className="text-xs text-ink-soft">
                      {formatAge(scout.receivedAt, now)}
                      {late ? " · 3일 초과 미회신" : scout.replied ? " · 답장함" : " · 미회신"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
