import Link from "next/link";
import { Suspense } from "react";
import { STAGES, stageLabel } from "@/lib/constants";
import { loadDashboard } from "@/lib/loaders";
import { stageBadgeClass } from "@/lib/styles";
import { PageHeader } from "@/components/ui/page-header";
import { RouteSkeleton } from "@/components/ui/route-skeleton";
import { scoreTone } from "@/lib/styles";

async function Overview() {
  const data = await loadDashboard();

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        kicker={data.todayLabel}
        title="개요"
        description="도쿄 IT 포지션의 적합도, 전형 단계, 아직 회신하지 않은 스카우트를 한 화면에서 봅니다."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="진행 중" value={String(data.activeCount)} hint="불합격/보류 제외" />
        <Stat label="평균 적합도" value={data.average == null ? "—" : String(data.average)} hint="진행 중 공고" />
        <Stat label="미회신 3일+" value={String(data.staleCount)} hint="스카우트" />
        <Stat label="내정" value={String(data.offerCount)} hint="현재 단계" />
      </div>

      <ul className="mt-4 flex flex-wrap gap-2">
        {STAGES.map((stage) => (
          <li key={stage.id}>
            <Link
              href={`/board`}
              className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${stageBadgeClass(stage.id)}`}
            >
              {stage.label}
              <span className="ml-1.5 font-mono tabular-nums">{data.stageCounts[stage.id] ?? 0}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-4 lg:grid-cols-5">
        <section className="rounded-xl border border-line bg-surface p-4 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium">적합도 높은 공고</h2>
            <Link href="/postings" className="text-xs text-muted hover:text-ink">
              전체
            </Link>
          </div>
          {data.top.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">진행 중인 공고가 없습니다.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.top.map((posting) => (
                <li key={posting.id}>
                  <Link href={`/postings/${posting.id}`} className="flex items-center justify-between gap-3 py-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{posting.position}</span>
                      <span className="block truncate font-mono text-[11px] text-faint">{posting.companyName}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className={`block font-mono text-lg tabular-nums ${scoreTone(posting.fit.score)}`}>
                        {posting.fit.score}
                      </span>
                      <span className="text-[11px] text-faint">{stageLabel(posting.stage)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-line bg-surface p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium">최근 단계 변경</h2>
            <Link href="/board" className="text-xs text-muted hover:text-ink">
              보드
            </Link>
          </div>
          {data.recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">아직 기록이 없습니다.</p>
          ) : (
            <ol className="space-y-3">
              {data.recent.map((event) => (
                <li key={event.id} className="text-sm">
                  <p className="font-mono text-[11px] text-faint">{event.label}</p>
                  <Link href={`/postings/${event.postingId}`} className="mt-0.5 block truncate hover:text-accent">
                    {event.companyName}
                    <span className="text-muted"> · {event.position}</span>
                  </Link>
                  <p className="text-xs text-muted">
                    {event.fromStage ? `${stageLabel(event.fromStage)} → ${stageLabel(event.toStage)}` : `등록 · ${stageLabel(event.toStage)}`}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="mt-4 rounded-xl border border-line bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium">회신이 필요한 스카우트</h2>
          <Link href="/scouts?box=stale" className="text-xs text-muted hover:text-ink">
            미회신만
          </Link>
        </div>
        {data.stale.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">3일을 넘긴 미회신 스카우트가 없습니다.</p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {data.stale.map((scout) => (
              <li key={scout.id}>
                <Link
                  href={`/scouts/${scout.id}`}
                  className="block rounded-lg border border-rose-500/30 bg-rose-500/5 px-3 py-3"
                >
                  <span className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{scout.senderName}</span>
                    <span className="font-mono text-[11px] text-rose-700 dark:text-rose-200">{scout.relativeLabel}</span>
                  </span>
                  <span className="mt-1 block truncate text-xs text-muted">{scout.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3 shadow-[var(--shadow)]">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-mono text-3xl tabular-nums tracking-tight">{value}</p>
      <p className="mt-1 text-[11px] text-faint">{hint}</p>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <Overview />
    </Suspense>
  );
}
