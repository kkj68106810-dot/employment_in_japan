import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { deleteScout } from "@/app/actions/scouts";
import { senderKindLabel, sourceSiteLabel } from "@/config/options";
import { cardClass } from "@/components/classes";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { PageHeader } from "@/components/page-header";
import { ScoutForm } from "@/components/scout-form";
import { WithDatabase } from "@/components/with-database";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { scoutToFormValues } from "@/lib/form-values";
import { isScoutStale } from "@/lib/scout-rules";
import { getScout, listPostingChoices } from "@/server/scouts";

export const metadata = { title: "스카우트" };

export default function ScoutDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-ink-soft">스카우트를 불러오는 중…</p>}>
      <WithDatabase run={() => loadScout(params)} />
    </Suspense>
  );
}

async function loadScout(params: Promise<{ id: string }>) {
  await connection();
  const { id } = await params;
  const now = new Date();
  const [scout, postings] = await Promise.all([getScout(id), listPostingChoices()]);
  if (!scout) notFound();
  const stale = isScoutStale(scout, now);
  const company = scout.posting?.companyName ?? scout.companyLabel ?? "회사 미연결";

  return (
    <div className="space-y-8">
      <div>
        <Link href="/scouts" className="text-sm text-ink-soft hover:text-ink">
          스카우트 목록
        </Link>
        <PageHeader title={company} description={`${sourceSiteLabel[scout.sourceSite]} · ${senderKindLabel[scout.senderKind]}`} />
        <article className={cn(cardClass, stale && "border-seal bg-seal-soft")}>
          <p className="text-sm font-medium">{scout.senderName}</p>
          <p className="mt-1 text-sm text-ink-soft">
            받은 날 {formatDate(scout.receivedAt)}
            {stale ? " · 3일 넘게 미회신" : scout.replied ? ` · 답장 ${scout.repliedAt ? formatDate(scout.repliedAt) : ""}` : " · 미회신"}
          </p>
          {scout.posting ? (
            <p className="mt-2 text-sm">
              연결 공고{" "}
              <Link href={`/postings/${scout.posting.id}`} className="font-medium text-seal">
                {scout.posting.companyName} · {scout.posting.position}
              </Link>
            </p>
          ) : null}
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{scout.summary}</p>
        </article>
      </div>
      <section>
        <h2 className="mb-3 text-lg font-semibold">수정</h2>
        <ScoutForm
          key={scout.updatedAt.toISOString()}
          values={scoutToFormValues(scout)}
          postings={postings}
          nowIso={now.toISOString()}
        />
      </section>
      <ConfirmSubmit
        action={deleteScout}
        id={scout.id}
        label="스카우트 삭제"
        confirmMessage="이 스카우트 기록을 삭제할까요?"
      />
    </div>
  );
}
