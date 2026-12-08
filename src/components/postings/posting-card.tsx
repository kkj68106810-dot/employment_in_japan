import Link from "next/link";
import { companyTypeLabel, sourceLabel, stageLabel } from "@/lib/constants";
import { fitHeadline } from "@/lib/fit-score";
import { formatRemote, formatSalary } from "@/lib/format";
import { scoreTone, stageBadgeClass } from "@/lib/styles";
import type { PostingCard } from "@/lib/types";
import { FitPips } from "@/components/postings/fit-pips";
import { StageSelect } from "@/components/postings/stage-select";

export function PostingCardView({ posting }: { posting: PostingCard }) {
  return (
    <article className="relative flex h-full flex-col rounded-xl border border-line bg-surface p-4 shadow-[var(--shadow)] transition-colors hover:border-accent/40">
      <Link
        href={`/postings/${posting.id}`}
        className="absolute inset-0 z-0 rounded-xl"
        aria-label={`${posting.companyName} ${posting.position} 상세`}
      >
        <span className="sr-only">상세 보기</span>
      </Link>
      <div className="pointer-events-none relative z-10 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-mono text-[11px] uppercase tracking-wide text-faint">{posting.companyName}</p>
            <h2 className="mt-1 truncate text-base font-medium tracking-tight">{posting.position}</h2>
          </div>
          <p className={`font-mono text-2xl tabular-nums leading-none ${scoreTone(posting.fit.score)}`}>
            {posting.fit.score}
          </p>
        </div>
        <p className="mt-3 text-sm text-muted">
          {formatSalary(posting.salaryMin, posting.salaryMax)}
          <span className="px-1.5 text-faint">/</span>
          {formatRemote(posting.remoteDays)}
          {posting.location ? (
            <>
              <span className="px-1.5 text-faint">/</span>
              {posting.location}
            </>
          ) : null}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${stageBadgeClass(posting.stage)}`}>
            {stageLabel(posting.stage)}
          </span>
          <span className="rounded-md bg-raised px-1.5 py-0.5 text-[11px] text-muted ring-1 ring-inset ring-line">
            {companyTypeLabel(posting.companyType)}
          </span>
          <span className="rounded-md bg-raised px-1.5 py-0.5 text-[11px] text-muted ring-1 ring-inset ring-line">
            {sourceLabel(posting.source)}
          </span>
        </div>
        {posting.techStack.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {posting.techStack.slice(0, 4).map((tech) => (
              <li key={tech} className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted">
                {tech}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-4 flex items-center justify-between gap-3">
          <FitPips fit={posting.fit} />
          <p className="truncate text-[11px] text-faint">{fitHeadline(posting.fit)}</p>
        </div>
        <div className="pointer-events-auto mt-4">
          <StageSelect id={posting.id} stage={posting.stage} label={`${posting.companyName} 단계`} />
        </div>
      </div>
    </article>
  );
}
