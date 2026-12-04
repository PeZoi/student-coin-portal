/**
 * Pure Server Component Skeleton cho trang Nhiệm vụ Học sinh
 * - Không chứa 'use client' (Quy tắc 9 AGENTS.md)
 */
export function MissionsSkeleton() {
  return (
    <div className="relative w-full h-full flex-1 flex flex-col items-center justify-start px-2 sm:px-4 pt-1 pb-4 min-h-0 overflow-hidden animate-pulse">
      <div className="w-full max-w-5xl flex items-center justify-start mb-2 pt-0.5 px-1 sm:px-2">
        <div className="h-9 w-24 rounded-xl bg-white/60 border border-white/50" />
      </div>

      <div className="w-full max-w-[min(96vw,1040px)] flex-1 flex items-center justify-center">
        <div className="w-full h-[min(760px,calc(100dvh-110px))] rounded-3xl bg-[#FDF8EA]/85 border-4 border-amber-800/20 shadow-xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cột trái */}
          <div className="flex flex-col gap-3">
            <div className="h-9 w-48 mx-auto rounded-xl bg-amber-900/15" />
            <div className="grid grid-cols-3 gap-1.5">
              <div className="h-8 rounded-full bg-sky-200/70" />
              <div className="h-8 rounded-full bg-amber-900/10" />
              <div className="h-8 rounded-full bg-amber-900/10" />
            </div>
            <div className="space-y-2.5 pt-1">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-16 rounded-xl bg-white/80 border border-amber-900/10 p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-amber-200/50 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-3/4 rounded bg-amber-950/15" />
                      <div className="h-2.5 w-1/2 rounded bg-amber-950/10" />
                    </div>
                  </div>
                  <div className="h-4 w-12 rounded bg-amber-300/40 shrink-0" />
                </div>
              ))}
            </div>
          </div>

          {/* Cột phải (Desktop) */}
          <div className="hidden lg:flex flex-col justify-between gap-4 border-l border-amber-900/10 pl-6">
            <div className="space-y-3">
              <div className="h-9 w-48 mx-auto rounded-xl bg-amber-900/15" />
              <div className="h-5 w-4/5 rounded bg-amber-950/15" />
              <div className="h-3.5 w-1/2 rounded bg-amber-950/10" />
              <div className="h-20 w-full rounded-xl bg-white/70 border border-amber-900/10" />
            </div>
            <div className="space-y-3">
              <div className="h-36 w-full rounded-2xl border-2 border-dashed border-amber-300/70 bg-white/60" />
              <div className="h-11 w-full rounded-xl bg-emerald-400/50" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
