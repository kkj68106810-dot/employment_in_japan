export const SOURCES = [
  { id: "FINDY", label: "Findy" },
  { id: "GREEN", label: "Green" },
  { id: "FORKWELL", label: "Forkwell" },
  { id: "LAPRAS", label: "LAPRAS" },
  { id: "BIZREACH", label: "BizReach" },
  { id: "DODA", label: "doda" },
  { id: "MYNAVI", label: "マイナビ転職" },
  { id: "JAPANDEV", label: "Japan Dev" },
  { id: "WANTEDLY", label: "Wantedly" },
  { id: "LINKEDIN", label: "LinkedIn" },
  { id: "OTHER", label: "기타" },
] as const;

export const COMPANY_TYPES = [
  { id: "INHOUSE", label: "自社開発" },
  { id: "SES", label: "SES" },
  { id: "CONTRACT", label: "受託" },
  { id: "OTHER", label: "기타" },
] as const;

export const HOUSING_OPTIONS = [
  { id: "YES", label: "있음" },
  { id: "NO", label: "없음" },
  { id: "UNKNOWN", label: "모름" },
] as const;

export const SENDER_KINDS = [
  { id: "RECRUITER", label: "리크루터" },
  { id: "AGENT", label: "에이전트" },
  { id: "COMPANY", label: "회사" },
] as const;

export const STAGES = [
  { id: "INTEREST", label: "관심" },
  { id: "APPLIED", label: "지원" },
  { id: "DOC_PASS", label: "서류 통과" },
  { id: "FIRST_INTERVIEW", label: "1차 면접" },
  { id: "FINAL_INTERVIEW", label: "최종 면접" },
  { id: "OFFER", label: "내정" },
  { id: "CLOSED", label: "불합격/보류" },
] as const;

export type SourceId = (typeof SOURCES)[number]["id"];
export type CompanyTypeId = (typeof COMPANY_TYPES)[number]["id"];
export type HousingId = (typeof HOUSING_OPTIONS)[number]["id"];
export type SenderKindId = (typeof SENDER_KINDS)[number]["id"];
export type StageId = (typeof STAGES)[number]["id"];

const sourceLabels = new Map(SOURCES.map((item) => [item.id, item.label]));
const stageLabels = new Map(STAGES.map((item) => [item.id, item.label]));
const companyLabels = new Map(COMPANY_TYPES.map((item) => [item.id, item.label]));
const housingLabels = new Map(HOUSING_OPTIONS.map((item) => [item.id, item.label]));
const senderLabels = new Map(SENDER_KINDS.map((item) => [item.id, item.label]));

export function isStage(value: string): value is StageId {
  return STAGES.some((stage) => stage.id === value);
}

export function isSource(value: string): value is SourceId {
  return SOURCES.some((source) => source.id === value);
}

export function isCompanyType(value: string): value is CompanyTypeId {
  return COMPANY_TYPES.some((type) => type.id === value);
}

export function isHousing(value: string): value is HousingId {
  return HOUSING_OPTIONS.some((option) => option.id === value);
}

export function isSenderKind(value: string): value is SenderKindId {
  return SENDER_KINDS.some((kind) => kind.id === value);
}

export function sourceLabel(id: string): string {
  return sourceLabels.get(id as SourceId) ?? id;
}

export function stageLabel(id: string): string {
  return stageLabels.get(id as StageId) ?? id;
}

export function companyTypeLabel(id: string): string {
  return companyLabels.get(id as CompanyTypeId) ?? id;
}

export function housingLabel(id: string): string {
  return housingLabels.get(id as HousingId) ?? id;
}

export function senderKindLabel(id: string): string {
  return senderLabels.get(id as SenderKindId) ?? id;
}

export const STATUS_LABEL = {
  match: "일치",
  partial: "부분",
  miss: "불일치",
  unknown: "미확인",
} as const;

export const SORTS = [
  { id: "score_desc", label: "적합도 높은 순" },
  { id: "score_asc", label: "적합도 낮은 순" },
  { id: "salary_desc", label: "연봉 높은 순" },
  { id: "updated_desc", label: "최근 수정 순" },
] as const;

export type SortId = (typeof SORTS)[number]["id"];

export function isSort(value: string): value is SortId {
  return SORTS.some((sort) => sort.id === value);
}
