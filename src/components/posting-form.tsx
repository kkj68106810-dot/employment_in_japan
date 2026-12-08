"use client";

import { useState } from "react";
import { useActionState } from "react";
import { savePosting } from "@/app/actions/postings";
import {
  APPLICATION_STAGES,
  COMPANY_TYPES,
  HOUSING_ALLOWANCES,
  SOURCE_SITES,
  companyTypeLabel,
  housingAllowanceLabel,
  isOneOf,
  sourceSiteLabel,
  stageLabel,
} from "@/config/options";
import { primaryButtonClass } from "@/components/classes";
import { SelectField, TextAreaField, TextField } from "@/components/fields";
import { FitBreakdown } from "@/components/fit-breakdown";
import type { PostingFormValues } from "@/lib/form-values";
import { scorePosting, type FitInput } from "@/lib/fit-score";

const initialState = null;

function looseInt(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value.trim())) return null;
  return Number(value);
}

function previewInput(formData: FormData): FitInput {
  const companyType = formData.get("companyType");
  const housing = formData.get("housingAllowance");
  const location = formData.get("location");
  return {
    salaryMinMan: looseInt(formData.get("salaryMinMan")),
    salaryMaxMan: looseInt(formData.get("salaryMaxMan")),
    remoteDays: looseInt(formData.get("remoteDays")),
    companyType: typeof companyType === "string" && isOneOf(COMPANY_TYPES, companyType) ? companyType : null,
    housingAllowance: typeof housing === "string" && isOneOf(HOUSING_ALLOWANCES, housing) ? housing : "UNKNOWN",
    location: typeof location === "string" ? location : "",
  };
}

function previewFromValues(values: PostingFormValues): FitInput {
  const data = new FormData();
  data.set("salaryMinMan", values.salaryMinMan);
  data.set("salaryMaxMan", values.salaryMaxMan);
  data.set("remoteDays", values.remoteDays);
  data.set("companyType", values.companyType);
  data.set("housingAllowance", values.housingAllowance);
  data.set("location", values.location);
  return previewInput(data);
}

export function PostingForm({ values }: { values: PostingFormValues }) {
  const [state, action, pending] = useActionState(savePosting, initialState);
  const [preview, setPreview] = useState(() => scorePosting(previewFromValues(values)));
  const errors = state?.fieldErrors ?? {};

  return (
    <form
      action={action}
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
      onInput={(event) => setPreview(scorePosting(previewInput(new FormData(event.currentTarget))))}
    >
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <div className="space-y-4">
        {state?.message ? (
          <p className="rounded-xl bg-seal-soft px-3 py-2 text-sm text-seal" role="alert">
            {state.message}
          </p>
        ) : null}
        <TextField
          label="회사명 (영문)"
          name="companyName"
          required
          maxLength={120}
          defaultValue={values.companyName}
          error={errors.companyName}
          autoComplete="organization"
        />
        <TextField
          label="포지션"
          name="position"
          required
          maxLength={120}
          defaultValue={values.position}
          error={errors.position}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="출처" name="sourceSite" required defaultValue={values.sourceSite} error={errors.sourceSite}>
            <option value="">선택</option>
            {SOURCE_SITES.map((site) => (
              <option key={site} value={site}>
                {sourceSiteLabel[site]}
              </option>
            ))}
          </SelectField>
          <TextField
            label="공고 URL"
            name="postingUrl"
            type="url"
            inputMode="url"
            defaultValue={values.postingUrl}
            error={errors.postingUrl}
            placeholder="https://"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            label="연봉 하한 (万円)"
            name="salaryMinMan"
            inputMode="numeric"
            defaultValue={values.salaryMinMan}
            error={errors.salaryMinMan}
            hint="비워 두면 미기재"
          />
          <TextField
            label="연봉 상한 (万円)"
            name="salaryMaxMan"
            inputMode="numeric"
            defaultValue={values.salaryMaxMan}
            error={errors.salaryMaxMan}
            hint="상한이 500 이상이면 충족"
          />
          <SelectField
            label="원격 (주)"
            name="remoteDays"
            defaultValue={values.remoteDays}
            error={errors.remoteDays}
            hint="기준은 주 3–4일"
          >
            <option value="">미기재</option>
            {["0", "1", "2", "3", "4", "5"].map((day) => (
              <option key={day} value={day}>
                {day === "0" ? "없음" : `주 ${day}일`}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="회사 유형"
            name="companyType"
            required
            defaultValue={values.companyType}
            error={errors.companyType}
            hint="自社開発를 선호하고 SES는 감점"
          >
            <option value="">선택</option>
            {COMPANY_TYPES.map((type) => (
              <option key={type} value={type}>
                {companyTypeLabel[type]}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="住宅手当"
            name="housingAllowance"
            required
            defaultValue={values.housingAllowance}
            error={errors.housingAllowance}
          >
            {HOUSING_ALLOWANCES.map((value) => (
              <option key={value} value={value}>
                {housingAllowanceLabel[value]}
              </option>
            ))}
          </SelectField>
        </div>
        <TextField
          label="근무지"
          name="location"
          defaultValue={values.location}
          error={errors.location}
          hint="Tokyo, 도쿄, 東京 이 들어가면 도쿄로 봅니다"
        />
        <TextField
          label="기술 스택"
          name="techStack"
          defaultValue={values.techStack}
          error={errors.techStack}
          hint="예: Spring Boot, Next.js, AWS"
        />
        <SelectField label="단계" name="stage" required defaultValue={values.stage} error={errors.stage}>
          {APPLICATION_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {stageLabel[stage]}
            </option>
          ))}
        </SelectField>
        <TextAreaField label="메모" name="notes" rows={4} defaultValue={values.notes} error={errors.notes} />
        <div className="lg:hidden">
          <FitBreakdown score={preview} />
        </div>
        <button type="submit" className={primaryButtonClass} disabled={pending}>
          {pending ? "저장 중…" : `저장 · ${preview.total}점`}
        </button>
      </div>
      <aside className="hidden lg:block">
        <div className="sticky top-4 rounded-2xl border border-line bg-paper-2 p-4 shadow-sm">
          <FitBreakdown score={preview} />
        </div>
      </aside>
    </form>
  );
}
