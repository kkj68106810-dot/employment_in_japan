"use server";

import { Prisma } from "@prisma/client";
import { unstable_rethrow } from "next/navigation";
import { redirect } from "next/navigation";
import { isApplicationStage } from "@/config/options";
import type { ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import { isDatabaseUnavailable, prisma } from "@/lib/prisma";
import { parsePostingForm, readString, type PostingDraft } from "@/lib/validation";
import { revalidateJobPaths } from "@/server/revalidate";

function toPrismaData(data: PostingDraft) {
  return {
    companyName: data.companyName,
    position: data.position,
    postingUrl: data.postingUrl,
    sourceSite: data.sourceSite,
    salaryMinMan: data.salaryMinMan,
    salaryMaxMan: data.salaryMaxMan,
    remoteDays: data.remoteDays,
    companyType: data.companyType,
    housingAllowance: data.housingAllowance,
    location: data.location,
    techStack: data.techStack,
    notes: data.notes,
    stage: data.stage,
  };
}

async function persistPosting(id: string, data: PostingDraft): Promise<string | null> {
  if (!id) {
    const created = await prisma.$transaction(async (tx) => {
      const posting = await tx.posting.create({ data: toPrismaData(data) });
      await tx.stageEvent.create({
        data: { postingId: posting.id, fromStage: null, toStage: data.stage },
      });
      return posting;
    });
    return created.id;
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.posting.findUnique({ where: { id } });
    if (!existing) return null;
    await tx.posting.update({ where: { id }, data: toPrismaData(data) });
    if (existing.stage !== data.stage) {
      await tx.stageEvent.create({
        data: { postingId: id, fromStage: existing.stage, toStage: data.stage },
      });
    }
    return id;
  });
}

export async function savePosting(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const parsed = parsePostingForm(formData);
  if (!parsed.ok) return { message: parsed.message, fieldErrors: parsed.fieldErrors };

  const id = readString(formData, "id");
  let savedId: string | null;
  try {
    savedId = await persistPosting(id, parsed.data);
  } catch (error) {
    unstable_rethrow(error);
    if (isDatabaseUnavailable(error)) {
      return {
        message: "데이터베이스에 연결하지 못했습니다. npx prisma migrate dev 를 먼저 실행해 주세요.",
        fieldErrors: {},
      };
    }
    throw error;
  }

  if (!savedId) return { message: "공고를 찾지 못했습니다.", fieldErrors: {} };
  revalidateJobPaths(savedId);
  redirect(`/postings/${savedId}`);
}

export async function movePosting(formData: FormData): Promise<void> {
  await requireUser();
  const id = readString(formData, "id");
  const stage = readString(formData, "stage");
  if (!id || !isApplicationStage(stage)) return;

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.posting.findUnique({ where: { id } });
      if (!existing || existing.stage === stage) return;
      await tx.posting.update({ where: { id }, data: { stage } });
      await tx.stageEvent.create({
        data: { postingId: id, fromStage: existing.stage, toStage: stage },
      });
    });
  } catch (error) {
    unstable_rethrow(error);
    if (isDatabaseUnavailable(error)) return;
    throw error;
  }

  revalidateJobPaths(id);
}

export async function deletePosting(formData: FormData): Promise<void> {
  await requireUser();
  const id = readString(formData, "id");
  if (!id) return;

  try {
    await prisma.posting.delete({ where: { id } });
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      redirect("/postings");
    }
    if (isDatabaseUnavailable(error)) redirect("/postings");
    throw error;
  }

  revalidateJobPaths();
  redirect("/postings");
}
