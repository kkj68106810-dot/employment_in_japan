"use server";

import { requireUser } from "@/lib/auth";
import { fetchPublicHtml } from "@/lib/extract/fetch-page";
import { GuardError } from "@/lib/extract/guard";
import { extractJobPage, extractJobText, type PageExtraction } from "@/lib/extract/job-page";

export type PreviewState =
  | { ok: true; extraction: PageExtraction }
  | { ok: false; error: string; loginWall: boolean };

function useful(extraction: PageExtraction): boolean {
  const patch = extraction.patch;
  return Boolean(
    patch.companyName ||
      patch.position ||
      extraction.salaryKnown ||
      extraction.remoteKnown ||
      patch.location ||
      patch.companyType ||
      (patch.housingAllowance && patch.housingAllowance !== "UNKNOWN"),
  );
}

export async function previewPostingFromUrl(url: string): Promise<PreviewState> {
  await requireUser();
  const trimmed = url.trim();
  if (!trimmed) return { ok: false, error: "공고 주소를 붙여 넣어 주세요.", loginWall: false };
  if (trimmed.length > 500) return { ok: false, error: "주소가 너무 깁니다.", loginWall: false };
  try {
    const page = await fetchPublicHtml(trimmed);
    const extraction = extractJobPage(page.html, page.url);
    if (extraction.loginWall) {
      return {
        ok: false,
        loginWall: true,
        error: "이 페이지는 로그인 뒤에 있습니다. 화면의 글을 붙여 넣으면 같은 방식으로 채웁니다.",
      };
    }
    if (!useful(extraction)) {
      return { ok: false, loginWall: false, error: "공고 항목을 찾지 못했습니다. 페이지 글을 붙여 넣어 주세요." };
    }
    extraction.patch.url = page.url;
    return { ok: true, extraction };
  } catch (error) {
    if (error instanceof GuardError) return { ok: false, error: error.message, loginWall: error.loginWall };
    return { ok: false, error: "페이지를 가져오지 못했습니다.", loginWall: false };
  }
}

export async function previewPostingFromText(text: string, url?: string): Promise<PreviewState> {
  await requireUser();
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: "페이지 글을 붙여 넣어 주세요.", loginWall: false };
  if (trimmed.length > 100_000) return { ok: false, error: "붙여넣은 글이 너무 깁니다.", loginWall: false };
  const extraction = extractJobText(trimmed, url?.trim() ?? "");
  if (!useful(extraction)) {
    return { ok: false, loginWall: false, error: "회사, 포지션, 연봉 중 읽을 수 있는 항목이 없습니다." };
  }
  return { ok: true, extraction };
}
