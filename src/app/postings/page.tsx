import Link from "next/link";
import { Suspense } from "react";
import { COMPANY_TYPES, SORTS, SOURCES, STAGES } from "@/lib/constants";
import { FIT_CRITERIA } from "@/lib/fit-criteria";
import { filterPostings, parsePostingQuery } from "@/lib/filters";
import { loadPostingCards } from "@/lib/loaders";
import { controlClass } from "@/lib/styles";
import { PostingCardView } from "@/components/postings/posting-card";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { RouteSkeleton } from "@/components/ui/route-skeleton";

async function PostingIndex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = parsePostingQuery(params);
  const all = await loadPostingCards();
  const items = filterPostings(all, query);
  const filtering = Boolean(query.q || query.stage || query.companyType || query.source || query.minScore);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        kicker="공고"
        title="회사와 포지션"
        description={`${FIT_CRITERIA.salary.description} · ${FIT_CRITERIA.remote.description} · ${FIT_CRITERIA.companyType.description} · ${FIT_CRITERIA.housing.description} · ${FIT_CRITERIA.location.description}`}
        action={
          <div className="flex gap-2">
            <Link href="/import" className={buttonClass("ghost")}>
              메일에서
            </Link>
            <Link href="/postings/new" className={buttonClass("primary")}>
              공고 추가
            </Link>
          </div>
        }
      />
      <form action="/postings" className="mb-5 grid gap-2 rounded-xl border border-line bg-surface p-3 sm:grid-cols-2 xl:grid-cols-6">
        <label className="text-xs text-faint sm:col-span-2">
          검색
          <input
            id="list-search"
            name="q"
            defaultValue={query.q}
            placeholder="회사, 포지션, 기술 (/)"
            className={`${controlClass} mt-1`}
          />
        </label>
        <label className="text-xs text-faint">
          단계
          <select name="stage" defaultValue={query.stage} className={`${controlClass} mt-1`}>
            <option value="">전체</option>
            {STAGES.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-faint">
          유형
          <select name="type" defaultValue={query.companyType} className={`${controlClass} mt-1`}>
            <option value="">전체</option>
            {COMPANY_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-faint">
          출처
          <select name="source" defaultValue={query.source} className={`${controlClass} mt-1`}>
            <option value="">전체</option>
            {SOURCES.map((source) => (
              <option key={source.id} value={source.id}>
                {source.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-faint">
          정렬
          <select name="sort" defaultValue={query.sort} className={`${controlClass} mt-1`}>
            {SORTS.map((sort) => (
              <option key={sort.id} value={sort.id}>
                {sort.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-faint">
          최소 적합도
          <select name="minScore" defaultValue={String(query.minScore || "")} className={`${controlClass} mt-1`}>
            <option value="">전체</option>
            <option value="40">40+</option>
            <option value="60">60+</option>
            <option value="80">80+</option>
          </select>
        </label>
        <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-5">
          <button type="submit" className={buttonClass("ghost", "sm")}>
            적용
          </button>
          {filtering ? (
            <Link href="/postings" className={buttonClass("ghost", "sm")}>
              초기화
            </Link>
          ) : null}
          <p className="pb-1 font-mono text-xs text-faint">
            {items.length}
            {filtering ? ` / ${all.length}` : ""}
          </p>
        </div>
      </form>

      {all.length === 0 ? (
        <EmptyState
          title="아직 공고가 없습니다"
          body="회사명과 포지션만 적어도 관심 단계에 올라갑니다. 연봉, 리모트, 회사 유형을 채우면 적합도가 계산됩니다."
          action={
            <Link href="/postings/new" className={buttonClass("primary")}>
              첫 공고 추가
            </Link>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="조건에 맞는 공고가 없습니다"
          body="조건을 넓히거나 초기화하면 다시 목록이 보입니다."
          action={
            <Link href="/postings" className={buttonClass("ghost")}>
              필터 초기화
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((posting) => (
            <PostingCardView key={posting.id} posting={posting} />
          ))}
        </div>
      )}
    </div>
  );
}

export const metadata = { title: "공고" };

export default function PostingsPage({ searchParams }: PageProps<"/postings">) {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <PostingIndex searchParams={searchParams} />
    </Suspense>
  );
}
