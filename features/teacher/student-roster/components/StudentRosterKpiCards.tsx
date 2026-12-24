"use client";

import { memo } from "react";
import Image from "next/image";
import { Users, CheckCircle2, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { WHEEL_ASSETS } from "@/constants/wheel";
import { StudentRosterKpiSkeleton } from "./StudentRosterSkeleton";
import { useStudentRosterContext } from "../contexts/StudentRosterContext";

/**
 * 4 Thẻ thống kê KPI lớp học
 * - Cho phép click trực tiếp thẻ "Sĩ số lớp" và "Cần hỗ trợ PIN" để lọc nhanh danh sách
 */
export const StudentRosterKpiCards = memo(function StudentRosterKpiCards() {
  const { kpiData, isLoading, statusFilter, setStatusFilter } =
    useStudentRosterContext();
  const { totalStudents, totalCoins, completionRate, lockedPinCount } = kpiData;

  if (isLoading) {
    return <StudentRosterKpiSkeleton />;
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Sĩ số lớp (Click xem tất cả) */}
      <button
        type="button"
        onClick={() => setStatusFilter("all")}
        className={cn(
          "bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all hover:shadow-xs cursor-pointer min-w-0",
          statusFilter === "all"
            ? "border-[#0A62D6]/50 ring-2 ring-[#0A62D6]/10"
            : "border-[#E2E8F0] hover:border-slate-300"
        )}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Sĩ số</span>
            <span className="hidden sm:inline">Sĩ số lớp</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Users className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {totalStudents}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">học sinh</span>
        </div>
      </button>

      {/* 2. Tổng số dư xu lớp */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left transition-all hover:shadow-xs min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Tổng xu</span>
            <span className="hidden sm:inline">Tổng số dư xu lớp</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#FEF3C7] flex items-center justify-center shrink-0">
            <Image
              src={WHEEL_ASSETS.COIN}
              alt="Xu"
              width={22}
              height={22}
              unoptimized
              style={{ height: "auto" }}
              className="w-4 h-4 sm:w-5.5 sm:h-5.5 object-contain"
            />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1 sm:gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {totalCoins.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs sm:text-sm font-semibold text-slate-500">xu</span>
        </div>
      </div>

      {/* 3. Tỷ lệ hoàn thành bài tập */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left transition-all hover:shadow-xs min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Hoàn thành</span>
            <span className="hidden sm:inline">Hoàn thành bài tập</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {completionRate}%
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">tiến độ</span>
        </div>
      </div>

      {/* 4. Cần hỗ trợ mã PIN (Click lọc nhanh HS cần hỗ trợ PIN) */}
      <button
        type="button"
        onClick={() =>
          setStatusFilter(statusFilter === "locked" ? "all" : "locked")
        }
        className={cn(
          "bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all hover:shadow-xs cursor-pointer min-w-0",
          statusFilter === "locked"
            ? "border-rose-400 ring-2 ring-rose-400/20"
            : "border-[#E2E8F0] hover:border-rose-300"
        )}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Hỗ trợ PIN</span>
            <span className="hidden sm:inline">Cần hỗ trợ PIN</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {lockedPinCount}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">học sinh</span>
        </div>
      </button>
    </div>
  );
});
