import { Suspense } from "react";
import { KanbanBoard } from "@/components/board/kanban-board";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { RouteSkeleton } from "@/components/ui/route-skeleton";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { loadPostingCards } from "@/lib/loaders";

async function Board() {
  const postings = await loadPostingCards();
  return (
    <div className="mx-auto max-w-[1600px]">
      <PageHeader
        kicker="보드"
        title="전형 단계"
        description="카드를 끌어 단계를 바꾸거나, 카드 안의 목록에서 고르세요. 옮길 때마다 날짜가 기록됩니다."
      />
      {postings.length === 0 ? (
        <EmptyState
          title="보드가 비어 있습니다"
          body="공고를 추가하면 관심 칸에 놓입니다."
          action={
            <Link href="/postings/new" className={buttonClass("primary")}>
              공고 추가
            </Link>
          }
        />
      ) : (
        <KanbanBoard postings={postings} />
      )}
    </div>
  );
}

export const metadata = { title: "보드" };

export default function BoardPage() {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <Board />
    </Suspense>
  );
}
