"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialActionState } from "@/lib/action-state";
import { COMPANY_TYPES, HOUSING_OPTIONS, SOURCES, STAGES } from "@/lib/constants";
import { controlClass } from "@/lib/styles";
import { Button } from "@/components/ui/button";

type Initial = {
  companyName?: string;
  position?: string;
  url?: string;
  source?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  remoteDays?: number | null;
  companyType?: string;
  housingAllowance?: string;
  location?: string;
  techStack?: string;
  notes?: string;
  stage?: string;
};

function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1.5 text-sm ${className ?? ""}`}>
      <span className="text-muted">{label}</span>
      {children}
      {error ? <span className="block text-xs text-rose-700 dark:text-rose-200">{error}</span> : null}
      {!error && hint ? <span className="block text-xs text-faint">{hint}</span> : null}
    </label>
  );
}

export function PostingForm({
  action,
  initial,
  sharedPostingCount = 1,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: Initial;
  sharedPostingCount?: number;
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
      {sharedPostingCount > 1 ? (
        <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-950 dark:text-amber-100">
          회사 유형, 근무지, 주택수당은 이 회사의 공고 {sharedPostingCount}건에 함께 적용됩니다.
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field className="sm:col-span-2" label="회사명 (영문)" error={errors.companyName} hint="같은 이름이면 기존 회사에 연결됩니다.">
          <input name="companyName" required defaultValue={initial?.companyName ?? ""} className={controlClass} placeholder="Example Cloud" autoComplete="organization" />
        </Field>
        <Field className="sm:col-span-2" label="포지션" error={errors.position}>
          <input name="position" required defaultValue={initial?.position ?? ""} className={controlClass} placeholder="Backend Engineer" />
        </Field>
        <Field className="sm:col-span-2" label="공고 URL" error={errors.url}>
          <input name="url" defaultValue={initial?.url ?? ""} className={controlClass} placeholder="https://" inputMode="url" />
        </Field>
        <Field label="출처" error={errors.source}>
          <select name="source" defaultValue={initial?.source ?? "FINDY"} className={controlClass}>
            {SOURCES.map((source) => (
              <option key={source.id} value={source.id}>
                {source.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="단계" error={errors.stage}>
          <select name="stage" defaultValue={initial?.stage ?? "INTEREST"} className={controlClass}>
            {STAGES.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="연봉 하한 (万円)" error={errors.salaryMin}>
          <input name="salaryMin" defaultValue={initial?.salaryMin ?? ""} className={controlClass} inputMode="numeric" placeholder="500" />
        </Field>
        <Field label="연봉 상한 (万円)" error={errors.salaryMax}>
          <input name="salaryMax" defaultValue={initial?.salaryMax ?? ""} className={controlClass} inputMode="numeric" placeholder="700" />
        </Field>
        <Field label="주간 리모트" error={errors.remoteDays}>
          <select name="remoteDays" defaultValue={initial?.remoteDays ?? ""} className={controlClass}>
            <option value="">미정</option>
            {[0, 1, 2, 3, 4, 5].map((day) => (
              <option key={day} value={day}>
                {day === 0 ? "없음" : `주 ${day}일`}
              </option>
            ))}
          </select>
        </Field>
        <Field label="회사 유형" error={errors.companyType}>
          <select name="companyType" defaultValue={initial?.companyType ?? "INHOUSE"} className={controlClass}>
            {COMPANY_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="주택수당" error={errors.housingAllowance}>
          <select name="housingAllowance" defaultValue={initial?.housingAllowance ?? "UNKNOWN"} className={controlClass}>
            {HOUSING_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="근무지" error={errors.location} hint="도쿄, 渋谷, フルリモート처럼 적어도 됩니다.">
          <input name="location" defaultValue={initial?.location ?? ""} className={controlClass} placeholder="東京都渋谷区" />
        </Field>
        <Field className="sm:col-span-2" label="기술 스택" hint="쉼표로 구분합니다.">
          <input name="techStack" defaultValue={initial?.techStack ?? ""} className={controlClass} placeholder="TypeScript, Spring Boot, AWS" />
        </Field>
        <Field className="sm:col-span-2" label="메모" error={errors.notes}>
          <textarea name="notes" defaultValue={initial?.notes ?? ""} rows={4} className={`${controlClass} h-auto py-2`} />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
