import "server-only";
import { prisma } from "@/lib/prisma";

const postingChoice = { id: true, companyName: true, position: true } as const;

export async function listScouts() {
  return prisma.scout.findMany({
    orderBy: { receivedAt: "desc" },
    include: { posting: { select: postingChoice } },
  });
}

export async function getScout(id: string) {
  return prisma.scout.findUnique({
    where: { id },
    include: { posting: { select: postingChoice } },
  });
}

export async function listPostingChoices() {
  return prisma.posting.findMany({
    orderBy: [{ companyName: "asc" }, { position: "asc" }],
    select: postingChoice,
  });
}

export type PostingChoice = Awaited<ReturnType<typeof listPostingChoices>>[number];
