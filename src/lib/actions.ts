"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isStage } from "@/lib/constants";
import { toDateInput } from "@/lib/format";
import type { ActionState } from "@/lib/action-state";
import { parsePostingForm, parseScoutForm, type PostingInput } from "@/lib/validators";

function refresh() {
  revalidatePath("/", "layout");
}

function companyKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

async function saveCompany(input: PostingInput, currentCompanyId?: string) {
  const nameKey = companyKey(input.companyName);
  const data = {
    name: input.companyName,
    nameKey,
    companyType: input.companyType,
    location: input.location,
    housingAllowance: input.housingAllowance,
  };
  const existing = await prisma.company.findUnique({ where: { nameKey } });

  if (existing && (!currentCompanyId || existing.id === currentCompanyId)) {
    return prisma.company.update({ where: { id: existing.id }, data });
  }
  if (existing) {
    return prisma.company.update({
      where: { id: existing.id },
      data: {
        companyType: input.companyType,
        location: input.location,
        housingAllowance: input.housingAllowance,
      },
    });
  }
  if (currentCompanyId) {
    const siblings = await prisma.posting.count({ where: { companyId: currentCompanyId } });
    if (siblings <= 1) {
      return prisma.company.update({ where: { id: currentCompanyId }, data });
    }
  }
  return prisma.company.create({ data });
}

async function deleteCompanyIfOrphan(id: string) {
  const [postings, scouts] = await Promise.all([
    prisma.posting.count({ where: { companyId: id } }),
    prisma.scout.count({ where: { companyId: id } }),
  ]);
  if (postings === 0 && scouts === 0) {
    await prisma.company.delete({ where: { id } });
  }
}

export async function createPosting(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const parsed = parsePostingForm(formData);
  if (!parsed.ok) return { error: parsed.error, fieldErrors: parsed.fieldErrors };

  let id = "";
  try {
    const company = await saveCompany(parsed.data);
    const posting = await prisma.posting.create({
      data: {
        companyId: company.id,
        position: parsed.data.position,
        url: parsed.data.url,
        source: parsed.data.source,
        salaryMin: parsed.data.salaryMin,
        salaryMax: parsed.data.salaryMax,
        remoteDays: parsed.data.remoteDays,
        techStack: parsed.data.techStack,
        notes: parsed.data.notes,
        stage: parsed.data.stage,
        stageEvents: {
          create: { fromStage: null, toStage: parsed.data.stage },
        },
      },
    });
    id = posting.id;
  } catch {
    return { error: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  redirect(`/postings/${id}`);
}

export async function quickCreatePosting(_prev: ActionState, formData: FormData): Promise<ActionState> {
  formData.set("companyType", "OTHER");
  formData.set("housingAllowance", "UNKNOWN");
  formData.set("stage", "INTEREST");
  return createPosting(_prev, formData);
}

export async function updatePosting(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const parsed = parsePostingForm(formData);
  if (!parsed.ok) return { error: parsed.error, fieldErrors: parsed.fieldErrors };

  try {
    const current = await prisma.posting.findUnique({ where: { id } });
    if (!current) return { error: "공고를 찾을 수 없습니다." };
    const company = await saveCompany(parsed.data, current.companyId);
    await prisma.$transaction(async (tx) => {
      await tx.posting.update({
        where: { id },
        data: {
          companyId: company.id,
          position: parsed.data.position,
          url: parsed.data.url,
          source: parsed.data.source,
          salaryMin: parsed.data.salaryMin,
          salaryMax: parsed.data.salaryMax,
          remoteDays: parsed.data.remoteDays,
          techStack: parsed.data.techStack,
          notes: parsed.data.notes,
          stage: parsed.data.stage,
        },
      });
      if (current.stage !== parsed.data.stage) {
        await tx.stageEvent.create({
          data: { postingId: id, fromStage: current.stage, toStage: parsed.data.stage },
        });
      }
    });
    if (company.id !== current.companyId) await deleteCompanyIfOrphan(current.companyId);
  } catch {
    return { error: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  redirect(`/postings/${id}`);
}

export async function deletePosting(id: string): Promise<void> {
  await requireUser();
  const posting = await prisma.posting.findUnique({ where: { id } });
  if (!posting) redirect("/postings");
  await prisma.posting.delete({ where: { id } });
  await deleteCompanyIfOrphan(posting.companyId);
  refresh();
  redirect("/postings");
}

export async function movePosting(id: string, toStage: string): Promise<void> {
  await requireUser();
  if (!isStage(toStage)) throw new Error("알 수 없는 단계입니다.");
  const posting = await prisma.posting.findUnique({ where: { id } });
  if (!posting) throw new Error("공고를 찾을 수 없습니다.");
  if (posting.stage === toStage) return;
  await prisma.$transaction([
    prisma.posting.update({ where: { id }, data: { stage: toStage } }),
    prisma.stageEvent.create({ data: { postingId: id, fromStage: posting.stage, toStage } }),
  ]);
  refresh();
}

export async function createScout(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const today = new Date(`${toDateInput(new Date())}T12:00:00.000Z`);
  const parsed = parseScoutForm(formData, today);
  if (!parsed.ok) return { error: parsed.error, fieldErrors: parsed.fieldErrors };

  let id = "";
  try {
    if (parsed.data.companyId) {
      const company = await prisma.company.findUnique({ where: { id: parsed.data.companyId } });
      if (!company) return { error: "연결할 회사를 찾을 수 없습니다.", fieldErrors: { companyId: "회사를 다시 선택해 주세요." } };
    }
    const scout = await prisma.scout.create({ data: parsed.data });
    id = scout.id;
  } catch {
    return { error: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  redirect(`/scouts/${id}`);
}

export async function updateScout(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const today = new Date(`${toDateInput(new Date())}T12:00:00.000Z`);
  const parsed = parseScoutForm(formData, today);
  if (!parsed.ok) return { error: parsed.error, fieldErrors: parsed.fieldErrors };

  try {
    const current = await prisma.scout.findUnique({ where: { id } });
    if (!current) return { error: "스카우트를 찾을 수 없습니다." };
    if (parsed.data.companyId) {
      const company = await prisma.company.findUnique({ where: { id: parsed.data.companyId } });
      if (!company) return { error: "연결할 회사를 찾을 수 없습니다.", fieldErrors: { companyId: "회사를 다시 선택해 주세요." } };
    }
    await prisma.scout.update({ where: { id }, data: parsed.data });
  } catch {
    return { error: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  redirect(`/scouts/${id}`);
}

export async function deleteScout(id: string): Promise<void> {
  await requireUser();
  await prisma.scout.delete({ where: { id } }).catch(() => undefined);
  refresh();
  redirect("/scouts");
}
