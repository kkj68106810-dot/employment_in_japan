import type { ApplicationStage, CompanyType, HousingAllowance, SourceSite } from "@/config/options";
import type { FitScore } from "@/lib/fit-score";

export type PostingView = {
  id: string;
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
  createdAt: string;
  updatedAt: string;
  fit: FitScore;
};
