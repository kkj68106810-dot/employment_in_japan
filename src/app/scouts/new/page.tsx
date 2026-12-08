import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ScoutForm } from "@/components/scout-form";
import { WithDatabase } from "@/components/with-database";
import { formatDateInput } from "@/lib/format";
import { emptyScoutForm } from "@/lib/form-values";
import { listPostingChoices } from "@/server/scouts";

export const metadata = { title: "새 스카우트" };

export default function NewScoutPage() {
  return (
    <div>
      <PageHeader title="새 스카우트" description="받은 메시지 요약을 남깁니다. 원문은 저장하지 않습니다." />
      <Suspense fallback={<p className="text-sm text-ink-soft">양식을 준비하는 중…</p>}>
        <WithDatabase run={loadForm} />
      </Suspense>
    </div>
  );
}

async function loadForm() {
  await connection();
  const now = new Date();
  const postings = await listPostingChoices();
  return (
    <ScoutForm
      values={{ ...emptyScoutForm, receivedAt: formatDateInput(now) }}
      postings={postings}
      nowIso={now.toISOString()}
    />
  );
}
