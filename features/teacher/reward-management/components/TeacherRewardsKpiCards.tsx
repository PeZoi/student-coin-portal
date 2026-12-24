"use client";

import { memo } from "react";
import Image from "next/image";
import { Gift, Clock, CheckCircle2, Coins } from "lucide-react";
import { cn } from "@/lib/utils";
import { ExchangeRequestStatus } from "@/constants/rewards";
import { useTeacherRewardsContext } from "../contexts/TeacherRewardsContext";

/**
 * 4 Thẻ thống kê KPI trang Đổi quà
 * - Cho phép bấm trực tiếp vào 3 thẻ đầu để lọc nhanh danh sách (Tất cả / Chờ duyệt / Đã duyệt)
 */
export const TeacherRewardsKpiCards = memo(function TeacherRewardsKpiCards() {
  const {
    counts,
    totalCoinsExchanged,
    totalVndAmount,
    statusFilter,
    setStatusFilter,
  } = useTeacherRewardsContext();

  const handleToggleStatus = (
    target: "all" | typeof ExchangeRequestStatus.PENDING | typeof ExchangeRequestStatus.COMPLETED
  ) => {
    setStatusFilter(statusFilter === target && target !== "all" ? "all" : target);
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Tổng yêu cầu */}
      <button
        type="button"
        onClick={() => handleToggleStatus("all")}
        className={cn(
          "bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all hover:shadow-xs cursor-pointer min-w-0",
          statusFilter === "all"
            ? "border-[#0A62D6]/50 ring-2 ring-[#0A62D6]/10"
            : "border-[#E2E8F0] hover:border-slate-300"
        )}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Tổng đơn</span>
            <span className="hidden sm:inline">Tổng yêu cầu</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Gift className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {counts.all}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">lượt đổi</span>
        </div>
      </button>

      {/* 2. Chờ xét duyệt (Pending) */}
      <button
        type="button"
        onClick={() => handleToggleStatus(ExchangeRequestStatus.PENDING)}
        className={cn(
          "bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all hover:shadow-xs cursor-pointer min-w-0",
          statusFilter === ExchangeRequestStatus.PENDING
            ? "border-amber-400 ring-2 ring-amber-400/20"
            : "border-[#E2E8F0] hover:border-amber-300"
        )}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Chờ duyệt</span>
            <span className="hidden sm:inline">Chờ xét duyệt</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Clock className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#B45309] tracking-tight tabular-nums">
            {counts.pending}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">chờ cô duyệt</span>
        </div>
      </button>

      {/* 3. Đã duyệt (Completed) */}
      <button
        type="button"
        onClick={() => handleToggleStatus(ExchangeRequestStatus.COMPLETED)}
        className={cn(
          "bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all hover:shadow-xs cursor-pointer min-w-0",
          statusFilter === ExchangeRequestStatus.COMPLETED
            ? "border-emerald-400 ring-2 ring-emerald-400/20"
            : "border-[#E2E8F0] hover:border-emerald-300"
        )}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            Đã duyệt
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#15803D] tracking-tight tabular-nums">
            {counts.completed}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">thành công</span>
        </div>
      </button>

      {/* 4. Tổng giá trị quy đổi */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left transition-all hover:shadow-xs min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <div className="min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-[#475569] block whitespace-nowrap truncate">
              <span className="sm:hidden">Tổng giá trị</span>
              <span className="hidden sm:inline">Tổng giá trị quy đổi</span>
            </span>
            <span className="hidden sm:inline text-[11px] text-slate-400 font-medium">
              (Chờ duyệt & Đã duyệt)
            </span>
          </div>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Coins className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 min-w-0">
          <div className="flex items-baseline gap-0.5 sm:gap-1 flex-wrap min-w-0">
            <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
              {totalVndAmount.toLocaleString("vi-VN")}
            </span>
            <span className="text-xs sm:text-sm font-bold text-slate-500">đ</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 mt-1 text-xs font-bold text-amber-600">
            <Image
              src="/coin.webp"
              alt="Xu"
              width={16}
              height={16}
              unoptimized
              style={{ height: "auto" }}
              className="w-4"
            />
            <span>{totalCoinsExchanged.toLocaleString("vi-VN")} xu</span>
          </div>
        </div>
      </div>
    </div>
  );
});
