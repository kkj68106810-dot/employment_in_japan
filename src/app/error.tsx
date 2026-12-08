"use client";

import { primaryButtonClass } from "@/components/classes";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-2xl border border-line bg-paper-2 p-6">
      <h1 className="text-lg font-semibold">화면을 불러오지 못했습니다</h1>
      <p className="mt-2 text-sm text-ink-soft">잠시 뒤 다시 시도해 주세요.</p>
      <button type="button" onClick={reset} className={`${primaryButtonClass} mt-4`}>
        다시 시도
      </button>
    </div>
  );
}
