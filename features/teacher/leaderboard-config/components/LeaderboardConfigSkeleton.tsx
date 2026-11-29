export function LeaderboardConfigSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-slate-200 shrink-0" />
          <div className="space-y-2">
            <div className="h-6 w-56 rounded-lg bg-slate-200" />
            <div className="h-4 w-80 max-w-full rounded-lg bg-slate-100" />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-36 rounded-xl bg-slate-100" />
          <div className="h-10 w-32 rounded-xl bg-slate-200" />
        </div>
      </div>

      {/* Card 1: Cutoff Schedule Skeleton */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-200" />
          <div className="space-y-1.5">
            <div className="h-4 w-48 rounded bg-slate-200" />
            <div className="h-3 w-72 rounded bg-slate-100" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-24 rounded-xl bg-slate-100" />
          <div className="h-24 rounded-xl bg-slate-100" />
        </div>
        <div className="h-12 rounded-xl bg-slate-100" />
      </div>

      {/* Card 2: 3 Boards Reward Skeleton */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-200" />
            <div className="space-y-1.5">
              <div className="h-4 w-56 rounded bg-slate-200" />
              <div className="h-3 w-80 rounded bg-slate-100" />
            </div>
          </div>
          <div className="h-9 w-48 rounded-xl bg-slate-100" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="h-72 rounded-2xl bg-slate-100" />
          <div className="h-72 rounded-2xl bg-slate-100" />
          <div className="h-72 rounded-2xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
