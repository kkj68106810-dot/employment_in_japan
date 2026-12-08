"use client";

import { useRef } from "react";
import { deletePosting } from "@/lib/actions";
import { buttonClass } from "@/components/ui/button";

export function DeletePosting({ id, label }: { id: string; label: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const action = deletePosting.bind(null, id);

  return (
    <>
      <button type="button" className={buttonClass("danger", "sm")} onClick={() => dialogRef.current?.showModal()}>
        삭제
      </button>
      <dialog ref={dialogRef} className="w-[min(420px,calc(100vw-2rem))]">
        <form action={action} className="space-y-4 p-5">
          <h2 className="text-base font-medium">공고를 삭제할까요?</h2>
          <p className="text-sm leading-6 text-muted">{label} 공고와 단계 기록이 삭제됩니다. 다른 공고가 없는 회사도 함께 지워집니다.</p>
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
