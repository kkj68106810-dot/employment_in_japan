"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialActionState } from "@/lib/action-state";
import { SENDER_KINDS, SOURCES } from "@/lib/constants";
import { controlClass } from "@/lib/styles";
import type { CompanyOption } from "@/lib/types";
import { Button } from "@/components/ui/button";

type Initial = {
  source?: string;
  senderName?: string;
  senderKind?: string;
  companyId?: string | null;
  receivedAt?: string;
  summary?: string;
  replied?: boolean;
  repliedAt?: string | null;
};

export function ScoutForm({
  action,
  companies,
  initial,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  companies: CompanyOption[];
  initial?: Initial;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-5 rounded-xl border border-line bg-surface p-4 sm:p-5">
      {state.error ? (
        <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-800 dark:text-rose-100" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="text-muted">출처</span>
          <select name="source" defaultValue={initial?.source ?? "FINDY"} className={controlClass}>
            {SOURCES.map((source) => (
              <option key={source.id} value={source.id}>
                {source.label}
              </option>
            ))}
          </select>
          {errors.source ? <span className="block text-xs text-rose-700 dark:text-rose-200">{errors.source}</span> : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-muted">구분</span>
          <select name="senderKind" defaultValue={initial?.senderKind ?? "RECRUITER"} className={controlClass}>
            {SENDER_KINDS.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.label}
              </option>
            ))}
          </select>
          {errors.senderKind ? <span className="block text-xs text-rose-700 dark:text-rose-200">{errors.senderKind}</span> : null}
        </label>
        <label className="block space-y-1.5 text-sm sm:col-span-2">
          <span className="text-muted">보낸 사람</span>
          <input name="senderName" required defaultValue={initial?.senderName ?? ""} className={controlClass} placeholder="Alex Example" />
          {errors.senderName ? <span className="block text-xs text-rose-700 dark:text-rose-200">{errors.senderName}</span> : null}
        </label>
        <label className="block space-y-1.5 text-sm sm:col-span-2">
          <span className="text-muted">연결 회사</span>
          <select name="companyId" defaultValue={initial?.companyId ?? ""} className={controlClass}>
            <option value="">연결 안 함</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
          {companies.length === 0 ? <span className="block text-xs text-faint">공고를 먼저 등록하면 회사를 고를 수 있습니다.</span> : null}
          {errors.companyId ? <span className="block text-xs text-rose-700 dark:text-rose-200">{errors.companyId}</span> : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-muted">받은 날짜</span>
          <input name="receivedAt" type="date" required defaultValue={initial?.receivedAt ?? ""} className={controlClass} />
          {errors.receivedAt ? <span className="block text-xs text-rose-700 dark:text-rose-200">{errors.receivedAt}</span> : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="text-muted">회신 날짜</span>
          <input name="repliedAt" type="date" defaultValue={initial?.repliedAt ?? ""} className={controlClass} />
          <span className="block text-xs text-faint">회신을 체크하고 날짜를 비우면 오늘로 저장됩니다.</span>
          {errors.repliedAt ? <span className="block text-xs text-rose-700 dark:text-rose-200">{errors.repliedAt}</span> : null}
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input name="replied" type="checkbox" defaultChecked={initial?.replied ?? false} className="size-4 accent-[var(--accent)]" />
          회신함
        </label>
        <label className="block space-y-1.5 text-sm sm:col-span-2">
          <span className="text-muted">메시지 요약</span>
          <textarea name="summary" required defaultValue={initial?.summary ?? ""} rows={5} className={`${controlClass} h-auto py-2`} />
          {errors.summary ? <span className="block text-xs text-rose-700 dark:text-rose-200">{errors.summary}</span> : null}
        </label>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
