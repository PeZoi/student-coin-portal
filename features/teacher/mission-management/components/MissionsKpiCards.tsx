"use client";

import { memo } from "react";
import Image from "next/image";
import { ListTodo, CheckCircle2, FileCheck2 } from "lucide-react";
import { MISSION_MEDIA_PATHS } from "../constants";
import { useManageMissionsContext } from "../contexts/ManageMissionsContext";

/**
 * 4 Thẻ thống kê KPI trang Giao bài tập
 */
export const MissionsKpiCards = memo(function MissionsKpiCards() {
  const {
    activeMissionsCount,
    recentMissionsCount,
    totalMissions,
    expiredMissionsCount,
    averageCompletionPercent,
    totalSubmittedSum,
    totalAssignedStudentsSum,
    pendingReviewTotal,
    totalCoinsAwardedAll,
    isLoading,
  } = useManageMissionsContext();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs"
          >
            <div className="flex items-center sm:items-start justify-between gap-2">
              <div className="h-4 w-20 sm:w-28 bg-slate-100 rounded-md" />
              <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-slate-100 shrink-0" />
            </div>
            <div className="mt-3 sm:mt-4 flex items-baseline gap-2">
              <div className="h-7 sm:h-8 w-14 sm:w-16 bg-slate-200 rounded-lg" />
              <div className="hidden sm:block h-4 w-12 bg-slate-100 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Đang mở nhận bài */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Đang mở</span>
            <span className="hidden sm:inline">Đang mở nhận bài</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <ListTodo className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1 sm:gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {activeMissionsCount}
          </span>
          <span className="text-xs sm:text-sm font-semibold text-slate-500 tabular-nums whitespace-nowrap">
            / {recentMissionsCount ?? totalMissions}
            <span className="hidden sm:inline"> bài tập</span>
          </span>
          {expiredMissionsCount > 0 && (
            <span className="hidden sm:inline-flex ml-auto text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80">
              {expiredMissionsCount} Quá hạn
            </span>
          )}
        </div>
      </div>

      {/* 2. Tỷ lệ hoàn thành trung bình */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Tiến độ</span>
            <span className="hidden sm:inline">Tiến độ làm bài</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1 sm:gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {averageCompletionPercent}%
          </span>
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500 tabular-nums whitespace-nowrap">
            ({totalSubmittedSum}/{totalAssignedStudentsSum}
            <span className="hidden sm:inline"> lượt</span>)
          </span>
        </div>
      </div>

      {/* 3. Bài nộp chờ cô duyệt */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Chờ duyệt</span>
            <span className="hidden sm:inline">Bài chờ cô duyệt</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {pendingReviewTotal}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">bài nộp</span>
        </div>
      </div>

      {/* 4. Tổng xu đã phát thưởng */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Tổng xu</span>
            <span className="hidden sm:inline">Tổng xu đã thưởng</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-amber-50/90 border border-amber-200/60 flex items-center justify-center shrink-0">
            <Image
              src={MISSION_MEDIA_PATHS.WHEEL_COIN_ICON}
              alt="Xu thưởng"
              width={22}
              height={22}
              unoptimized
              style={{ height: "auto" }}
              className="w-4 h-4 sm:w-5.5 sm:h-5.5 object-contain drop-shadow-2xs"
            />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1 sm:gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {totalCoinsAwardedAll.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs sm:text-sm font-semibold text-slate-500">xu</span>
        </div>
      </div>
    </div>
  );
});
