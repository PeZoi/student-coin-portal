"use client";

import { memo } from "react";
import { Coins, Crown, TrendingUp, Users } from "lucide-react";
import { StudentDisplayName } from "@/components/ui/StudentDisplayName";
import { useLeaderboardContext } from "../contexts/LeaderboardContext";

/**
 * 4 Thẻ KPI tổng quan kỳ xếp hạng
 */
export const LeaderboardKpiCards = memo(function LeaderboardKpiCards() {
  const { computed } = useLeaderboardContext();
  const top1 = computed.topCoinsBoard[0];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Tổng học sinh tham gia */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">HS xếp hạng</span>
            <span className="hidden sm:inline">Học sinh xếp hạng</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Users className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {computed.totalStudents}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">em</span>
        </div>
      </div>

      {/* 2. Tổng xu tích lũy trong tháng */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Tổng xu</span>
            <span className="hidden sm:inline">Tổng xu kiếm được</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Coins className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1 sm:gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {computed.totalEarnedCoins.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs sm:text-sm font-semibold text-slate-500">xu</span>
        </div>
      </div>

      {/* 3. Dẫn đầu bảng vàng */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Dẫn đầu</span>
            <span className="hidden sm:inline">Dẫn đầu tháng này</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Crown className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 min-w-0">
          <p className="text-base sm:text-xl font-heading font-extrabold text-[#0F172A] tracking-tight truncate">
            {top1 ? <StudentDisplayName name={top1.fullName} /> : "Chưa có"}
          </p>
          {top1 && (
            <p className="text-[11px] sm:text-xs font-bold text-amber-700 mt-0.5 tabular-nums whitespace-nowrap">
              {top1.currentMonthCoins.toLocaleString("vi-VN")} xu
            </p>
          )}
        </div>
      </div>

      {/* 4. Học sinh vượt phong độ tháng trước */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Tiến bộ</span>
            <span className="hidden sm:inline">Học sinh tiến bộ</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <TrendingUp className="w-3.5 h-3.5 sm:w-5 sm:h-5" aria-hidden="true" />
          </div>
        </div>
        {computed.hasPreviousMonthData ? (
          <div className="mt-2 sm:mt-3 flex items-baseline gap-1 sm:gap-1.5 flex-wrap min-w-0">
            <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
              {computed.improvedStudentsCount}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-500 tabular-nums whitespace-nowrap">
              / {computed.totalStudents}
              <span className="hidden sm:inline"> em</span>
            </span>
          </div>
        ) : (
          <div className="mt-2 sm:mt-3">
            <p className="text-sm sm:text-base font-heading font-bold text-slate-500 whitespace-nowrap truncate">
              <span className="sm:hidden">Chưa mở</span>
              <span className="hidden sm:inline">Chưa mở đối chiếu</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
});
