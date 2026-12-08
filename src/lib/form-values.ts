import type { ApplicationStage, CompanyType, HousingAllowance, SenderKind, SourceSite } from "@/config/options";
import { formatDateInput } from "@/lib/format";
import type { PostingView } from "@/lib/posting-view";

export type PostingFormValues = {
  id?: string;
  companyName: string;
  position: string;
  postingUrl: string;
  sourceSite: SourceSite | "";
  salaryMinMan: string;
  salaryMaxMan: string;
  remoteDays: string;
  companyType: CompanyType | "";
  housingAllowance: HousingAllowance | "";
  location: string;
  techStack: string;
  notes: string;
  stage: ApplicationStage;
};

export const emptyPostingForm: PostingFormValues = {
  companyName: "",
  position: "",
  postingUrl: "",
  sourceSite: "",
  salaryMinMan: "",
  salaryMaxMan: "",
  remoteDays: "",
  companyType: "",
  housingAllowance: "UNKNOWN",
  location: "",
  techStack: "",
  notes: "",
  stage: "INTEREST",
};

export function postingToFormValues(posting: PostingView): PostingFormValues {
  return {
    id: posting.id,
    companyName: posting.companyName,
    position: posting.position,
    postingUrl: posting.postingUrl ?? "",
    sourceSite: posting.sourceSite,
    salaryMinMan: posting.salaryMinMan == null ? "" : String(posting.salaryMinMan),
    salaryMaxMan: posting.salaryMaxMan == null ? "" : String(posting.salaryMaxMan),
    remoteDays: posting.remoteDays == null ? "" : String(posting.remoteDays),
    companyType: posting.companyType,
    housingAllowance: posting.housingAllowance,
    location: posting.location ?? "",
    techStack: posting.techStack ?? "",
    notes: posting.notes ?? "",
    stage: posting.stage,
  };
}

export type ScoutFormValues = {
  id?: string;
  sourceSite: SourceSite | "";
  senderName: string;
  senderKind: SenderKind | "";
  postingId: string;
  companyLabel: string;
  receivedAt: string;
  summary: string;
  replied: boolean;
  repliedAt: string;
};

export const emptyScoutForm: ScoutFormValues = {
  sourceSite: "",
  senderName: "",
  senderKind: "",
  postingId: "",
  companyLabel: "",
  receivedAt: "",
  summary: "",
  replied: false,
  repliedAt: "",
};

export function scoutToFormValues(scout: {
  id: string;
  sourceSite: SourceSite;
  senderName: string;
  senderKind: SenderKind;
  postingId: string | null;
  companyLabel: string | null;
  receivedAt: Date;
  summary: string;
  replied: boolean;
  repliedAt: Date | null;
}): ScoutFormValues {
  return {
    id: scout.id,
    sourceSite: scout.sourceSite,
    senderName: scout.senderName,
    senderKind: scout.senderKind,
    postingId: scout.postingId ?? "",
    companyLabel: scout.companyLabel ?? "",
    receivedAt: formatDateInput(scout.receivedAt),
    summary: scout.summary,
    replied: scout.replied,
    repliedAt: scout.repliedAt ? formatDateInput(scout.repliedAt) : "",
  };
}
