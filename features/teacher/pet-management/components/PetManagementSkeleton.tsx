/**
 * Skeleton thuần Server Component cho trang Quản lý Thú cưng
 * - Hiển thị trong <Suspense fallback={<PetManagementSkeleton />} />
 */
export function PetManagementSkeleton() {
  return (
    <div className="space-y-6 pb-16 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-64 bg-slate-200 rounded-xl" />
          <div className="h-4 w-96 max-w-full bg-slate-100 rounded-lg" />
        </div>
        <div className="h-10 w-40 bg-slate-200 rounded-xl" />
      </div>

      {/* 4 KPI Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="bg-white p-5 rounded-2xl border border-[#E2E8F0] space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-24 bg-slate-100 rounded" />
              <div className="w-10 h-10 rounded-xl bg-slate-100" />
            </div>
            <div className="h-8 w-20 bg-slate-200 rounded-lg" />
          </div>
        ))}
      </div>

      {/* Tabs Skeleton */}
      <div className="h-12 w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl p-1.5 flex gap-2">
        <div className="flex-1 bg-slate-100 rounded-xl" />
        <div className="flex-1 bg-slate-100 rounded-xl" />
        <div className="flex-1 bg-slate-100 rounded-xl" />
      </div>

      {/* Grid Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-36 bg-slate-200 rounded" />
                <div className="h-3.5 w-24 bg-slate-100 rounded" />
              </div>
            </div>
            <div className="h-10 bg-slate-100 rounded-xl" />
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="h-6 w-24 bg-slate-200 rounded-lg" />
              <div className="h-8 w-24 bg-slate-100 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
