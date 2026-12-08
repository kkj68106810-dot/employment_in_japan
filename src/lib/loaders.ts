import "server-only";
import { connection } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, formatLongDate, formatRelativeDay, toDateInput } from "@/lib/format";
import { isUnrepliedTooLong } from "@/lib/scout-status";
import { toPostingCard, toPostingDetail } from "@/lib/posting-view";
import type { CompanyOption, PostingCard, PostingDetail, ScoutRow } from "@/lib/types";

async function ready() {
  await requireUser();
  await connection();
}

export async function loadPostingCards(): Promise<PostingCard[]> {
  await ready();
  const rows = await prisma.posting.findMany({
    include: { company: true },
    orderBy: { updatedAt: "desc" },
  });
  return rows.map(toPostingCard);
}

export async function loadPostingDetail(id: string): Promise<PostingDetail | null> {
  await ready();
  const posting = await prisma.posting.findUnique({
    where: { id },
    include: {
      company: true,
      stageEvents: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!posting) return null;
  const sharedPostingCount = await prisma.posting.count({ where: { companyId: posting.companyId } });
  return toPostingDetail(posting, sharedPostingCount);
}

export async function loadCompanies(): Promise<CompanyOption[]> {
  await ready();
  const companies = await prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return companies;
}

function toScoutRow(
  scout: {
    id: string;
    source: string;
    senderName: string;
    senderKind: string;
    companyId: string | null;
    receivedAt: Date;
    summary: string;
    replied: boolean;
    repliedAt: Date | null;
    company: { name: string } | null;
  },
  now: Date,
): ScoutRow {
  return {
    id: scout.id,
    source: scout.source,
    senderName: scout.senderName,
    senderKind: scout.senderKind,
    companyId: scout.companyId,
    companyName: scout.company?.name ?? null,
    receivedAt: toDateInput(scout.receivedAt),
    receivedLabel: formatDate(scout.receivedAt),
    relativeLabel: formatRelativeDay(scout.receivedAt, now),
    summary: scout.summary,
    replied: scout.replied,
    repliedAt: scout.repliedAt ? toDateInput(scout.repliedAt) : "",
    repliedLabel: scout.repliedAt ? formatDate(scout.repliedAt) : null,
    stale: isUnrepliedTooLong(scout, now),
  };
}

export async function loadScouts(): Promise<ScoutRow[]> {
  await ready();
  const now = new Date();
  const rows = await prisma.scout.findMany({
    include: { company: true },
    orderBy: { receivedAt: "desc" },
  });
  return rows
    .map((row) => toScoutRow(row, now))
    .sort((a, b) => Number(b.stale) - Number(a.stale) || b.receivedAt.localeCompare(a.receivedAt));
}

export async function loadScout(id: string): Promise<ScoutRow | null> {
  await ready();
  const scout = await prisma.scout.findUnique({ where: { id }, include: { company: true } });
  if (!scout) return null;
  return toScoutRow(scout, new Date());
}

export async function loadDashboard() {
  await ready();
  const now = new Date();
  const [postings, scouts, events] = await Promise.all([
    prisma.posting.findMany({ include: { company: true } }),
    prisma.scout.findMany({ include: { company: true }, orderBy: { receivedAt: "desc" } }),
    prisma.stageEvent.findMany({
      include: { posting: { include: { company: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const cards = postings.map(toPostingCard);
  const scoutRows = scouts.map((row) => toScoutRow(row, now));
  const active = cards.filter((card) => card.stage !== "CLOSED");
  const average =
    active.length === 0 ? null : Math.round(active.reduce((sum, card) => sum + card.fit.score, 0) / active.length);
  const stageCounts = cards.reduce<Record<string, number>>((acc, card) => {
    acc[card.stage] = (acc[card.stage] ?? 0) + 1;
    return acc;
  }, {});

  const top = [...active].sort((a, b) => b.fit.score - a.fit.score || a.companyName.localeCompare(b.companyName)).slice(0, 4);
  const stale = scoutRows.filter((row) => row.stale).slice(0, 4);

  return {
    todayLabel: formatLongDate(now),
    activeCount: active.length,
    average,
    offerCount: cards.filter((card) => card.stage === "OFFER").length,
    staleCount: scoutRows.filter((row) => row.stale).length,
    stageCounts,
    top,
    stale,
    recent: events.map((event) => ({
      id: event.id,
      postingId: event.postingId,
      companyName: event.posting.company.name,
      position: event.posting.position,
      fromStage: event.fromStage,
      toStage: event.toStage,
      label: formatDate(event.createdAt),
    })),
  };
}
