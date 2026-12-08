import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { senderKindLabel, sourceSiteLabel } from "@/config/options";
import { cardClass, fieldClass, primaryButtonClass } from "@/components/classes";
import { PageHeader } from "@/components/page-header";
import { WithDatabase } from "@/components/with-database";
import { cn } from "@/lib/cn";
import { formatAge, formatDate } from "@/lib/format";
import { isScoutStale, matchesScoutStatus, parseScoutStatus } from "@/lib/scout-rules";
import { listScouts } from "@/server/scouts";

export const metadata = { title: "스카우트" };

type Query = Record<string, string | string[] | undefined>;

export default function ScoutsPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <div>
      <PageHeader
        title="스카우트"
        description="리크루터, 에이전트, 회사 메시지를 기록합니다. 3일이 넘도록 답장이 없으면 표시합니다."
        action={
          <Link href="/scouts/new" className={primaryButtonClass}>
            새 기록
          </Link>
        }
      />
      <Suspense fallback={<p className="text-sm text-ink-soft">스카우트를 불러오는 중…</p>}>
        <WithDatabase run={() => loadScouts(searchParams)} />
      </Suspense>
    </div>
  );
}

async function loadScouts(searchParams: Promise<Query>) {
  await connection();
  const now = new Date();
  const params = await searchParams;
  const statusParam = Array.isArray(params.status) ? params.status[0] : params.status;
  const status = parseScoutStatus(statusParam);
  const scouts = await listScouts();
  const visible = scouts.filter((scout) => matchesScoutStatus(scout, status, now));

  return (
    <div className="space-y-4">
      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">보기</span>
          <select name="status" defaultValue={status} className={fieldClass}>
            <option value="all">전체</option>
            <option value="unreplied">미회신</option>
            <option value="stale">3일 초과 미회신</option>
          </select>
        </label>
        <button type="submit" className={primaryButtonClass}>
          적용
        </button>
      </form>
      <p className="text-sm text-ink-soft">{visible.length}건</p>
      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink-soft">
          표시할 스카우트가 없습니다.
        </p>
      ) : (
        <ul className="grid gap-3">
          {visible.map((scout) => {
            const stale = isScoutStale(scout, now);
            const company = scout.posting?.companyName ?? scout.companyLabel ?? "회사 미연결";
            return (
              <li key={scout.id}>
                <article className={cn(cardClass, stale && "border-seal bg-seal-soft")}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-semibold">
                        <Link href={`/scouts/${scout.id}`} className="hover:text-seal">
                          {company}
                        </Link>
                      </h2>
                      <p className="text-sm text-ink-soft">
                        {sourceSiteLabel[scout.sourceSite]} · {senderKindLabel[scout.senderKind]} · {scout.senderName}
                      </p>
                    </div>
                    <p className={cn("text-sm font-medium", stale ? "text-seal" : "text-ink-soft")}>
                      {formatAge(scout.receivedAt, now)}
                      {stale ? " · 3일 넘게 미회신" : scout.replied ? " · 답장함" : " · 미회신"}
                    </p>
                  </div>
                  <p className="mt-2 text-sm leading-6">{scout.summary}</p>
                  <p className="mt-2 text-xs text-ink-soft">받은 날 {formatDate(scout.receivedAt)}</p>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
