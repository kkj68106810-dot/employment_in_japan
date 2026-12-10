import type { SenderKindId, SourceId } from "@/lib/constants";

export type ExtractedJob = {
  companyName: string;
  position: string;
  url: string;
  salaryMin: number | null;
  salaryMax: number | null;
  remoteDays: number | null;
  location: string;
  companyType: string;
  housingAllowance: string;
  techStack: string;
  notes: string;
};

export type ParsedNotice = {
  source: SourceId;
  kind: "scout" | "digest";
  senderName: string;
  senderKind: SenderKindId;
  parser: string;
  subject: string;
  receivedAt: Date;
  /** Personal outreach, or a fallback so an unreadable mail is still kept. */
  createScout: boolean;
  jobs: ExtractedJob[];
};
