import Image from "next/image";

/**
 * Pure Server Component Skeleton cho trang Nhiệm vụ Học sinh
 * - Khớp 100% bố cục 1 quyển sổ đơn (`book-mobile.svg`) trên cả Desktop & Mobile
 * - Không chứa 'use client' (Quy tắc 9 AGENTS.md)
 */
export function MissionsSkeleton() {
  return (
    <div className="relative w-full h-full flex-1 flex flex-col items-center justify-start px-2 sm:px-4 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] min-h-0 overflow-hidden select-none">
      {/* Nút quay lại */}
      <div className="relative z-30 w-full max-w-5xl flex items-center justify-start mb-1 sm:mb-2 flex-shrink-0 pt-0.5 px-1 sm:px-2">
        <div className="h-9 w-24 rounded-full bg-amber-300/60 border border-amber-400/50 animate-pulse" />
      </div>

      {/* Khung sổ tay 1 trang đồng bộ desktop & mobile */}
      <div className="relative z-10 w-full flex-1 flex flex-col items-center justify-start lg:justify-center min-h-0 overflow-hidden">
        <div className="relative h-full w-auto max-h-[min(740px,calc(100dvh-55px))] max-w-[min(96vw,480px)] lg:max-h-[min(900px,calc(100dvh-76px))] lg:max-w-[min(94vw,600px)] aspect-[725/1080] mx-auto select-none min-h-0">
          <div className="absolute inset-0 z-0 pointer-events-none select-none transform-gpu will-change-transform">
            <Image
              src="/book/book-mobile.svg"
              alt="Khung sổ tay bài tập"
              fill
              priority
              unoptimized
              className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_16px_36px_rgba(0,18,50,0.35)] lg:drop-shadow-[0_24px_48px_rgba(0,18,50,0.38)]"
            />
          </div>

          <div
            style={{ top: "12.5%", bottom: "12%", left: "8.5%", right: "10.5%" }}
            className="absolute flex flex-col z-10 px-2.5 lg:px-3 py-1 lg:py-1.5 overflow-hidden min-h-0 gap-2 animate-pulse"
          >
            {/* Biển gỗ tiêu đề */}
            <div className="h-9 w-44 sm:w-52 mx-auto rounded-2xl bg-amber-800/20 flex-shrink-0" />

            {/* 3 Tab filter: Còn hạn - Đã nộp - Chưa nộp */}
            <div className="flex items-center gap-1.5 w-full bg-amber-900/10 p-1 rounded-full border border-amber-900/10 flex-shrink-0">
              <div className="flex-1 h-7.5 rounded-full bg-sky-300/70" />
              <div className="flex-1 h-7.5 rounded-full bg-amber-900/10" />
              <div className="flex-1 h-7.5 rounded-full bg-amber-900/10" />
            </div>

            {/* Danh sách thẻ bài tập skeleton */}
            <div className="flex-1 flex flex-col gap-2.5 pt-0.5 overflow-hidden min-h-0">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="h-[64px] rounded-xl bg-white/80 border-[1.5px] border-amber-200/80 border-b-[3px] border-b-amber-300/70 p-2.5 flex items-center justify-between gap-2.5 flex-shrink-0"
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <div className="w-7.5 h-7.5 rounded-lg bg-amber-200/60 shrink-0" />
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="h-3.5 w-3/4 rounded bg-amber-950/15" />
                      <div className="h-2.5 w-1/2 rounded bg-amber-950/10" />
                    </div>
                  </div>
                  <div className="h-4 w-11 rounded-full bg-amber-300/50 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
