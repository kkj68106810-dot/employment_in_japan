"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">화면을 불러오지 못했습니다</h1>
      <p className="mt-2 text-sm text-muted">잠시 뒤 다시 시도해 주세요.</p>
      <Button className="mt-6" onClick={reset}>
        다시 시도
      </Button>
    </div>
  );
}
