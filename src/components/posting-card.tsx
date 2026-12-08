import Link from "next/link";
import { companyTypeLabel, sourceSiteLabel, stageLabel } from "@/config/options";
import { cardClass } from "@/components/classes";
import { FitBreakdown } from "@/components/fit-breakdown";
import { formatRemote, formatSalary } from "@/lib/format";
import type { PostingView } from "@/lib/posting-view";

export function PostingCard({ posting, compact = false }: { posting: PostingView; compact?: boolean }) {
  return (
    <article className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">
              <Link href={`/postings/${posting.id}`} className="hover:text-seal">
                {posting.companyName}
              </Link>
            </h2>
            <span className="rounded-full bg-paper px-2 py-0.5 text-xs font-medium text-ink-soft">
              {stageLabel[posting.stage]}
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-soft">{posting.position}</p>
          <p className="mt-2 text-sm">
            {sourceSiteLabel[posting.sourceSite]} · {formatSalary(posting.salaryMinMan, posting.salaryMaxMan)} ·{" "}
            {formatRemote(posting.remoteDays)} · {companyTypeLabel[posting.companyType]}
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            {posting.location || "근무지 미기재"}
            {posting.techStack ? ` · ${posting.techStack}` : ""}
          </p>
        </div>
        {posting.postingUrl ? (
          <a
            href={posting.postingUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="text-sm font-medium text-seal underline-offset-2 hover:underline"
          >
            공고 열기
          </a>
        ) : null}
      </div>
      <div className={compact ? "mt-3" : "mt-4 border-t border-line pt-4"}>
        <FitBreakdown score={posting.fit} compact={compact} />
      </div>
    </article>
  );
}
