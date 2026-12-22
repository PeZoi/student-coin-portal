/**
 * Pure Server Component Skeleton cho trang Tổng quan hệ thống Admin (Rule 9 AGENTS.md)
 */
export function AdminDashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-64 rounded-xl bg-slate-200" />
          <div className="h-4 w-80 rounded-lg bg-slate-100" />
        </div>
        <div className="h-9 w-28 rounded-xl bg-slate-200" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 rounded bg-slate-100" />
              <div className="h-10 w-10 rounded-xl bg-slate-100" />
            </div>
            <div className="h-8 w-20 rounded-lg bg-slate-200" />
            <div className="h-3 w-36 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-80 rounded-2xl bg-white border border-[#E2E8F0]" />
        <div className="h-80 rounded-2xl bg-white border border-[#E2E8F0]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-72 rounded-2xl bg-white border border-[#E2E8F0]" />
        <div className="h-72 rounded-2xl bg-white border border-[#E2E8F0]" />
      </div>
    </div>
  );
}
