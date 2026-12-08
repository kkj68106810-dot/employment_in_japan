"use server";

import { Prisma } from "@prisma/client";
import { redirect, unstable_rethrow } from "next/navigation";
import type { ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import { isDatabaseUnavailable, prisma } from "@/lib/prisma";
import { parseScoutForm, readString, type ScoutDraft } from "@/lib/validation";
import { revalidateScoutPaths } from "@/server/revalidate";

function toScoutData(data: ScoutDraft) {
  return {
    sourceSite: data.sourceSite,
    senderName: data.senderName,
    senderKind: data.senderKind,
    postingId: data.postingId,
    companyLabel: data.companyLabel,
    receivedAt: data.receivedAt,
    summary: data.summary,
    replied: data.replied,
    repliedAt: data.replied ? data.repliedAt : null,
  };
}

export async function saveScout(_state: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const parsed = parseScoutForm(formData);
  if (!parsed.ok) return { message: parsed.message, fieldErrors: parsed.fieldErrors };

  const id = readString(formData, "id");
  let savedId = id;

  try {
    if (parsed.data.postingId) {
      const posting = await prisma.posting.findUnique({
        where: { id: parsed.data.postingId },
        select: { id: true },
      });
      if (!posting) {
        return {
          message: "연결한 공고를 찾지 못했습니다.",
          fieldErrors: { postingId: "목록에 없는 공고입니다." },
        };
      }
    }

    if (!id) {
      const created = await prisma.scout.create({ data: toScoutData(parsed.data) });
      savedId = created.id;
    } else {
      const existing = await prisma.scout.findUnique({ where: { id }, select: { id: true } });
      if (!existing) return { message: "스카우트를 찾지 못했습니다.", fieldErrors: {} };
      await prisma.scout.update({ where: { id }, data: toScoutData(parsed.data) });
    }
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

  revalidateScoutPaths(savedId);
  redirect(`/scouts/${savedId}`);
}

export async function deleteScout(formData: FormData): Promise<void> {
  await requireUser();
  const id = readString(formData, "id");
  if (!id) return;

  try {
    await prisma.scout.delete({ where: { id } });
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      redirect("/scouts");
    }
    if (isDatabaseUnavailable(error)) redirect("/scouts");
    throw error;
  }

  revalidateScoutPaths();
  redirect("/scouts");
}
