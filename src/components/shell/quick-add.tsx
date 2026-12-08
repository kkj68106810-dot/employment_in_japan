"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { quickCreatePosting } from "@/lib/actions";
import { initialActionState } from "@/lib/action-state";
import { SOURCES } from "@/lib/constants";
import { controlClass } from "@/lib/styles";
import { buttonClass } from "@/components/ui/button";

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

export function QuickAdd() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(quickCreatePosting, initialActionState);

  function open() {
    dialogRef.current?.showModal();
    requestAnimationFrame(() => document.getElementById("quick-company")?.focus());
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "/" && !isTypingTarget(event.target)) {
        const search = document.getElementById("list-search");
        if (search instanceof HTMLInputElement) {
          event.preventDefault();
          search.focus();
        }
      }
      if (
        (event.key === "c" || event.key === "C") &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault();
        open();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button type="button" onClick={open} className={buttonClass("primary", "sm")}>
        <Plus className="size-3.5" aria-hidden />
        추가
      </button>
      <dialog ref={dialogRef} aria-labelledby="quick-add-title" className="w-[min(440px,calc(100vw-2rem))]">
        <form action={action} className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="quick-add-title" className="text-base font-medium tracking-tight">
                빠른 추가
              </h2>
              <p className="mt-1 text-sm text-muted">회사와 포지션만 적어도 관심 단계로 들어갑니다.</p>
            </div>
            <kbd className="rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-[10px] text-faint">C</kbd>
          </div>
          {state.error ? (
            <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-800 dark:text-rose-100" role="alert">
              {state.error}
            </p>
          ) : null}
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted">회사명</span>
            <input id="quick-company" name="companyName" required className={controlClass} placeholder="Example Cloud" autoComplete="off" />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted">포지션</span>
            <input name="position" required className={controlClass} placeholder="Backend Engineer" />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted">출처</span>
            <select name="source" defaultValue="FINDY" className={controlClass}>
              {SOURCES.map((source) => (
                <option key={source.id} value={source.id}>
                  {source.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex gap-3 text-xs text-muted">
              <Link href="/postings/new" className="hover:text-ink" onClick={() => dialogRef.current?.close()}>
                자세한 양식
              </Link>
              <Link href="/scouts/new" className="hover:text-ink" onClick={() => dialogRef.current?.close()}>
                스카우트 기록
              </Link>
            </div>
            <div className="flex gap-2">
              <button type="button" className={buttonClass("ghost", "sm")} onClick={() => dialogRef.current?.close()}>
                닫기
              </button>
              <button type="submit" className={buttonClass("primary", "sm")} disabled={pending}>
                {pending ? "저장 중" : "등록"}
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </>
  );
}
