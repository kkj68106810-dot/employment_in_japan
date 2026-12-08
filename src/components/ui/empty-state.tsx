export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-surface/70 px-6 py-16 text-center">
      <div className="mb-4 grid size-11 place-items-center rounded-lg border border-line bg-raised text-accent" aria-hidden>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="2" width="16" height="16" rx="3.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M6.5 10h7M10 6.5v7" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </div>
      <h2 className="text-base font-medium tracking-tight">{title}</h2>
      <p className="mt-1 max-w-sm text-sm leading-6 text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
