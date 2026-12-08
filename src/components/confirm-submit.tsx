"use client";

import { dangerButtonClass } from "@/components/classes";

export function ConfirmSubmit({
  action,
  id,
  label,
  confirmMessage,
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  label: string;
  confirmMessage: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={dangerButtonClass}>
        {label}
      </button>
    </form>
  );
}
