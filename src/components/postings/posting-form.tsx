"use client";

import { useActionState, useMemo, useState } from "react";
import type { ActionState } from "@/lib/action-state";
import { initialActionState } from "@/lib/action-state";
import { COMPANY_TYPES, HOUSING_OPTIONS, SOURCES, STAGES } from "@/lib/constants";
import type { PageExtraction } from "@/lib/extract/job-page";
import { fitHeadline, scoreFit } from "@/lib/fit-score";
import { controlClass, scoreTone } from "@/lib/styles";
import { previewPostingFromText, previewPostingFromUrl } from "@/lib/preview-actions";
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

type Values = {
  companyName: string;
  position: string;
  url: string;
  source: string;
  salaryMin: string;
  salaryMax: string;
  remoteDays: string;
  companyType: string;
  housingAllowance: string;
  location: string;
  techStack: string;
  notes: string;
  stage: string;
};

function toValues(initial?: Initial): Values {
  return {
    companyName: initial?.companyName ?? "",
    position: initial?.position ?? "",
    url: initial?.url ?? "",
    source: initial?.source ?? "FINDY",
    salaryMin: initial?.salaryMin == null ? "" : String(initial.salaryMin),
    salaryMax: initial?.salaryMax == null ? "" : String(initial.salaryMax),
    remoteDays: initial?.remoteDays == null ? "" : String(initial.remoteDays),
    companyType: initial?.companyType ?? "INHOUSE",
    housingAllowance: initial?.housingAllowance ?? "UNKNOWN",
    location: initial?.location ?? "",
    techStack: initial?.techStack ?? "",
    notes: initial?.notes ?? "",
    stage: initial?.stage ?? "INTEREST",
  };
}

function applyExtraction(extraction: PageExtraction, current: Values): Values {
  const next = { ...current };
  const patch = extraction.patch;
  if (patch.companyName) next.companyName = patch.companyName;
  if (patch.position) next.position = patch.position;
  if (patch.url) next.url = patch.url;
  if (patch.source) next.source = patch.source;
  if (extraction.salaryKnown) {
    next.salaryMin = patch.salaryMin == null ? "" : String(patch.salaryMin);
    next.salaryMax = patch.salaryMax == null ? "" : String(patch.salaryMax);
  }
  next.remoteDays = extraction.remoteKnown && patch.remoteDays != null ? String(patch.remoteDays) : "";
  next.companyType = patch.companyType || "OTHER";
  next.housingAllowance = patch.housingAllowance && patch.housingAllowance !== "UNKNOWN" ? patch.housingAllowance : "UNKNOWN";
  if (patch.location) next.location = patch.location;
  if (patch.techStack) next.techStack = patch.techStack;
  if (patch.notes && !next.notes.includes(patch.notes)) {
    next.notes = next.notes ? `${next.notes}\n${patch.notes}` : patch.notes;
  }
  return next;
}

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
  autofill = false,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: Initial;
  sharedPostingCount?: number;
  submitLabel: string;
  autofill?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const [values, setValues] = useState<Values>(() => toValues(initial));
  const [pageText, setPageText] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [busy, setBusy] = useState<"url" | "text" | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [filled, setFilled] = useState(false);
  const errors = state.fieldErrors ?? {};

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  const fit = useMemo(
    () =>
      scoreFit({
        salaryMin: values.salaryMin === "" ? null : Number(values.salaryMin),
        salaryMax: values.salaryMax === "" ? null : Number(values.salaryMax),
        remoteDays: values.remoteDays === "" ? null : Number(values.remoteDays),
        companyType: values.companyType,
        housingAllowance: values.housingAllowance,
        location: values.location,
      }),
    [values],
  );

  async function fillFromUrl() {
    setBusy("url");
    setMessage(null);
    try {
      const result = await previewPostingFromUrl(values.url);
      if (!result.ok) {
        setMessage({ tone: "bad", text: result.error });
        if (result.loginWall) setPasteOpen(true);
        return;
      }
      setValues((current) => applyExtraction(result.extraction, current));
      setWarnings(result.extraction.warnings);
      setFilled(true);
      setMessage({ tone: "ok", text: `${result.extraction.via}에서 칸을 채웠습니다. 확인한 뒤 저장해 주세요.` });
    } finally {
      setBusy(null);
    }
  }

  async function fillFromText() {
    setBusy("text");
    setMessage(null);
    try {
      const result = await previewPostingFromText(pageText, values.url);
      if (!result.ok) {
        setMessage({ tone: "bad", text: result.error });
        return;
      }
      setValues((current) => applyExtraction(result.extraction, current));
      setWarnings(result.extraction.warnings);
      setFilled(true);
      setMessage({ tone: "ok", text: "붙여넣은 글에서 칸을 채웠습니다. 확인한 뒤 저장해 주세요." });
    } finally {
      setBusy(null);
    }
  }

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
        <Field className="sm:col-span-2" label="회사명" error={errors.companyName} hint="같은 이름이면 기존 회사에 연결됩니다. 일본어 상호도 적힌 대로 둡니다.">
          <input name="companyName" required value={values.companyName} onChange={(event) => set("companyName", event.target.value)} className={controlClass} placeholder="Example Cloud" autoComplete="organization" />
        </Field>
        <Field className="sm:col-span-2" label="포지션" error={errors.position}>
          <input name="position" required value={values.position} onChange={(event) => set("position", event.target.value)} className={controlClass} placeholder="Backend Engineer" />
        </Field>
        <Field className="sm:col-span-2" label="공고 URL" error={errors.url} hint={autofill ? "주소를 붙이고 채우기를 누르면 칸을 미리 채웁니다. 저장 전에는 기록되지 않습니다." : undefined}>
          <input name="url" value={values.url} onChange={(event) => set("url", event.target.value)} className={controlClass} placeholder="https://" inputMode="url" />
        </Field>
        {autofill ? (
          <div className="sm:col-span-2 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={fillFromUrl} disabled={busy !== null || !values.url.trim()}>
                {busy === "url" ? "읽는 중" : "이 주소로 채우기"}
              </Button>
              <button type="button" className="text-xs text-muted underline-offset-2 hover:underline" onClick={() => setPasteOpen((open) => !open)}>
                {pasteOpen ? "페이지 글 닫기" : "페이지 글 붙여넣기"}
              </button>
            </div>
            {pasteOpen ? (
              <div className="space-y-2">
                <label className="block space-y-1.5 text-sm">
                  <span className="text-muted">페이지 글</span>
                  <textarea
                    value={pageText}
                    onChange={(event) => setPageText(event.target.value)}
                    rows={6}
                    className={`${controlClass} h-auto py-2`}
                    placeholder="로그인 화면이면 공고 글을 붙여 넣으세요. 회사, 포지션, 연봉, 근무지, 리모트, 自社開発/SES, 주택수당을 읽습니다."
                  />
                </label>
                <Button type="button" variant="ghost" size="sm" onClick={fillFromText} disabled={busy !== null || !pageText.trim()}>
                  {busy === "text" ? "읽는 중" : "이 글로 채우기"}
                </Button>
              </div>
            ) : null}
            {message ? (
              <p
                role="status"
                className={
                  message.tone === "ok"
                    ? "rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-900 dark:text-emerald-100"
                    : "rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-800 dark:text-rose-100"
                }
              >
                {message.text}
              </p>
            ) : null}
            {warnings.length > 0 ? (
              <ul className="space-y-1 text-xs text-muted">
                {warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}
            {filled ? (
              <p className="text-sm text-muted">
                적합도 <span className={`font-mono tabular-nums ${scoreTone(fit.score)}`}>{fit.score}</span>
                <span className="text-faint"> / {fit.maxScore}</span>
                <span className="mt-1 block text-xs text-faint">{fitHeadline(fit)}. 칸을 고치면 이 점수도 같이 바뀝니다.</span>
              </p>
            ) : null}
          </div>
        ) : null}
        <Field label="출처" error={errors.source}>
          <select name="source" value={values.source} onChange={(event) => set("source", event.target.value)} className={controlClass}>
            {SOURCES.map((source) => (
              <option key={source.id} value={source.id}>
                {source.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="단계" error={errors.stage}>
          <select name="stage" value={values.stage} onChange={(event) => set("stage", event.target.value)} className={controlClass}>
            {STAGES.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="연봉 하한 (万円)" error={errors.salaryMin}>
          <input name="salaryMin" value={values.salaryMin} onChange={(event) => set("salaryMin", event.target.value)} className={controlClass} inputMode="numeric" placeholder="500" />
        </Field>
        <Field label="연봉 상한 (万円)" error={errors.salaryMax}>
          <input name="salaryMax" value={values.salaryMax} onChange={(event) => set("salaryMax", event.target.value)} className={controlClass} inputMode="numeric" placeholder="700" />
        </Field>
        <Field label="주간 리모트" error={errors.remoteDays}>
          <select name="remoteDays" value={values.remoteDays} onChange={(event) => set("remoteDays", event.target.value)} className={controlClass}>
            <option value="">미정</option>
            {[0, 1, 2, 3, 4, 5].map((day) => (
              <option key={day} value={day}>
                {day === 0 ? "없음" : `주 ${day}일`}
              </option>
            ))}
          </select>
        </Field>
        <Field label="회사 유형" error={errors.companyType}>
          <select name="companyType" value={values.companyType} onChange={(event) => set("companyType", event.target.value)} className={controlClass}>
            {COMPANY_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="주택수당" error={errors.housingAllowance}>
          <select name="housingAllowance" value={values.housingAllowance} onChange={(event) => set("housingAllowance", event.target.value)} className={controlClass}>
            {HOUSING_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="근무지" error={errors.location} hint="도쿄, 渋谷, フルリモート처럼 적어도 됩니다.">
          <input name="location" value={values.location} onChange={(event) => set("location", event.target.value)} className={controlClass} placeholder="東京都渋谷区" />
        </Field>
        <Field className="sm:col-span-2" label="기술 스택" hint="쉼표로 구분합니다.">
          <input name="techStack" value={values.techStack} onChange={(event) => set("techStack", event.target.value)} className={controlClass} placeholder="TypeScript, Spring Boot, AWS" />
        </Field>
        <Field className="sm:col-span-2" label="메모" error={errors.notes}>
          <textarea name="notes" value={values.notes} onChange={(event) => set("notes", event.target.value)} rows={4} className={`${controlClass} h-auto py-2`} />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending || busy !== null}>
          {pending ? "저장 중" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
