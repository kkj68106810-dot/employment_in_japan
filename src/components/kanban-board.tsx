"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useState, useTransition } from "react";
import { movePosting } from "@/app/actions/postings";
import { APPLICATION_STAGES, isApplicationStage, stageLabel, type ApplicationStage } from "@/config/options";
import { cardClass, fieldClass, secondaryButtonClass } from "@/components/classes";
import { cn } from "@/lib/cn";
import type { CriterionStatus } from "@/lib/fit-score";

export type BoardCard = {
  id: string;
  companyName: string;
  position: string;
  stage: ApplicationStage;
  sourceLabel: string;
  salaryLabel: string;
  remoteLabel: string;
  companyTypeLabel: string;
  location: string | null;
  techStack: string | null;
  fitTotal: number;
  fitMax: number;
  criteria: { id: string; status: CriterionStatus; label: string; detail: string }[];
};

const statusClass: Record<CriterionStatus, string> = {
  match: "bg-pine-soft text-pine",
  partial: "bg-amber-soft text-amber",
  miss: "bg-miss-soft text-miss",
  unknown: "bg-paper text-ink-soft",
};

const stageAccent: Record<ApplicationStage, string> = {
  INTEREST: "border-t-ink-soft",
  APPLIED: "border-t-ink",
  DOC_PASSED: "border-t-amber",
  FIRST_INTERVIEW: "border-t-amber",
  FINAL_INTERVIEW: "border-t-seal",
  OFFER: "border-t-pine",
  REJECTED_OR_HOLD: "border-t-line",
};

export function KanbanBoard({ cards }: { cards: BoardCard[] }) {
  const [items, setItems] = useState(cards);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const activeCard = items.find((card) => card.id === activeId) ?? null;

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const overId = event.over ? String(event.over.id) : "";
    if (!isApplicationStage(overId)) return;
    const postingId = String(event.active.id);
    const current = items.find((card) => card.id === postingId);
    if (!current || current.stage === overId) return;
    setItems((prev) => prev.map((card) => (card.id === postingId ? { ...card, stage: overId } : card)));
    const formData = new FormData();
    formData.set("id", postingId);
    formData.set("stage", overId);
    startTransition(async () => {
      try {
        await movePosting(formData);
      } catch {
        setItems(cards);
      }
    });
  }

  const grouped = new Map<ApplicationStage, BoardCard[]>(APPLICATION_STAGES.map((stage) => [stage, []]));
  for (const card of items) {
    grouped.get(card.stage)?.push(card);
  }
  for (const list of grouped.values()) {
    list.sort((a, b) => b.fitTotal - a.fitTotal);
  }

  return (
    <div aria-busy={pending}>
      <p className="mb-3 text-sm text-ink-soft">
        끌기 손잡이로 단계를 옮기거나, 카드 아래에서 단계를 고르고 이동을 누르세요.
      </p>
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
        <div className="max-w-full min-w-0 overflow-x-auto pb-4 [contain:paint]">
          <div className="flex w-max gap-3 snap-x snap-mandatory">
            {APPLICATION_STAGES.map((stage) => (
              <KanbanColumn key={stage} stage={stage} cards={grouped.get(stage) ?? []} />
            ))}
          </div>
        </div>
        <DragOverlay>
          {activeCard ? (
            <div className="w-64 rounded-2xl border border-seal bg-paper-2 p-3 shadow-lg">
              <p className="font-semibold">{activeCard.companyName}</p>
              <p className="text-sm text-ink-soft">{activeCard.position}</p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function KanbanColumn({ stage, cards }: { stage: ApplicationStage; cards: BoardCard[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <section
      ref={setNodeRef}
      aria-label={stageLabel[stage]}
      className={cn(
        "flex w-[17rem] shrink-0 snap-start flex-col rounded-2xl border border-line border-t-4 bg-paper/70",
        stageAccent[stage],
        isOver && "border-seal bg-seal-soft/50",
      )}
    >
      <header className="flex items-center justify-between px-3 py-3">
        <h2 className="font-semibold">{stageLabel[stage]}</h2>
        <span className="text-sm text-ink-soft">{cards.length}</span>
      </header>
      <div className="flex min-h-28 flex-1 flex-col gap-2 p-2">
        {cards.length === 0 ? <p className="px-2 py-6 text-center text-sm text-ink-soft">없음</p> : null}
        {cards.map((card) => (
          <KanbanCard key={card.id} card={card} />
        ))}
      </div>
    </section>
  );
}

function KanbanCard({ card }: { card: BoardCard }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: card.id });
  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;
  return (
    <article ref={setNodeRef} style={style} className={cn(cardClass, "p-3", isDragging && "opacity-40")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link href={`/postings/${card.id}`} className="font-semibold hover:text-seal">
            {card.companyName}
          </Link>
          <p className="text-sm text-ink-soft">{card.position}</p>
        </div>
        <button
          type="button"
          className="shrink-0 cursor-grab rounded-lg px-2 py-1 text-xs text-ink-soft active:cursor-grabbing"
          aria-label={`${card.companyName} 카드 끌기`}
          {...attributes}
          {...listeners}
        >
          끌기
        </button>
      </div>
      <p className="mt-2 text-sm">
        {card.fitTotal}/{card.fitMax} · {card.salaryLabel} · {card.remoteLabel}
      </p>
      <p className="text-sm text-ink-soft">
        {card.sourceLabel} · {card.companyTypeLabel}
        {card.location ? ` · ${card.location}` : ""}
      </p>
      {card.techStack ? <p className="text-xs text-ink-soft">{card.techStack}</p> : null}
      <ul className="mt-2 flex flex-wrap gap-1">
        {card.criteria.map((item) => (
          <li key={item.id}>
            <span
              title={item.detail}
              className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium", statusClass[item.status])}
            >
              {item.label}
            </span>
          </li>
        ))}
      </ul>
      <form action={movePosting} className="mt-3 flex gap-2">
        <label className="sr-only" htmlFor={`stage-${card.id}`}>
          {card.companyName} 단계
        </label>
        <select
          id={`stage-${card.id}`}
          key={card.stage}
          name="stage"
          defaultValue={card.stage}
          className={cn(fieldClass, "py-1.5 text-sm")}
        >
          {APPLICATION_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {stageLabel[stage]}
            </option>
          ))}
        </select>
        <input type="hidden" name="id" value={card.id} />
        <button type="submit" className={cn(secondaryButtonClass, "shrink-0 whitespace-nowrap px-3 py-1.5")}>
          이동
        </button>
      </form>
    </article>
  );
}
