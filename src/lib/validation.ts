import {
  APPLICATION_STAGES,
  COMPANY_TYPES,
  HOUSING_ALLOWANCES,
  SENDER_KINDS,
  SOURCE_SITES,
  isOneOf,
  type ApplicationStage,
  type CompanyType,
  type HousingAllowance,
  type SenderKind,
  type SourceSite,
} from "@/config/options";
import type { FieldErrors, ParseResult } from "@/lib/action-state";

export type PostingDraft = {
  companyName: string;
  position: string;
  postingUrl: string | null;
  sourceSite: SourceSite;
  salaryMinMan: number | null;
  salaryMaxMan: number | null;
  remoteDays: number | null;
  companyType: CompanyType;
  housingAllowance: HousingAllowance;
  location: string | null;
  techStack: string | null;
  notes: string | null;
  stage: ApplicationStage;
};

export type ScoutDraft = {
  sourceSite: SourceSite;
  senderName: string;
  senderKind: SenderKind;
  postingId: string | null;
  companyLabel: string | null;
  receivedAt: Date;
  summary: string;
  replied: boolean;
  repliedAt: Date | null;
};

export function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseTokyoDate(value: string): Date | null {
  const match = DATE_RE.exec(value.trim());
  if (!match) return null;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00+09:00`);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const gotYear = parts.find((part) => part.type === "year")?.value;
  const gotMonth = parts.find((part) => part.type === "month")?.value;
  const gotDay = parts.find((part) => part.type === "day")?.value;
  if (gotYear !== match[1] || gotMonth !== match[2] || gotDay !== match[3]) return null;
  return date;
}

function addError(errors: FieldErrors, field: string, message: string) {
  if (!errors[field]) errors[field] = message;
}

function requiredText(
  errors: FieldErrors,
  formData: FormData,
  field: string,
  label: string,
  max: number,
): string | null {
  const value = readString(formData, field);
  if (!value) {
    addError(errors, field, `${label} 항목을 입력해 주세요.`);
    return null;
  }
  if (value.length > max) {
    addError(errors, field, `${label} 항목은 ${max}자 이하로 적어 주세요.`);
    return null;
  }
  return value;
}

function optionalText(
  errors: FieldErrors,
  formData: FormData,
  field: string,
  label: string,
  max: number,
): string | null {
  const value = readString(formData, field);
  if (!value) return null;
  if (value.length > max) {
    addError(errors, field, `${label} 항목은 ${max}자 이하로 적어 주세요.`);
    return null;
  }
  return value;
}

function optionalInt(
  errors: FieldErrors,
  formData: FormData,
  field: string,
  label: string,
  min: number,
  max: number,
): number | null {
  const value = readString(formData, field);
  if (!value) return null;
  if (!/^-?\d+$/.test(value)) {
    addError(errors, field, `${label} 항목은 정수로 적어 주세요.`);
    return null;
  }
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    addError(errors, field, `${label} 항목은 ${min}에서 ${max} 사이로 적어 주세요.`);
    return null;
  }
  return number;
}

function requiredEnum<T extends string>(
  errors: FieldErrors,
  formData: FormData,
  field: string,
  label: string,
  values: readonly T[],
): T | null {
  const value = readString(formData, field);
  if (!isOneOf(values, value)) {
    addError(errors, field, `${label} 항목을 목록에서 선택해 주세요.`);
    return null;
  }
  return value;
}

function parseUrl(errors: FieldErrors, formData: FormData): string | null {
  const value = readString(formData, "postingUrl");
  if (!value) return null;
  if (value.length > 500) {
    addError(errors, "postingUrl", "공고 URL은 500자 이하로 적어 주세요.");
    return null;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      addError(errors, "postingUrl", "http 또는 https URL을 적어 주세요.");
      return null;
    }
    return url.toString();
  } catch {
    addError(errors, "postingUrl", "올바른 URL을 적어 주세요.");
    return null;
  }
}

function invalid<T>(errors: FieldErrors): ParseResult<T> {
  return { ok: false, message: "입력값을 확인해 주세요.", fieldErrors: errors };
}

export function parsePostingForm(formData: FormData): ParseResult<PostingDraft> {
  const errors: FieldErrors = {};
  const companyName = requiredText(errors, formData, "companyName", "회사명", 120);
  const position = requiredText(errors, formData, "position", "포지션", 120);
  const postingUrl = parseUrl(errors, formData);
  const sourceSite = requiredEnum(errors, formData, "sourceSite", "출처", SOURCE_SITES);
  const salaryMinMan = optionalInt(errors, formData, "salaryMinMan", "연봉 하한", 0, 9999);
  const salaryMaxMan = optionalInt(errors, formData, "salaryMaxMan", "연봉 상한", 0, 9999);
  const remoteDays = optionalInt(errors, formData, "remoteDays", "원격 일수", 0, 5);
  const companyType = requiredEnum(errors, formData, "companyType", "회사 유형", COMPANY_TYPES);
  const housingAllowance = requiredEnum(errors, formData, "housingAllowance", "住宅手当", HOUSING_ALLOWANCES);
  const location = optionalText(errors, formData, "location", "근무지", 120);
  const techStack = optionalText(errors, formData, "techStack", "기술 스택", 300);
  const notes = optionalText(errors, formData, "notes", "메모", 4000);
  const stage = requiredEnum(errors, formData, "stage", "단계", APPLICATION_STAGES);

  if (
    salaryMinMan != null &&
    salaryMaxMan != null &&
    salaryMinMan > salaryMaxMan &&
    !errors.salaryMinMan &&
    !errors.salaryMaxMan
  ) {
    addError(errors, "salaryMaxMan", "연봉 상한이 하한보다 작습니다.");
  }

  if (
    Object.keys(errors).length > 0 ||
    !companyName ||
    !position ||
    !sourceSite ||
    !companyType ||
    !housingAllowance ||
    !stage
  ) {
    return invalid(errors);
  }

  return {
    ok: true,
    data: {
      companyName,
      position,
      postingUrl,
      sourceSite,
      salaryMinMan,
      salaryMaxMan,
      remoteDays,
      companyType,
      housingAllowance,
      location,
      techStack,
      notes,
      stage,
    },
  };
}

export function parseScoutForm(formData: FormData): ParseResult<ScoutDraft> {
  const errors: FieldErrors = {};
  const sourceSite = requiredEnum(errors, formData, "sourceSite", "출처", SOURCE_SITES);
  const senderName = requiredText(errors, formData, "senderName", "보낸 사람", 120);
  const senderKind = requiredEnum(errors, formData, "senderKind", "구분", SENDER_KINDS);
  const postingIdRaw = readString(formData, "postingId");
  let postingId: string | null = null;
  if (postingIdRaw) {
    if (!/^[a-z0-9]{8,40}$/i.test(postingIdRaw)) {
      addError(errors, "postingId", "연결 공고가 올바르지 않습니다.");
    } else {
      postingId = postingIdRaw;
    }
  }
  const companyLabel = optionalText(errors, formData, "companyLabel", "회사 이름", 120);
  const receivedAt = parseTokyoDate(readString(formData, "receivedAt"));
  if (!receivedAt) addError(errors, "receivedAt", "받은 날을 선택해 주세요.");
  const summary = requiredText(errors, formData, "summary", "메시지 요약", 2000);
  const replied = formData.get("replied") === "on" || formData.get("replied") === "true";
  const repliedRaw = readString(formData, "repliedAt");
  let repliedAt: Date | null = null;
  if (replied) {
    repliedAt = parseTokyoDate(repliedRaw);
    if (!repliedAt) addError(errors, "repliedAt", "답장한 날을 선택해 주세요.");
  } else if (repliedRaw) {
    addError(errors, "replied", "답장일을 적으려면 답장함을 선택해 주세요.");
  }
  if (receivedAt && repliedAt && repliedAt.getTime() < receivedAt.getTime()) {
    addError(errors, "repliedAt", "답장일은 받은 날보다 빠를 수 없습니다.");
  }

  if (Object.keys(errors).length > 0 || !sourceSite || !senderName || !senderKind || !receivedAt || !summary) {
    return invalid(errors);
  }

  return {
    ok: true,
    data: {
      sourceSite,
      senderName,
      senderKind,
      postingId,
      companyLabel,
      receivedAt,
      summary,
      replied,
      repliedAt: replied ? repliedAt : null,
    },
  };
}
