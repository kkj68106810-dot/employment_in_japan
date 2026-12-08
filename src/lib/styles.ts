import type { CriterionStatus } from "@/lib/fit-score";

export function stageBadgeClass(stage: string): string {
  switch (stage) {
    case "APPLIED":
      return "bg-sky-500/10 text-sky-800 ring-sky-500/20 dark:text-sky-200";
    case "DOC_PASS":
      return "bg-cyan-500/10 text-cyan-800 ring-cyan-500/20 dark:text-cyan-200";
    case "FIRST_INTERVIEW":
      return "bg-violet-500/10 text-violet-800 ring-violet-500/20 dark:text-violet-200";
    case "FINAL_INTERVIEW":
      return "bg-amber-500/10 text-amber-900 ring-amber-500/25 dark:text-amber-100";
    case "OFFER":
      return "bg-emerald-500/10 text-emerald-800 ring-emerald-500/20 dark:text-emerald-200";
    case "CLOSED":
      return "bg-rose-500/10 text-rose-800 ring-rose-500/20 dark:text-rose-200";
    default:
      return "bg-zinc-500/10 text-zinc-700 ring-zinc-500/15 dark:text-zinc-300";
  }
}

export function stageBarClass(stage: string): string {
  switch (stage) {
    case "APPLIED":
      return "bg-sky-400";
    case "DOC_PASS":
      return "bg-cyan-400";
    case "FIRST_INTERVIEW":
      return "bg-violet-400";
    case "FINAL_INTERVIEW":
      return "bg-amber-300";
    case "OFFER":
      return "bg-emerald-400";
    case "CLOSED":
      return "bg-rose-400";
    default:
      return "bg-zinc-500";
  }
}

export function pipClass(status: CriterionStatus): string {
  switch (status) {
    case "match":
      return "bg-emerald-400";
    case "partial":
      return "bg-amber-300";
    case "miss":
      return "bg-rose-400";
    default:
      return "bg-zinc-500/50";
  }
}

export function scoreTone(score: number): string {
  if (score >= 80) return "text-accent";
  if (score >= 55) return "text-amber-800 dark:text-amber-100";
  return "text-muted";
}

export const controlClass =
  "h-9 w-full rounded-md border border-line bg-canvas px-2.5 text-sm text-ink outline-none transition-colors placeholder:text-faint focus-visible:border-accent";
