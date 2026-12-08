import {
  APPLICATION_STAGES,
  COMPANY_TYPES,
  SOURCE_SITES,
  companyTypeLabel,
  isOneOf,
  sourceSiteLabel,
  type ApplicationStage,
  type CompanyType,
  type SourceSite,
} from "@/config/options";
import { salaryCeiling } from "@/lib/fit-score";

export const POSTING_SORTS = ["score", "score-asc", "salary", "updated"] as const;

export type PostingSort = (typeof POSTING_SORTS)[number];

export type PostingListItem = {
  companyName: string;
  position: string;
  techStack: string | null;
  location: string | null;
  notes: string | null;
  companyType: CompanyType;
  stage: ApplicationStage;
  sourceSite: SourceSite;
  salaryMinMan: number | null;
  salaryMaxMan: number | null;
  updatedAt: string;
  fit: { total: number };
};

export type PostingQuery = {
  q: string;
  companyType: CompanyType | "ALL";
  stage: ApplicationStage | "ALL";
  sourceSite: SourceSite | "ALL";
  minScore: number | null;
  sort: PostingSort;
};

export function parsePostingQuery(
  params: Record<string, string | string[] | undefined>,
): PostingQuery {
  const typeValue = first(params.type);
  const stageValue = first(params.stage);
  const sourceValue = first(params.source);
  const sortValue = first(params.sort);
  const minRaw = first(params.minScore).trim();
  let minScore: number | null = null;
  if (/^\d+$/.test(minRaw)) minScore = Number(minRaw);

  return {
    q: first(params.q).trim(),
    companyType: isOneOf(COMPANY_TYPES, typeValue) ? typeValue : "ALL",
    stage: isOneOf(APPLICATION_STAGES, stageValue) ? stageValue : "ALL",
    sourceSite: isOneOf(SOURCE_SITES, sourceValue) ? sourceValue : "ALL",
    minScore,
    sort: isOneOf(POSTING_SORTS, sortValue) ? sortValue : "score",
  };
}

export function applyPostingQuery<T extends PostingListItem>(items: readonly T[], query: PostingQuery): T[] {
  const needle = query.q.toLowerCase();
  const filtered = items.filter((item) => {
    if (query.companyType !== "ALL" && item.companyType !== query.companyType) return false;
    if (query.stage !== "ALL" && item.stage !== query.stage) return false;
    if (query.sourceSite !== "ALL" && item.sourceSite !== query.sourceSite) return false;
    if (query.minScore != null && item.fit.total < query.minScore) return false;
    if (!needle) return true;
    const haystack = [
      item.companyName,
      item.position,
      item.techStack ?? "",
      item.location ?? "",
      item.notes ?? "",
      sourceSiteLabel[item.sourceSite],
      companyTypeLabel[item.companyType],
    ]
      .join("\n")
      .toLowerCase();
    return haystack.includes(needle);
  });

  const byUpdated = (a: T, b: T) => b.updatedAt.localeCompare(a.updatedAt);
  if (query.sort === "updated") return filtered.toSorted(byUpdated);
  if (query.sort === "salary") {
    return filtered.toSorted((a, b) => {
      const aSalary = salaryCeiling(a.salaryMinMan, a.salaryMaxMan);
      const bSalary = salaryCeiling(b.salaryMinMan, b.salaryMaxMan);
      if (aSalary == null && bSalary == null) return byUpdated(a, b);
      if (aSalary == null) return 1;
      if (bSalary == null) return -1;
      if (aSalary !== bSalary) return bSalary - aSalary;
      return byUpdated(a, b);
    });
  }

  const direction = query.sort === "score-asc" ? 1 : -1;
  return filtered.toSorted((a, b) => {
    const diff = (a.fit.total - b.fit.total) * direction;
    if (diff !== 0) return diff;
    return byUpdated(a, b);
  });
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}
