import { criterionLabel, fitTone, type CriterionStatus, type FitScore } from "@/lib/fit-score";
import { cn } from "@/lib/cn";

const statusLabel: Record<CriterionStatus, string> = {
  match: "충족",
  partial: "부분",
  miss: "미충족",
  unknown: "정보 없음",
};

const statusClass: Record<CriterionStatus, string> = {
  match: "bg-pine-soft text-pine",
  partial: "bg-amber-soft text-amber",
  miss: "bg-miss-soft text-miss",
  unknown: "bg-paper text-ink-soft",
};

const toneColor = {
  high: "var(--color-pine)",
  mid: "var(--color-amber)",
  low: "var(--color-seal)",
} as const;

export function FitRing({ total, max, size = 56 }: { total: number; max: number; size?: number }) {
  const tone = fitTone(total, max);
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, Math.round((total / max) * 100)));
  const inner = Math.max(size - 10, 24);
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${toneColor[tone]} ${pct * 3.6}deg, var(--color-line) 0deg)`,
      }}
      aria-label={`적합도 ${total}점, ${max}점 만점`}
    >
      <div
        className="grid place-items-center rounded-full bg-paper-2 text-sm font-semibold"
        style={{ width: inner, height: inner }}
      >
        {total}
      </div>
    </div>
  );
}

export function FitBreakdown({ score, compact = false }: { score: FitScore; compact?: boolean }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <FitRing total={score.total} max={score.max} size={compact ? 48 : 64} />
        <div>
          <p className="text-sm font-medium">적합도 {score.total}/{score.max}</p>
          <p className="text-xs text-ink-soft">기준은 설정 파일에서 바꿉니다</p>
        </div>
      </div>
      <ul className={cn("mt-3", compact ? "flex flex-wrap gap-1" : "space-y-2")}>
        {score.criteria.map((item) =>
          compact ? (
            <li key={item.id}>
              <span
                className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", statusClass[item.status])}
                title={item.detail}
              >
                {statusLabel[item.status]} {criterionLabel[item.id]}
              </span>
            </li>
          ) : (
            <li key={item.id} className="flex items-start gap-2 text-sm">
              <span className={cn("mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", statusClass[item.status])}>
                {statusLabel[item.status]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-medium">{criterionLabel[item.id]}</span>
                <span className="text-ink-soft"> · {item.detail}</span>
              </span>
              <span className="shrink-0 tabular-nums text-ink-soft">{item.points}</span>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
