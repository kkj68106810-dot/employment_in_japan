import type { FitScore } from "@/lib/fit-score";

export type PostingCard = {
  id: string;
  companyId: string;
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
  techStack: string[];
  notes: string;
  stage: string;
  updatedAt: string;
  fit: FitScore;
};

export type StageHistoryItem = {
  id: string;
  fromStage: string | null;
  toStage: string;
  label: string;
};

export type PostingDetail = PostingCard & {
  createdLabel: string;
  sharedPostingCount: number;
  history: StageHistoryItem[];
};

export type ScoutRow = {
  id: string;
  source: string;
  senderName: string;
  senderKind: string;
  companyId: string | null;
  companyName: string | null;
  receivedAt: string;
  receivedLabel: string;
  relativeLabel: string;
  summary: string;
  replied: boolean;
  repliedAt: string;
  repliedLabel: string | null;
  stale: boolean;
};

export type CompanyOption = {
  id: string;
  name: string;
};
