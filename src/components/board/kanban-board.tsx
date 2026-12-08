"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { movePosting } from "@/lib/actions";
import { STAGES, companyTypeLabel, isStage, stageLabel } from "@/lib/constants";
import { formatSalary } from "@/lib/format";
import { cn } from "@/lib/cn";
import { controlClass, scoreTone, stageBarClass } from "@/lib/styles";
import type { PostingCard } from "@/lib/types";
import { FitPips } from "@/components/postings/fit-pips";

const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : rectIntersection(args);
};

function CardFace({
  posting,
  onMove,
  handle,
  className,
}: {
  posting: PostingCard;
  onMove?: (id: string, stage: string) => void;
  handle?: React.HTMLAttributes<HTMLButtonElement>;
  className?: string;
}) {
  return (
    <article className={cn("rounded-lg border border-line bg-canvas p-3 shadow-[var(--shadow)]", className)}>
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="mt-0.5 cursor-grab touch-none rounded text-faint hover:text-ink"
          aria-label={`${posting.companyName} 카드 이동`}
          {...handle}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link href={`/postings/${posting.id}`} className="block truncate text-sm font-medium hover:text-accent">
                {posting.position}
              </Link>
              <p className="truncate font-mono text-[11px] text-faint">{posting.companyName}</p>
            </div>
            <span className={`font-mono text-sm tabular-nums ${scoreTone(posting.fit.score)}`}>{posting.fit.score}</span>
          </div>
          <p className="mt-2 truncate text-xs text-muted">
            {formatSalary(posting.salaryMin, posting.salaryMax)} · {companyTypeLabel(posting.companyType)}
          </p>
          <div className="mt-2">
            <FitPips fit={posting.fit} />
          </div>
          {onMove ? (
            <label className="mt-3 block text-[11px] text-faint">
              단계
              <select
                aria-label={`${posting.companyName} 단계`}
                className={`${controlClass} mt-1 h-8 bg-surface text-xs`}
                value={posting.stage}
                onChange={(event) => onMove(posting.id, event.target.value)}
              >
                {STAGES.map((stage) => (
                  <option key={stage.id} value={stage.id}>
                    {stage.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function BoardCard({ posting, onMove }: { posting: PostingCard; onMove: (id: string, stage: string) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: posting.id });
  return (
    <div ref={setNodeRef} className={cn(isDragging && "opacity-40")}>
      <CardFace posting={posting} onMove={onMove} handle={{ ...attributes, ...listeners }} />
    </div>
  );
}

function Column({ stageId, label, cards, onMove }: { stageId: string; label: string; cards: PostingCard[]; onMove: (id: string, stage: string) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: stageId });
  return (
    <section
      className={cn(
        "flex w-[min(280px,82vw)] shrink-0 snap-start flex-col rounded-xl border border-line bg-surface/80",
        isOver && "border-accent/60",
      )}
    >
      <header className="border-b border-line px-3 py-2.5">
        <div className={`mb-2 h-0.5 w-8 rounded-full ${stageBarClass(stageId)}`} />
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium">{label}</h2>
          <span className="font-mono text-xs text-faint tabular-nums">{cards.length}</span>
        </div>
      </header>
      <div ref={setNodeRef} className="flex min-h-48 flex-1 flex-col gap-2 p-2">
        {cards.length === 0 ? <p className="px-1 py-6 text-center text-xs text-faint">없음</p> : null}
        {cards.map((card) => (
          <BoardCard key={card.id} posting={card} onMove={onMove} />
        ))}
      </div>
    </section>
  );
}

export function KanbanBoard({ postings }: { postings: PostingCard[] }) {
  const [items, setItems] = useOptimistic(
    postings,
    (state, update: { id: string; stage: string }) =>
      state.map((item) => (item.id === update.id ? { ...item, stage: update.stage } : item)),
  );
  const [pending, startTransition] = useTransition();
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const active = items.find((item) => item.id === activeId) ?? null;

  function move(id: string, stage: string) {
    if (!isStage(stage)) return;
    const current = items.find((item) => item.id === id);
    if (!current || current.stage === stage) return;
    startTransition(async () => {
      setItems({ id, stage });
      await movePosting(id, stage);
    });
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const overId = event.over?.id;
    if (!overId) return;
    move(String(event.active.id), String(overId));
  }

  return (
    <div className={cn(pending && "opacity-95")}>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={(event) => setActiveId(String(event.active.id))}
        onDragCancel={() => setActiveId(null)}
        onDragEnd={onDragEnd}
      >
        <div className="kanban-scroll flex snap-x gap-3 overflow-x-auto pb-3">
          {STAGES.map((stage) => (
            <Column
              key={stage.id}
              stageId={stage.id}
              label={stageLabel(stage.id)}
              cards={items.filter((item) => item.stage === stage.id)}
              onMove={move}
            />
          ))}
        </div>
        <DragOverlay>
          {active ? <CardFace posting={active} className="w-[260px]" /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
