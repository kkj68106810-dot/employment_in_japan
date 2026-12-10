"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { GmailError } from "@/lib/ingest/gmail";
import { importFromGmailAccount, importPastedRaw, type ImportReport } from "@/lib/ingest/run-import";

export type ImportState = {
  error?: string;
  report?: ImportReport;
};

export async function importGmailAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  void formData;
  await requireUser();
  try {
    const report = await importFromGmailAccount();
    revalidatePath("/", "layout");
    return { report };
  } catch (error) {
    return { error: error instanceof GmailError ? error.message : "메일을 가져오지 못했습니다." };
  }
}

export async function importPasteAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  await requireUser();
  const raw = typeof formData.get("raw") === "string" ? String(formData.get("raw")) : "";
  if (!raw.trim()) return { error: "메일 내용을 붙여 넣어 주세요." };
  if (raw.length > 200_000) return { error: "메일이 너무 깁니다. 한 통만 붙여 넣어 주세요." };
  try {
    const report = await importPastedRaw(raw);
    revalidatePath("/", "layout");
    return { report };
  } catch {
    return { error: "메일을 저장하지 못했습니다." };
  }
}
