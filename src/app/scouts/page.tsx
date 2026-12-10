import Link from "next/link";
import { Suspense } from "react";
import { SOURCES, senderKindLabel, sourceLabel } from "@/lib/constants";
import { filterScouts, parseScoutQuery } from "@/lib/filters";
import { loadScouts } from "@/lib/loaders";
import { cn } from "@/lib/cn";
import { controlClass } from "@/lib/styles";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { RouteSkeleton } from "@/components/ui/route-skeleton";

const boxes = [
  { id: "all", label: "전체" },
  { id: "unreplied", label: "미회신" },
  { id: "stale", label: "3일+" },
  { id: "replied", label: "회신함" },
] as const;

async function ScoutIndex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = parseScoutQuery(params);
  const all = await loadScouts();
  const items = filterScouts(all, query);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        kicker="스카우트"
        title="스카우트와 에이전트"
        description="받은 메시지와 회신 여부를 남깁니다. 3일이 넘도록 회신이 없으면 표시됩니다."
        action={
          <div className="flex gap-2">
            <Link href="/import" className={buttonClass("ghost")}>
              메일에서
            </Link>
            <Link href="/scouts/new" className={buttonClass("primary")}>
              기록 추가
            </Link>
          </div>
        }
      />
      <form action="/scouts" className="mb-5 flex flex-wrap items-end gap-2 rounded-xl border border-line bg-surface p-3">
        <label className="min-w-48 flex-1 text-xs text-faint">
          검색
          <input id="list-search" name="q" defaultValue={query.q} placeholder="보낸 사람, 요약 (/)" className={`${controlClass} mt-1`} />
        </label>
        <label className="text-xs text-faint">
          출처
          <select name="source" defaultValue={query.source} className={`${controlClass} mt-1 w-40`}>
            <option value="">전체</option>
            {SOURCES.map((source) => (
              <option key={source.id} value={source.id}>
                {source.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-faint">
          상태
          <select name="box" defaultValue={query.box} className={`${controlClass} mt-1 w-32`}>
            {boxes.map((box) => (
              <option key={box.id} value={box.id}>
                {box.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonClass("ghost", "sm")}>
          적용
        </button>
        <p className="pb-2 font-mono text-xs text-faint">{items.length}</p>
      </form>

      {all.length === 0 ? (
        <EmptyState
          title="스카우트 기록이 없습니다"
          body="리크루터, 에이전트, 회사에서 온 메시지를 날짜와 함께 남겨 두세요."
          action={
            <Link href="/scouts/new" className={buttonClass("primary")}>
              첫 기록
            </Link>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState title="조건에 맞는 기록이 없습니다" body="필터를 바꾸면 다른 기록이 보입니다." />
      ) : (
        <ul className="space-y-2">
          {items.map((scout) => (
            <li key={scout.id}>
              <Link
                href={`/scouts/${scout.id}`}
                className={cn(
                  "grid gap-2 rounded-xl border px-4 py-3 transition-colors sm:grid-cols-[150px_1fr_auto] sm:items-center",
                  scout.stale ? "border-rose-500/40 bg-rose-500/[0.06]" : "border-line bg-surface hover:border-accent/40",
                )}
              >
                <span>
                  <span className="block text-sm font-medium">{scout.senderName}</span>
                  <span className="font-mono text-[11px] text-faint">
                    {sourceLabel(scout.source)} · {senderKindLabel(scout.senderKind)}
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm text-muted">{scout.summary}</span>
                  <span className="text-xs text-faint">{scout.companyName ?? "회사 미연결"}</span>
                </span>
                <span className="text-left sm:text-right">
                  {scout.stale ? (
                    <span className="mb-1 inline-flex rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[11px] font-medium text-rose-800 ring-1 ring-inset ring-rose-500/30 dark:text-rose-100">
                      미회신 3일+
                    </span>
                  ) : scout.replied ? (
                    <span className="mb-1 inline-flex rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 ring-1 ring-inset ring-emerald-500/25 dark:text-emerald-100">
                      회신
                    </span>
                  ) : (
                    <span className="mb-1 inline-flex rounded-md bg-raised px-1.5 py-0.5 text-[11px] text-muted ring-1 ring-inset ring-line">
                      미회신
                    </span>
                  )}
                  <span className="block font-mono text-[11px] text-faint">
                    {scout.receivedLabel} · {scout.relativeLabel}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const metadata = { title: "스카우트" };

export default function ScoutsPage({ searchParams }: PageProps<"/scouts">) {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <ScoutIndex searchParams={searchParams} />
    </Suspense>
  );
}
