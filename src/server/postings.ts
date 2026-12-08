import "server-only";
import type { Posting } from "@prisma/client";
import { scorePosting } from "@/lib/fit-score";
import type { PostingView } from "@/lib/posting-view";
import { prisma } from "@/lib/prisma";

export function toPostingView(row: Posting): PostingView {
  return {
    id: row.id,
    companyName: row.companyName,
    position: row.position,
    postingUrl: row.postingUrl,
    sourceSite: row.sourceSite,
    salaryMinMan: row.salaryMinMan,
    salaryMaxMan: row.salaryMaxMan,
    remoteDays: row.remoteDays,
    companyType: row.companyType,
    housingAllowance: row.housingAllowance,
    location: row.location,
    techStack: row.techStack,
    notes: row.notes,
    stage: row.stage,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    fit: scorePosting({
      salaryMinMan: row.salaryMinMan,
      salaryMaxMan: row.salaryMaxMan,
      remoteDays: row.remoteDays,
      companyType: row.companyType,
      housingAllowance: row.housingAllowance,
      location: row.location,
    }),
  };
}

export async function listPostingViews(): Promise<PostingView[]> {
  const rows = await prisma.posting.findMany({ orderBy: { updatedAt: "desc" } });
  return rows.map(toPostingView);
}

export async function getPostingDetail(id: string) {
  return prisma.posting.findUnique({
    where: { id },
    include: {
      stageEvents: { orderBy: { changedAt: "desc" } },
      scouts: { orderBy: { receivedAt: "desc" } },
    },
  });
}

export async function listRecentStageEvents(take = 8) {
  return prisma.stageEvent.findMany({
    orderBy: { changedAt: "desc" },
    take,
    include: {
      posting: { select: { id: true, companyName: true, position: true } },
    },
  });
}
