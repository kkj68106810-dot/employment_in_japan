"use client";

import { useRef } from "react";
import { deleteScout } from "@/lib/actions";
import { buttonClass } from "@/components/ui/button";

export function DeleteScout({ id }: { id: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const action = deleteScout.bind(null, id);

  return (
    <>
      <button type="button" className={buttonClass("danger", "sm")} onClick={() => dialogRef.current?.showModal()}>
        삭제
      </button>
      <dialog ref={dialogRef} className="w-[min(420px,calc(100vw-2rem))]">
        <form action={action} className="space-y-4 p-5">
          <h2 className="text-base font-medium">스카우트 기록을 삭제할까요?</h2>
          <p className="text-sm leading-6 text-muted">이 기록만 지워집니다. 연결된 회사와 공고는 남습니다.</p>
          <div className="flex justify-end gap-2">
            <button type="button" className={buttonClass("ghost")} onClick={() => dialogRef.current?.close()}>
              취소
            </button>
            <button type="submit" className={buttonClass("danger")}>
              삭제
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
