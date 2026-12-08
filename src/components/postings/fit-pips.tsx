import { STATUS_LABEL } from "@/lib/constants";
import type { FitScore } from "@/lib/fit-score";
import { pipClass } from "@/lib/styles";

export function FitPips({ fit }: { fit: FitScore }) {
  return (
    <ul className="flex items-center gap-1.5" aria-label="적합 기준">
      {fit.criteria.map((row) => (
        <li
          key={row.id}
          title={`${row.label} ${STATUS_LABEL[row.status]} · ${row.reason}`}
          className={`size-1.5 rounded-full ${pipClass(row.status)}`}
        >
          <span className="sr-only">
            {row.label} {STATUS_LABEL[row.status]} {row.reason}
          </span>
        </li>
      ))}
    </ul>
  );
}
