import type { Company, Posting, StageEvent } from "@prisma/client";
import { scoreFit } from "@/lib/fit-score";
import { formatDate, splitTech } from "@/lib/format";
import type { PostingCard, PostingDetail, StageHistoryItem } from "@/lib/types";

type PostingWithCompany = Posting & { company: Company };

export function toPostingCard(posting: PostingWithCompany): PostingCard {
  return {
    id: posting.id,
    companyId: posting.companyId,
    companyName: posting.company.name,
    position: posting.position,
    url: posting.url,
    source: posting.source,
    salaryMin: posting.salaryMin,
    salaryMax: posting.salaryMax,
    remoteDays: posting.remoteDays,
    companyType: posting.company.companyType,
    housingAllowance: posting.company.housingAllowance,
    location: posting.company.location,
    techStack: splitTech(posting.techStack),
    notes: posting.notes,
    stage: posting.stage,
    updatedAt: posting.updatedAt.toISOString(),
    fit: scoreFit({
      salaryMin: posting.salaryMin,
      salaryMax: posting.salaryMax,
      remoteDays: posting.remoteDays,
      companyType: posting.company.companyType,
      housingAllowance: posting.company.housingAllowance,
      location: posting.company.location,
    }),
  };
}

export function toHistory(events: StageEvent[]): StageHistoryItem[] {
  return events.map((event) => ({
    id: event.id,
    fromStage: event.fromStage,
    toStage: event.toStage,
    label: formatDate(event.createdAt),
  }));
}

export function toPostingDetail(
  posting: PostingWithCompany & { stageEvents: StageEvent[] },
  sharedPostingCount: number,
): PostingDetail {
  return {
    ...toPostingCard(posting),
    createdLabel: formatDate(posting.createdAt),
    sharedPostingCount,
    history: toHistory(posting.stageEvents),
  };
}
