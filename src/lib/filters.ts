import { isCompanyType, isSort, isSource, isStage, type SortId } from "@/lib/constants";
import { firstParam, salarySortKey } from "@/lib/format";
import type { PostingCard, ScoutRow } from "@/lib/types";

export type PostingQuery = {
  q: string;
  stage: string;
  companyType: string;
  source: string;
  minScore: number;
  sort: SortId;
};

export type ScoutQuery = {
  q: string;
  source: string;
  box: "all" | "unreplied" | "stale" | "replied";
};

export function parsePostingQuery(params: Record<string, string | string[] | undefined>): PostingQuery {
  const sort = firstParam(params.sort);
  const minScore = Number(firstParam(params.minScore) || "0");
  return {
    q: firstParam(params.q).trim(),
    stage: firstParam(params.stage),
    companyType: firstParam(params.type),
    source: firstParam(params.source),
    minScore: Number.isFinite(minScore) ? minScore : 0,
    sort: isSort(sort) ? sort : "score_desc",
  };
}

export function parseScoutQuery(params: Record<string, string | string[] | undefined>): ScoutQuery {
  const box = firstParam(params.box);
  return {
    q: firstParam(params.q).trim(),
    source: firstParam(params.source),
    box: box === "unreplied" || box === "stale" || box === "replied" ? box : "all",
  };
}

function haystack(posting: PostingCard): string {
  return [posting.companyName, posting.position, posting.location, posting.notes, posting.techStack.join(" ")]
    .join(" ")
    .toLowerCase();
}

export function filterPostings(items: PostingCard[], query: PostingQuery): PostingCard[] {
  const q = query.q.toLowerCase();
  const filtered = items.filter((item) => {
    if (q && !haystack(item).includes(q)) return false;
    if (query.stage && isStage(query.stage) && item.stage !== query.stage) return false;
    if (query.companyType && isCompanyType(query.companyType) && item.companyType !== query.companyType) return false;
    if (query.source && isSource(query.source) && item.source !== query.source) return false;
    if (item.fit.score < query.minScore) return false;
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (query.sort === "score_asc") return a.fit.score - b.fit.score || a.companyName.localeCompare(b.companyName);
    if (query.sort === "salary_desc") {
      return salarySortKey(b.salaryMin, b.salaryMax) - salarySortKey(a.salaryMin, a.salaryMax) || b.fit.score - a.fit.score;
    }
    if (query.sort === "updated_desc") return b.updatedAt.localeCompare(a.updatedAt);
    return b.fit.score - a.fit.score || a.companyName.localeCompare(b.companyName);
  });
  return sorted;
}

export function filterScouts(items: ScoutRow[], query: ScoutQuery): ScoutRow[] {
  const q = query.q.toLowerCase();
  return items.filter((item) => {
    if (query.source && isSource(query.source) && item.source !== query.source) return false;
    if (query.box === "unreplied" && item.replied) return false;
    if (query.box === "replied" && !item.replied) return false;
    if (query.box === "stale" && !item.stale) return false;
    if (!q) return true;
    const text = `${item.senderName} ${item.summary} ${item.companyName ?? ""}`.toLowerCase();
    return text.includes(q);
  });
}
