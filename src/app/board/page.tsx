import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { companyTypeLabel, sourceSiteLabel } from "@/config/options";
import { primaryButtonClass } from "@/components/classes";
import { KanbanBoard, type BoardCard } from "@/components/kanban-board";
import { PageHeader } from "@/components/page-header";
import { WithDatabase } from "@/components/with-database";
import { criterionLabel } from "@/lib/fit-score";
import { formatRemote, formatSalary } from "@/lib/format";
import { listPostingViews } from "@/server/postings";

export const metadata = { title: "보드" };

export default function BoardPage() {
  return (
    <div>
      <PageHeader
        title="전형 보드"
        description="관심부터 내정, 불합격/보류까지. 단계를 옮기면 날짜와 함께 기록됩니다."
        action={
          <Link href="/postings/new" className={primaryButtonClass}>
            새 공고
          </Link>
        }
      />
      <Suspense fallback={<p className="text-sm text-ink-soft">보드를 불러오는 중…</p>}>
        <WithDatabase run={loadBoard} />
      </Suspense>
    </div>
  );
}

async function loadBoard() {
  await connection();
  const views = await listPostingViews();
  const cards: BoardCard[] = views.map((posting) => ({
    id: posting.id,
    companyName: posting.companyName,
    position: posting.position,
    stage: posting.stage,
    sourceLabel: sourceSiteLabel[posting.sourceSite],
    salaryLabel: formatSalary(posting.salaryMinMan, posting.salaryMaxMan),
    remoteLabel: formatRemote(posting.remoteDays),
    companyTypeLabel: companyTypeLabel[posting.companyType],
    location: posting.location,
    techStack: posting.techStack,
    fitTotal: posting.fit.total,
    fitMax: posting.fit.max,
    criteria: posting.fit.criteria.map((item) => ({
      id: item.id,
      status: item.status,
      label: criterionLabel[item.id],
      detail: item.detail,
    })),
  }));

  return (
    <div className="space-y-3">
      {views.length === 0 ? (
        <p className="text-sm text-ink-soft">
          아직 공고가 없습니다.{" "}
          <Link href="/postings/new" className="font-medium text-seal">
            첫 공고를 추가
          </Link>
          해 보세요.
        </p>
      ) : null}
      <KanbanBoard key={views.map((posting) => `${posting.id}:${posting.stage}`).join("|")} cards={cards} />
    </div>
  );
}
