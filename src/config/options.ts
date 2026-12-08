export const SOURCE_SITES = [
  "FINDY",
  "GREEN",
  "FORKWELL",
  "LAPRAS",
  "BIZREACH",
  "DODA",
  "MYNAVI",
  "JAPAN_DEV",
  "WANTEDLY",
  "LINKEDIN",
  "OTHER",
] as const;

export type SourceSite = (typeof SOURCE_SITES)[number];

export const sourceSiteLabel: Record<SourceSite, string> = {
  FINDY: "Findy",
  GREEN: "Green",
  FORKWELL: "Forkwell",
  LAPRAS: "LAPRAS",
  BIZREACH: "BizReach",
  DODA: "doda",
  MYNAVI: "マイナビ転職",
  JAPAN_DEV: "Japan Dev",
  WANTEDLY: "Wantedly",
  LINKEDIN: "LinkedIn",
  OTHER: "기타",
};

export const COMPANY_TYPES = ["IN_HOUSE", "SES", "CONTRACT", "OTHER"] as const;

export type CompanyType = (typeof COMPANY_TYPES)[number];

export const companyTypeLabel: Record<CompanyType, string> = {
  IN_HOUSE: "自社開発",
  SES: "SES",
  CONTRACT: "受託",
  OTHER: "기타",
};

export const HOUSING_ALLOWANCES = ["YES", "NO", "UNKNOWN"] as const;

export type HousingAllowance = (typeof HOUSING_ALLOWANCES)[number];

export const housingAllowanceLabel: Record<HousingAllowance, string> = {
  YES: "있음",
  NO: "없음",
  UNKNOWN: "미확인",
};

export const APPLICATION_STAGES = [
  "INTEREST",
  "APPLIED",
  "DOC_PASSED",
  "FIRST_INTERVIEW",
  "FINAL_INTERVIEW",
  "OFFER",
  "REJECTED_OR_HOLD",
] as const;

export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export const stageLabel: Record<ApplicationStage, string> = {
  INTEREST: "관심",
  APPLIED: "지원",
  DOC_PASSED: "서류 통과",
  FIRST_INTERVIEW: "1차 면접",
  FINAL_INTERVIEW: "최종 면접",
  OFFER: "내정",
  REJECTED_OR_HOLD: "불합격/보류",
};

export const SENDER_KINDS = ["RECRUITER", "AGENT", "COMPANY"] as const;

export type SenderKind = (typeof SENDER_KINDS)[number];

export const senderKindLabel: Record<SenderKind, string> = {
  RECRUITER: "리크루터",
  AGENT: "에이전트",
  COMPANY: "회사",
};

export function isOneOf<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value);
}

export function isApplicationStage(value: string): value is ApplicationStage {
  return isOneOf(APPLICATION_STAGES, value);
}
