"use client";

import Link from "next/link";
import { useActionState } from "react";
import { importGmailAction, importPasteAction, type ImportState } from "@/lib/import-actions";
import type { ImportReport } from "@/lib/ingest/run-import";
import { controlClass, scoreTone } from "@/lib/styles";
import { buttonClass } from "@/components/ui/button";

const initial: ImportState = {};

function Report({ report }: { report: ImportReport }) {
  const created = report.rows.filter((row) => row.status === "created");
  const skipped = report.rows.filter((row) => row.status === "skipped");
  return (
    <div className="space-y-3">
      <p className="font-mono text-xs text-faint">
        공고 {report.createdPostings} · 스카우트 {report.createdScouts} · 건너뜀 {report.skipped}
      </p>
      {report.notice ? <p className="text-sm text-muted">{report.notice}</p> : null}
      {created.length > 0 ? (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {created.map((row) => (
            <li key={`${row.kind}-${row.href ?? row.title}`} className="flex items-start justify-between gap-3 px-3 py-2.5">
              <span className="min-w-0">
                <span className="block text-[11px] text-faint">{row.kind === "posting" ? "공고" : "스카우트"}</span>
                {row.href ? (
                  <Link href={row.href} className="block truncate text-sm font-medium hover:underline">
                    {row.title}
                  </Link>
                ) : (
                  <span className="block truncate text-sm font-medium">{row.title}</span>
                )}
                <span className="block truncate text-xs text-muted">{row.detail}</span>
              </span>
              {row.fitScore != null ? (
                <span className="shrink-0 text-right">
                  <span className={`block font-mono text-lg tabular-nums ${scoreTone(row.fitScore)}`}>{row.fitScore}</span>
                  <span className="block max-w-40 truncate text-[11px] text-faint">{row.fitLabel}</span>
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {skipped.length > 0 ? (
        <ul className="space-y-1 text-sm text-muted">
          {skipped.map((row, index) => (
            <li key={`${row.reason}-${row.title}-${index}`}>
              건너뜀 · {row.reason} · {row.title}
              {row.detail ? <span className="text-faint"> · {row.detail}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ImportPanel({
  status,
  banner,
  error,
}: {
  status: { configured: boolean; connected: boolean; redirectUri: string };
  banner?: string;
  error?: string;
}) {
  const [gmailState, gmailAction, gmailPending] = useActionState(importGmailAction, initial);
  const [pasteState, pasteAction, pastePending] = useActionState(importPasteAction, initial);

  return (
    <div className="space-y-4">
      {banner ? (
        <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-900 dark:text-emerald-100" role="status">
          {banner}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-800 dark:text-rose-100" role="alert">
          {error}
        </p>
      ) : null}

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-sm font-medium">Gmail</h2>
        {status.connected ? (
          <>
            <p className="text-sm leading-6 text-muted">
              연결됨. 최근 45일, 채용 사이트에서 온 메일만 읽습니다. 같은 메일은 다시 넣지 않습니다.
            </p>
            <form action={gmailAction}>
              <button type="submit" className={buttonClass("primary")} disabled={gmailPending}>
                {gmailPending ? "가져오는 중" : "새 메일 가져오기"}
              </button>
            </form>
          </>
        ) : status.configured ? (
          <>
            <p className="text-sm leading-6 text-muted">
              읽기 전용으로 연결합니다. 토큰은 이 컴퓨터의 <span className="font-mono text-xs">data/gmail-token.json</span>에만 저장됩니다.
            </p>
            <a href="/api/gmail/start" className={buttonClass("primary")}>
              Gmail 연결
            </a>
          </>
        ) : (
          <p className="text-sm leading-6 text-muted">
            Gmail API가 아직 없습니다. README의 클라이언트 설정을 하거나, 아래 칸에 메일 원문을 붙여 넣으세요. 리디렉션 주소는{" "}
            <span className="font-mono text-xs">{status.redirectUri}</span> 입니다.
          </p>
        )}
        {gmailState.error ? (
          <p className="text-sm text-rose-700 dark:text-rose-200" role="alert">
            {gmailState.error}
          </p>
        ) : null}
        {gmailState.report ? <Report report={gmailState.report} /> : null}
      </section>

      <section className="space-y-3 rounded-xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="text-sm font-medium">메일 붙여넣기</h2>
        <p className="text-sm leading-6 text-muted">Gmail 없이 한 통을 넣습니다. 같은 글을 다시 붙여도 중복되지 않습니다.</p>
        <form action={pasteAction} className="space-y-3">
          <label className="block space-y-1.5 text-sm">
            <span className="text-muted">원문</span>
            <textarea name="raw" required rows={10} className={`${controlClass} h-auto py-2 font-mono text-xs`} placeholder={"From: ...\nSubject: ...\n\n본문"} />
          </label>
          <button type="submit" className={buttonClass("primary")} disabled={pastePending}>
            {pastePending ? "분석 중" : "이 메일 가져오기"}
          </button>
          {pasteState.error ? (
            <p className="text-sm text-rose-700 dark:text-rose-200" role="alert">
              {pasteState.error}
            </p>
          ) : null}
          {pasteState.report ? <Report report={pasteState.report} /> : null}
        </form>
      </section>
    </div>
  );
}
