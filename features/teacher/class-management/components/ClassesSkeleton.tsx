/**
 * Component Skeleton thuần UI cho trang Quản lý lớp học
 * - Server Component tĩnh (không 'use client', không hook, không gọi API)
 * - Dùng làm Suspense fallback trong lúc Server stream dữ liệu xuống
 */
export function ClassesSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      {/* 1. Header Trang Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="h-8 w-48 max-w-full bg-slate-200 rounded-xl" />
          <div className="h-4 w-72 max-w-full bg-slate-100 rounded-md mt-2" />
        </div>
        <div className="h-10 w-full sm:w-36 bg-slate-200 rounded-xl shrink-0" />
      </div>

      {/* 2. Thẻ Thống kê KPI Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center sm:items-start justify-between gap-2">
              <div className="h-4 w-20 sm:w-24 bg-slate-100 rounded-md" />
              <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-slate-100 shrink-0" />
            </div>
            <div className="mt-3 sm:mt-4 flex items-baseline gap-2">
              <div className="h-7 sm:h-8 w-12 sm:w-14 bg-slate-200 rounded-lg" />
              <div className="hidden sm:block h-4 w-8 bg-slate-100 rounded-md" />
            </div>
          </div>
        ))}
      </div>

      {/* 3. Toolbar & Danh sách Skeleton */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Toolbar Skeleton */}
        <div className="p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="h-10 w-24 bg-slate-200 rounded-xl" />
            <div className="h-10 w-32 bg-slate-100 rounded-xl" />
            <div className="h-10 w-28 sm:w-36 bg-slate-100 rounded-xl" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-10 w-full sm:w-64 bg-slate-100 rounded-xl" />
            <div className="h-10 w-10 bg-slate-100 rounded-xl shrink-0" />
          </div>
        </div>

        {/* Đường phân cách */}
        <div className="border-b border-slate-200" />

        {/* Table Rows Skeleton */}
        <div className="p-4 sm:p-6 space-y-4">
          {[1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between py-3 border-b border-slate-100 last:border-b-0 gap-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-4 w-36 bg-slate-200 rounded-md" />
                  <div className="h-3 w-20 bg-slate-100 rounded-md" />
                </div>
              </div>

              <div className="hidden sm:block h-4 w-20 bg-slate-100 rounded-md" />
              <div className="hidden md:block h-6 w-28 bg-slate-100 rounded-lg" />
              <div className="h-6 w-24 bg-slate-100 rounded-full" />
              <div className="h-8 w-8 bg-slate-100 rounded-xl shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
