"use client";

import { useState } from "react";
import { useActionState } from "react";
import { saveScout } from "@/app/actions/scouts";
import { SENDER_KINDS, SOURCE_SITES, senderKindLabel, sourceSiteLabel } from "@/config/options";
import { scoutRules } from "@/config/scout";
import { primaryButtonClass } from "@/components/classes";
import { SelectField, TextAreaField, TextField } from "@/components/fields";
import type { ScoutFormValues } from "@/lib/form-values";
import { isScoutStale } from "@/lib/scout-rules";
import { parseTokyoDate } from "@/lib/validation";

type PostingOption = {
  id: string;
  companyName: string;
  position: string;
};

function staleFromForm(formData: FormData, now: Date): boolean {
  const receivedAt = parseTokyoDate(String(formData.get("receivedAt") ?? ""));
  const replied = formData.get("replied") === "on";
  if (!receivedAt) return false;
  return isScoutStale({ replied, receivedAt }, now);
}

export function ScoutForm({
  values,
  postings,
  nowIso,
}: {
  values: ScoutFormValues;
  postings: PostingOption[];
  nowIso: string;
}) {
  const [state, action, pending] = useActionState(saveScout, null);
  const now = new Date(nowIso);
  const [stale, setStale] = useState(() => {
    const data = new FormData();
    data.set("receivedAt", values.receivedAt);
    if (values.replied) data.set("replied", "on");
    return staleFromForm(data, now);
  });
  const errors = state?.fieldErrors ?? {};

  return (
    <form
      action={action}
      className="mx-auto max-w-2xl space-y-4"
      onInput={(event) => setStale(staleFromForm(new FormData(event.currentTarget), now))}
    >
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      {state?.message ? (
        <p className="rounded-xl bg-seal-soft px-3 py-2 text-sm text-seal" role="alert">
          {state.message}
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="출처" name="sourceSite" required defaultValue={values.sourceSite} error={errors.sourceSite}>
          <option value="">선택</option>
          {SOURCE_SITES.map((site) => (
            <option key={site} value={site}>
              {sourceSiteLabel[site]}
            </option>
          ))}
        </SelectField>
        <SelectField label="구분" name="senderKind" required defaultValue={values.senderKind} error={errors.senderKind}>
          <option value="">선택</option>
          {SENDER_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {senderKindLabel[kind]}
            </option>
          ))}
        </SelectField>
      </div>
      <TextField
        label="보낸 사람"
        name="senderName"
        required
        maxLength={120}
        defaultValue={values.senderName}
        error={errors.senderName}
        hint="리크루터, 에이전트, 또는 회사 담당자 이름"
      />
      <SelectField
        label="연결 공고"
        name="postingId"
        defaultValue={values.postingId}
        error={errors.postingId}
        hint="아직 공고 카드가 없으면 비워 두세요"
      >
        <option value="">연결 안 함</option>
        {postings.map((posting) => (
          <option key={posting.id} value={posting.id}>
            {posting.companyName} · {posting.position}
          </option>
        ))}
      </SelectField>
      <TextField
        label="회사 이름 (연결 없을 때)"
        name="companyLabel"
        defaultValue={values.companyLabel}
        error={errors.companyLabel}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="받은 날"
          name="receivedAt"
          type="date"
          required
          defaultValue={values.receivedAt}
          error={errors.receivedAt}
        />
        <TextField
          label="답장한 날"
          name="repliedAt"
          type="date"
          defaultValue={values.repliedAt}
          error={errors.repliedAt}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="replied" defaultChecked={values.replied} className="size-4 accent-seal" />
        답장함
      </label>
      {errors.replied ? <p className="text-sm text-seal">{errors.replied}</p> : null}
      {stale ? (
        <p className="rounded-xl bg-seal-soft px-3 py-2 text-sm text-seal">
          이대로 저장하면 {scoutRules.staleAfterDays}일이 넘은 미회신으로 표시됩니다.
        </p>
      ) : null}
      <TextAreaField
        label="메시지 요약"
        name="summary"
        required
        rows={5}
        defaultValue={values.summary}
        error={errors.summary}
      />
      <button type="submit" className={primaryButtonClass} disabled={pending}>
        {pending ? "저장 중…" : "저장"}
      </button>
    </form>
  );
}
