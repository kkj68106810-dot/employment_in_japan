"use client";

import { useState, useTransition } from "react";
import { movePosting } from "@/lib/actions";
import { STAGES } from "@/lib/constants";
import { controlClass } from "@/lib/styles";

export function StageSelect({ id, stage, label }: { id: string; stage: string; label: string }) {
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(stage);
  const [sourceStage, setSourceStage] = useState(stage);
  if (stage !== sourceStage) {
    setSourceStage(stage);
    setValue(stage);
  }

  return (
    <select
      aria-label={label}
      disabled={pending}
      value={value}
      className={`${controlClass} relative z-10 h-8 bg-surface text-xs`}
      onChange={(event) => {
        const next = event.target.value;
        setValue(next);
        startTransition(async () => {
          try {
            await movePosting(id, next);
          } catch {
            setValue(stage);
          }
        });
      }}
    >
      {STAGES.map((item) => (
        <option key={item.id} value={item.id}>
          {item.label}
        </option>
      ))}
    </select>
  );
}
