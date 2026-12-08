import { FIT_CRITERIA, type FitCriteria, maxFitScore } from "@/lib/fit-criteria";

export type CriterionStatus = "match" | "partial" | "miss" | "unknown";

export type FitInput = {
  salaryMin: number | null;
  salaryMax: number | null;
  remoteDays: number | null;
  companyType: string;
  housingAllowance: string;
  location: string;
};

export type CriterionResult = {
  id: string;
  label: string;
  description: string;
  status: CriterionStatus;
  earned: number;
  maxPoints: number;
  reason: string;
};

export type FitScore = {
  score: number;
  maxScore: number;
  criteria: CriterionResult[];
};

function normalize(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}

function includesHint(value: string, hints: readonly string[]): boolean {
  const norm = normalize(value);
  return hints.some((hint) => norm.includes(normalize(hint)));
}

function salaryCriterion(input: FitInput, criteria: FitCriteria): CriterionResult {
  const rule = criteria.salary;
  const base = {
    id: rule.id,
    label: rule.label,
    description: rule.description,
    maxPoints: rule.matchPoints,
  };
  const min = input.salaryMin;
  const max = input.salaryMax;

  if (min == null && max == null) {
    return { ...base, status: "unknown", earned: 0, reason: "연봉 정보 없음" };
  }
  if ((min != null && min < 0) || (max != null && max < 0) || (min != null && max != null && min > max)) {
    return { ...base, status: "unknown", earned: 0, reason: "연봉 범위가 올바르지 않음" };
  }
  if (min != null && min >= rule.targetManYen) {
    return { ...base, status: "match", earned: rule.matchPoints, reason: `하한 ${min}만엔` };
  }
  if (min != null && max != null && max >= rule.targetManYen) {
    return {
      ...base,
      status: "partial",
      earned: rule.straddlePoints,
      reason: `${min}–${max}만엔, ${rule.targetManYen}만엔을 걸침`,
    };
  }
  if (min != null && max == null && min >= rule.openUpperPartialFloorManYen) {
    return {
      ...base,
      status: "partial",
      earned: rule.openUpperPoints,
      reason: `${min}만엔〜, 상한 없음`,
    };
  }
  if (max != null && min == null && max >= rule.targetManYen) {
    return {
      ...base,
      status: "partial",
      earned: rule.maxOnlyPoints,
      reason: `상한 ${max}만엔, 하한 없음`,
    };
  }
  if (max != null && max >= rule.nearMissFloorManYen) {
    return {
      ...base,
      status: "partial",
      earned: rule.nearPoints,
      reason: `상한 ${max}만엔, ${rule.targetManYen}만엔에 근접`,
    };
  }

  const range =
    min != null && max != null ? `${min}–${max}만엔` : min != null ? `${min}만엔〜` : `〜${max}만엔`;
  return { ...base, status: "miss", earned: 0, reason: `${range}, ${rule.targetManYen}만엔 미만` };
}

function remoteCriterion(input: FitInput, criteria: FitCriteria): CriterionResult {
  const rule = criteria.remote;
  const base = {
    id: rule.id,
    label: rule.label,
    description: rule.description,
    maxPoints: rule.matchPoints,
  };
  const days = input.remoteDays;
  if (days == null) {
    return { ...base, status: "unknown", earned: 0, reason: "주간 리모트 일수 없음" };
  }
  if (!Number.isInteger(days) || days < 0) {
    return { ...base, status: "unknown", earned: 0, reason: "리모트 일수가 올바르지 않음" };
  }
  if ((rule.preferredDays as readonly number[]).includes(days)) {
    return { ...base, status: "match", earned: rule.matchPoints, reason: `주 ${days}일` };
  }
  if ((rule.partialDays as readonly number[]).includes(days)) {
    return {
      ...base,
      status: "partial",
      earned: rule.partialPoints,
      reason: `주 ${days}일, 선호는 ${rule.preferredDays.join("–")}일`,
    };
  }
  return { ...base, status: "miss", earned: 0, reason: days === 0 ? "리모트 없음" : `주 ${days}일` };
}

function companyCriterion(input: FitInput, criteria: FitCriteria): CriterionResult {
  const rule = criteria.companyType;
  const table = rule.points as Record<string, number>;
  const labels = rule.labels as Record<string, string>;
  const maxPoints = Math.max(...Object.values(table));
  const base = {
    id: rule.id,
    label: rule.label,
    description: rule.description,
    maxPoints,
  };
  if (!Object.prototype.hasOwnProperty.call(table, input.companyType)) {
    return { ...base, status: "unknown", earned: 0, reason: "회사 유형 정보 없음" };
  }
  const earned = table[input.companyType] ?? 0;
  const name = labels[input.companyType] ?? input.companyType;
  if (earned === maxPoints) {
    return { ...base, status: "match", earned, reason: name };
  }
  if (earned === 0) {
    return { ...base, status: "miss", earned: 0, reason: `${name}, 선호 기준 밖` };
  }
  return { ...base, status: "partial", earned, reason: name };
}

function housingCriterion(input: FitInput, criteria: FitCriteria): CriterionResult {
  const rule = criteria.housing;
  const base = {
    id: rule.id,
    label: rule.label,
    description: rule.description,
    maxPoints: rule.yesPoints,
  };
  if (input.housingAllowance === "YES") {
    return { ...base, status: "match", earned: rule.yesPoints, reason: "있음" };
  }
  if (input.housingAllowance === "NO") {
    return { ...base, status: "miss", earned: 0, reason: "없음" };
  }
  if (input.housingAllowance === "UNKNOWN") {
    return { ...base, status: "unknown", earned: 0, reason: "미확인" };
  }
  return { ...base, status: "unknown", earned: 0, reason: "주택수당 정보 없음" };
}

function locationCriterion(input: FitInput, criteria: FitCriteria): CriterionResult {
  const rule = criteria.location;
  const base = {
    id: rule.id,
    label: rule.label,
    description: rule.description,
    maxPoints: rule.matchPoints,
  };
  const location = input.location.trim();
  if (!location) {
    return { ...base, status: "unknown", earned: 0, reason: "근무지 없음" };
  }
  if (includesHint(location, rule.tokyoHints)) {
    return { ...base, status: "match", earned: rule.matchPoints, reason: location };
  }
  if (includesHint(location, rule.outsideTokyoHints)) {
    return { ...base, status: "miss", earned: 0, reason: location };
  }
  if (includesHint(location, rule.remoteHints)) {
    return {
      ...base,
      status: "partial",
      earned: rule.remoteOnlyPoints,
      reason: "풀리모트, 도쿄 사무실은 확인 안 됨",
    };
  }
  return { ...base, status: "miss", earned: 0, reason: location };
}

export function scoreFit(input: FitInput, criteria: FitCriteria = FIT_CRITERIA): FitScore {
  const rows = [
    salaryCriterion(input, criteria),
    remoteCriterion(input, criteria),
    companyCriterion(input, criteria),
    housingCriterion(input, criteria),
    locationCriterion(input, criteria),
  ];
  return {
    score: rows.reduce((sum, row) => sum + row.earned, 0),
    maxScore: maxFitScore(criteria),
    criteria: rows,
  };
}

export function fitHeadline(fit: FitScore): string {
  const unknown = fit.criteria.filter((row) => row.status === "unknown");
  const weak = fit.criteria.filter((row) => row.status === "miss" || row.status === "partial");
  if (weak.length === 0 && unknown.length === 0) return "기준 모두 일치";
  if (weak.length === 0) return `미확인: ${unknown.map((row) => row.label).join(", ")}`;
  const label = { partial: "부분", miss: "불일치" } as const;
  return weak.map((row) => `${row.label} ${label[row.status as "partial" | "miss"]}`).join(" · ");
}
