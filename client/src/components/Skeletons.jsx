export function ProjectCardSkeleton() {
  return (
    <div className="card animate-pulse overflow-hidden">
      <div className="h-1.5 bg-slate-200 dark:bg-slate-800" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800" />
        <div className="flex gap-1">
          <div className="h-7 w-7 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-7 w-7 rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}

export function BoardSkeleton() {
  return (
    <div className="flex flex-1 gap-4 overflow-hidden px-4 pb-4 sm:px-6">
      {[3, 2, 2, 1].map((n, i) => (
        <div key={i} className="w-72 shrink-0 animate-pulse rounded-xl bg-slate-100 p-3 dark:bg-slate-900/60 sm:w-80">
          <div className="mb-3 h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-2">
            {Array.from({ length: n }).map((_, j) => (
              <div key={j} className="h-20 rounded-xl bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}