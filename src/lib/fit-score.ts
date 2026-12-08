import type { FitCriteria } from "@/config/fit-criteria";
import { fitCriteria } from "@/config/fit-criteria";
import type { CompanyType, HousingAllowance } from "@/config/options";
import { companyTypeLabel } from "@/config/options";

export type CriterionId = "salary" | "remote" | "companyType" | "housing" | "location";

export type CriterionStatus = "match" | "partial" | "miss" | "unknown";

export type CriterionResult = {
  id: CriterionId;
  status: CriterionStatus;
  points: number;
  maxPoints: number;
  detail: string;
};

export type FitScore = {
  total: number;
  max: number;
  criteria: CriterionResult[];
};

export type FitInput = {
  salaryMinMan: number | null;
  salaryMaxMan: number | null;
  remoteDays: number | null;
  companyType: CompanyType | null;
  housingAllowance: HousingAllowance;
  location: string | null;
};

export const criterionLabel: Record<CriterionId, string> = {
  salary: "연봉",
  remote: "원격",
  companyType: "회사 유형",
  housing: "住宅手当",
  location: "근무지",
};

export function salaryCeiling(min: number | null, max: number | null): number | null {
  const values = [min, max].filter((value): value is number => value != null && Number.isFinite(value));
  if (values.length === 0) return null;
  return Math.max(...values);
}

export function maxFitPoints(criteria: FitCriteria = fitCriteria): number {
  return (
    criteria.salary.matchPoints +
    criteria.remote.matchPoints +
    criteria.companyType.preferredPoints +
    criteria.housing.matchPoints +
    criteria.location.matchPoints
  );
}

export function scorePosting(input: FitInput, criteria: FitCriteria = fitCriteria): FitScore {
  const criteriaResults = [
    scoreSalary(input, criteria),
    scoreRemote(input, criteria),
    scoreCompanyType(input, criteria),
    scoreHousing(input, criteria),
    scoreLocation(input, criteria),
  ];
  const total = criteriaResults.reduce((sum, item) => sum + item.points, 0);
  return { total, max: maxFitPoints(criteria), criteria: criteriaResults };
}

export function fitTone(total: number, max: number): "high" | "mid" | "low" {
  if (max <= 0) return "low";
  const ratio = total / max;
  if (ratio >= 0.8) return "high";
  if (ratio >= 0.5) return "mid";
  return "low";
}

function criterion(
  id: CriterionId,
  status: CriterionStatus,
  points: number,
  maxPoints: number,
  detail: string,
): CriterionResult {
  return { id, status, points, maxPoints, detail };
}

function scoreSalary(input: FitInput, criteria: FitCriteria): CriterionResult {
  const maxPoints = criteria.salary.matchPoints;
  const ceiling = salaryCeiling(input.salaryMinMan, input.salaryMaxMan);
  if (ceiling == null) {
    return criterion("salary", "unknown", 0, maxPoints, "연봉 정보 없음");
  }
  if (ceiling >= criteria.salary.targetManYen) {
    return criterion(
      "salary",
      "match",
      criteria.salary.matchPoints,
      maxPoints,
      `상한 ${ceiling}万円 · 목표 ${criteria.salary.targetManYen}万円 이상`,
    );
  }
  if (
    criteria.salary.nearMissManYen < criteria.salary.targetManYen &&
    ceiling >= criteria.salary.nearMissManYen
  ) {
    return criterion(
      "salary",
      "partial",
      criteria.salary.partialPoints,
      maxPoints,
      `상한 ${ceiling}万円 · ${criteria.salary.nearMissManYen}–${criteria.salary.targetManYen - 1}万円`,
    );
  }
  return criterion(
    "salary",
    "miss",
    0,
    maxPoints,
    `상한 ${ceiling}万円 · 목표 ${criteria.salary.targetManYen}万円 미만`,
  );
}

function scoreRemote(input: FitInput, criteria: FitCriteria): CriterionResult {
  const maxPoints = criteria.remote.matchPoints;
  const days = input.remoteDays;
  if (days == null || !Number.isInteger(days) || days < 0) {
    return criterion("remote", "unknown", 0, maxPoints, "원격 일수 정보 없음");
  }
  const band = `${criteria.remote.minDays}–${criteria.remote.maxDays}일`;
  if (days >= criteria.remote.minDays && days <= criteria.remote.maxDays) {
    return criterion("remote", "match", criteria.remote.matchPoints, maxPoints, `주 ${days}일 · 목표 ${band}`);
  }
  if (days > criteria.remote.maxDays) {
    return criterion(
      "remote",
      "partial",
      criteria.remote.aboveRangePoints,
      maxPoints,
      `주 ${days}일 · 목표(${band})보다 원격이 많음`,
    );
  }
  return criterion("remote", "miss", 0, maxPoints, `주 ${days}일 · 목표 ${band} 아님`);
}

function scoreCompanyType(input: FitInput, criteria: FitCriteria): CriterionResult {
  const maxPoints = criteria.companyType.preferredPoints;
  const type = input.companyType;
  if (type == null) {
    return criterion("companyType", "unknown", 0, maxPoints, "회사 유형 정보 없음");
  }
  const label = companyTypeLabel[type];
  if (type === criteria.companyType.preferred) {
    return criterion("companyType", "match", criteria.companyType.preferredPoints, maxPoints, `${label} · 선호`);
  }
  if (type === criteria.companyType.avoided) {
    return criterion("companyType", "miss", criteria.companyType.avoidedPoints, maxPoints, `${label} · 비선호`);
  }
  return criterion("companyType", "partial", criteria.companyType.neutralPoints, maxPoints, `${label} · 중립`);
}

function scoreHousing(input: FitInput, criteria: FitCriteria): CriterionResult {
  const maxPoints = criteria.housing.matchPoints;
  if (input.housingAllowance === "YES") {
    return criterion("housing", "match", maxPoints, maxPoints, "住宅手当 있음");
  }
  if (input.housingAllowance === "NO") {
    return criterion("housing", "miss", 0, maxPoints, "住宅手当 없음");
  }
  return criterion("housing", "unknown", 0, maxPoints, "住宅手当 정보 없음");
}

function scoreLocation(input: FitInput, criteria: FitCriteria): CriterionResult {
  const maxPoints = criteria.location.matchPoints;
  const location = input.location?.trim() ?? "";
  if (!location) {
    return criterion("location", "unknown", 0, maxPoints, "근무지 정보 없음");
  }
  const haystack = location.toLowerCase();
  const matched = criteria.location.tokens.some((token) => haystack.includes(token.toLowerCase()));
  if (matched) {
    return criterion("location", "match", maxPoints, maxPoints, `${location} · 도쿄`);
  }
  return criterion("location", "miss", 0, maxPoints, `${location} · 도쿄 아님`);
}
