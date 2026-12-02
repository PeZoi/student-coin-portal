import { DashboardBackgroundDecor } from "@/features/student/dashboard/components/DashboardBackgroundDecor";

export function NotificationsSkeleton() {
  return (
    <div className="relative w-full flex-1 flex flex-col items-center justify-start px-3 sm:px-6 lg:px-8 pt-2 pb-14 sm:pt-3 sm:pb-20 min-h-full select-none">
      <DashboardBackgroundDecor />

      <div className="relative z-30 w-full max-w-5xl flex items-center justify-between gap-2 mb-4 pt-0.5 px-0.5 sm:px-1">
        <div className="h-9 w-24 rounded-full bg-white/25 animate-pulse" />
        <div className="h-9 w-44 rounded-full bg-white/25 animate-pulse" />
      </div>

      <div className="relative z-20 w-full max-w-5xl space-y-5">
        <div className="rounded-[24px] sm:rounded-[28px] bg-[#1868CE]/80 border-2 border-sky-200/45 p-5 sm:p-6">
          <div className="h-7 w-52 rounded-xl bg-white/25 animate-pulse mb-3" />
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-9 w-24 rounded-full bg-white/20 animate-pulse"
              />
            ))}
          </div>
        </div>

        <div className="rounded-[24px] sm:rounded-[30px] bg-[#1868CE]/80 border-2 sm:border-4 border-sky-200/50 p-4 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-white/90 animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
