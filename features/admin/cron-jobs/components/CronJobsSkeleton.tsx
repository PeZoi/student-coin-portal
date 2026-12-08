export function CronJobsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-60 rounded-lg bg-slate-200" />
          <div className="h-4 w-96 max-w-full rounded bg-slate-100" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-10 w-28 rounded-xl bg-slate-200" />
          <div className="h-10 w-36 rounded-xl bg-slate-200" />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="bg-white p-5 rounded-2xl border border-[#E2E8F0] h-32"
          >
            <div className="flex justify-between">
              <div className="h-4 w-28 rounded bg-slate-200" />
              <div className="w-10 h-10 rounded-xl bg-slate-100" />
            </div>
            <div className="h-8 w-20 rounded bg-slate-200 mt-4" />
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-4">
        <div className="flex flex-wrap justify-between gap-3">
          <div className="h-10 w-72 rounded-xl bg-slate-100" />
          <div className="h-10 w-64 rounded-xl bg-slate-100" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="h-16 rounded-xl bg-slate-50" />
          ))}
        </div>
      </div>
    </div>
  );
}
