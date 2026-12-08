import { movePosting } from "@/app/actions/postings";
import { APPLICATION_STAGES, stageLabel, type ApplicationStage } from "@/config/options";
import { fieldClass, labelClass, secondaryButtonClass } from "@/components/classes";

export function StageMoveForm({ id, stage }: { id: string; stage: ApplicationStage }) {
  return (
    <form key={stage} action={movePosting} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="min-w-0 flex-1">
        <label htmlFor={`move-${id}`} className={labelClass}>
          단계 이동
        </label>
        <select id={`move-${id}`} name="stage" defaultValue={stage} className={fieldClass}>
          {APPLICATION_STAGES.map((item) => (
            <option key={item} value={item}>
              {stageLabel[item]}
            </option>
          ))}
        </select>
      </div>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={secondaryButtonClass}>
        이동
      </button>
    </form>
  );
}
