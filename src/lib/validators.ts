import {
  isCompanyType,
  isHousing,
  isSenderKind,
  isSource,
  isStage,
  STAGES,
} from "@/lib/constants";
import { normalizeTech, parseDateInput } from "@/lib/format";

export type ParseResult<T> = { ok: true; data: T } | { ok: false; error: string; fieldErrors: Record<string, string> };

export type PostingInput = {
  companyName: string;
  position: string;
  url: string;
  source: string;
  salaryMin: number | null;
  salaryMax: number | null;
  remoteDays: number | null;
  companyType: string;
  housingAllowance: string;
  location: string;
  techStack: string;
  notes: string;
  stage: string;
};

export type ScoutInput = {
  source: string;
  senderName: string;
  senderKind: string;
  companyId: string | null;
  receivedAt: Date;
  summary: string;
  replied: boolean;
  repliedAt: Date | null;
};

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function fail(fieldErrors: Record<string, string>): ParseResult<never> {
  const error = Object.values(fieldErrors)[0] ?? "입력을 확인해 주세요.";
  return { ok: false, error, fieldErrors };
}

function optionalInt(raw: string, label: string, min: number, max: number, errors: Record<string, string>, key: string): number | null {
  if (!raw) return null;
  if (!/^\d+$/.test(raw)) {
    errors[key] = `${label}은 숫자로 입력해 주세요.`;
    return null;
  }
  const value = Number(raw);
  if (value < min || value > max) {
    errors[key] = `${label}은 ${min}–${max} 사이여야 합니다.`;
    return null;
  }
  return value;
}

export function parsePostingForm(formData: FormData): ParseResult<PostingInput> {
  const errors: Record<string, string> = {};
  const companyName = text(formData, "companyName").replace(/\s+/g, " ");
  const position = text(formData, "position").replace(/\s+/g, " ");
  const url = text(formData, "url");
  const source = text(formData, "source");
  const companyType = text(formData, "companyType");
  const housingAllowance = text(formData, "housingAllowance") || "UNKNOWN";
  const location = text(formData, "location");
  const notes = text(formData, "notes");
  const stage = text(formData, "stage") || STAGES[0].id;
  const salaryMin = optionalInt(text(formData, "salaryMin"), "연봉 하한", 0, 9999, errors, "salaryMin");
  const salaryMax = optionalInt(text(formData, "salaryMax"), "연봉 상한", 0, 9999, errors, "salaryMax");
  const remoteDays = optionalInt(text(formData, "remoteDays"), "리모트 일수", 0, 5, errors, "remoteDays");

  if (!companyName) errors.companyName = "회사명을 입력해 주세요.";
  else if (companyName.length > 80) errors.companyName = "회사명은 80자 이하로 적어 주세요.";
  if (!position) errors.position = "포지션을 입력해 주세요.";
  else if (position.length > 120) errors.position = "포지션은 120자 이하로 적어 주세요.";
  if (url && !/^https?:\/\/\S+$/i.test(url)) errors.url = "http(s)로 시작하는 주소를 입력해 주세요.";
  if (url.length > 500) errors.url = "주소가 너무 깁니다.";
  if (!isSource(source)) errors.source = "출처를 선택해 주세요.";
  if (!isCompanyType(companyType)) errors.companyType = "회사 유형을 선택해 주세요.";
  if (!isHousing(housingAllowance)) errors.housingAllowance = "주택수당을 선택해 주세요.";
  if (location.length > 120) errors.location = "근무지는 120자 이하로 적어 주세요.";
  if (notes.length > 5000) errors.notes = "메모는 5000자 이하로 적어 주세요.";
  if (!isStage(stage)) errors.stage = "단계를 선택해 주세요.";
  if (salaryMin != null && salaryMax != null && salaryMin > salaryMax) {
    errors.salaryMax = "상한이 하한보다 작습니다.";
  }

  if (Object.keys(errors).length > 0) return fail(errors);

  return {
    ok: true,
    data: {
      companyName,
      position,
      url,
      source,
      salaryMin,
      salaryMax,
      remoteDays,
      companyType,
      housingAllowance,
      location,
      techStack: normalizeTech(text(formData, "techStack")).slice(0, 300),
      notes,
      stage,
    },
  };
}

export function parseScoutForm(formData: FormData, today: Date): ParseResult<ScoutInput> {
  const errors: Record<string, string> = {};
  const source = text(formData, "source");
  const senderName = text(formData, "senderName").replace(/\s+/g, " ");
  const senderKind = text(formData, "senderKind");
  const companyId = text(formData, "companyId");
  const summary = text(formData, "summary");
  const replied = formData.get("replied") === "on";
  const receivedAt = parseDateInput(text(formData, "receivedAt"));
  const repliedRaw = text(formData, "repliedAt");

  if (!isSource(source)) errors.source = "출처를 선택해 주세요.";
  if (!senderName) errors.senderName = "보낸 사람을 입력해 주세요.";
  else if (senderName.length > 80) errors.senderName = "보낸 사람은 80자 이하로 적어 주세요.";
  if (!isSenderKind(senderKind)) errors.senderKind = "구분을 선택해 주세요.";
  if (!receivedAt) errors.receivedAt = "받은 날짜를 선택해 주세요.";
  if (!summary) errors.summary = "내용 요약을 입력해 주세요.";
  else if (summary.length > 2000) errors.summary = "요약은 2000자 이하로 적어 주세요.";

  let repliedAt: Date | null = null;
  if (replied) {
    repliedAt = repliedRaw ? parseDateInput(repliedRaw) : today;
    if (!repliedAt) errors.repliedAt = "회신 날짜를 선택해 주세요.";
  }

  if (Object.keys(errors).length > 0) return fail(errors);
  if (!receivedAt) return fail({ receivedAt: "받은 날짜를 선택해 주세요." });

  return {
    ok: true,
    data: {
      source,
      senderName,
      senderKind,
      companyId: companyId || null,
      receivedAt,
      summary,
      replied,
      repliedAt,
    },
  };
}
