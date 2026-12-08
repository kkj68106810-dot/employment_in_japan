import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import {
  APPLICATION_STAGES,
  COMPANY_TYPES,
  SOURCE_SITES,
  companyTypeLabel,
  sourceSiteLabel,
  stageLabel,
} from "@/config/options";
import { fieldClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/classes";
import { PageHeader } from "@/components/page-header";
import { PostingCard } from "@/components/posting-card";
import { WithDatabase } from "@/components/with-database";
import { applyPostingQuery, parsePostingQuery, POSTING_SORTS } from "@/lib/posting-query";
import { listPostingViews } from "@/server/postings";

export const metadata = { title: "공고" };

const sortLabel = {
  score: "적합도 높은 순",
  "score-asc": "적합도 낮은 순",
  salary: "연봉 높은 순",
  updated: "최근 수정 순",
} as const;

type Query = Record<string, string | string[] | undefined>;

export default function PostingsPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <div>
      <PageHeader
        title="공고"
        description="회사와 포지션을 한 카드로 기록하고, 기준에 맞춰 적합도를 계산합니다."
        action={
          <Link href="/postings/new" className={primaryButtonClass}>
            새 공고
          </Link>
        }
      />
      <Suspense fallback={<p className="text-sm text-ink-soft">공고를 불러오는 중…</p>}>
        <WithDatabase run={() => loadPostings(searchParams)} />
      </Suspense>
    </div>
  );
}

async function loadPostings(searchParams: Promise<Query>) {
  await connection();
  const query = parsePostingQuery(await searchParams);
  const views = await listPostingViews();
  const visible = applyPostingQuery(views, query);

  return (
    <div className="space-y-4">
      <form method="get" className="grid gap-3 rounded-2xl border border-line bg-paper-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block sm:col-span-2 lg:col-span-3">
          <span className={labelClass}>검색</span>
          <input name="q" defaultValue={query.q} placeholder="회사, 기술, 출처" className={fieldClass} />
        </label>
        <label className="block">
          <span className={labelClass}>회사 유형</span>
          <select name="type" defaultValue={query.companyType} className={fieldClass}>
            <option value="ALL">전체</option>
            {COMPANY_TYPES.map((type) => (
              <option key={type} value={type}>
                {companyTypeLabel[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelClass}>단계</span>
          <select name="stage" defaultValue={query.stage} className={fieldClass}>
            <option value="ALL">전체</option>
            {APPLICATION_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stageLabel[stage]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelClass}>출처</span>
          <select name="source" defaultValue={query.sourceSite} className={fieldClass}>
            <option value="ALL">전체</option>
            {SOURCE_SITES.map((site) => (
              <option key={site} value={site}>
                {sourceSiteLabel[site]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelClass}>최소 적합도</span>
          <input
            name="minScore"
            inputMode="numeric"
            defaultValue={query.minScore ?? ""}
            className={fieldClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>정렬</span>
          <select name="sort" defaultValue={query.sort} className={fieldClass}>
            {POSTING_SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {sortLabel[sort]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className={primaryButtonClass}>
            적용
          </button>
          <Link href="/postings" className={secondaryButtonClass}>
            초기화
          </Link>
        </div>
      </form>
      <p className="text-sm text-ink-soft">{visible.length}건</p>
      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink-soft">
          조건에 맞는 공고가 없습니다.
        </p>
      ) : (
        <div className="grid gap-3">
          {visible.map((posting) => (
            <PostingCard key={posting.id} posting={posting} />
          ))}
        </div>
      )}
    </div>
  );
}
