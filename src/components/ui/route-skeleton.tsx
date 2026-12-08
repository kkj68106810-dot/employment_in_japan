export function RouteSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-4" aria-hidden>
      <div className="h-4 w-24 rounded bg-raised" />
      <div className="h-8 w-48 rounded-md bg-raised" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-44 rounded-xl border border-line bg-surface" />
        ))}
      </div>
    </div>
  );
}
