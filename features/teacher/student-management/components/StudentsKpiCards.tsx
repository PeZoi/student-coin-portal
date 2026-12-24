"use client";

import { memo } from "react";
import { Users, CheckCircle2, ShieldAlert, Coins } from "lucide-react";
import { useManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";

/**
 * 4 thẻ thống kê KPI tổng quan + Lọc nhanh 1 chạm
 */
export const StudentsKpiCards = memo(function StudentsKpiCards() {
  const {
    totalStudents,
    activeStudents,
    lockedPinStudents,
    totalCoins,
    statusFilter,
    setStatusFilter,
  } = useManageStudentsContext();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Tổng học sinh */}
      <button
        type="button"
        onClick={() => setStatusFilter("all")}
        className={`bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer min-w-0 ${
          statusFilter === "all"
            ? "border-[#0A62D6] ring-2 ring-[#0A62D6]/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Tổng HS</span>
            <span className="hidden sm:inline">Tổng học sinh</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Users className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {totalStudents}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">học sinh</span>
        </div>
      </button>

      {/* 2. Đang học */}
      <button
        type="button"
        onClick={() =>
          setStatusFilter(statusFilter === "active" ? "all" : "active")
        }
        className={`bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer min-w-0 ${
          statusFilter === "active"
            ? "border-emerald-500 ring-2 ring-emerald-500/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Đang học</span>
            <span className="hidden sm:inline">Đang học tập</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {activeStudents}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">em</span>
        </div>
      </button>

      {/* 3. Khóa PIN */}
      <button
        type="button"
        onClick={() =>
          setStatusFilter(statusFilter === "locked" ? "all" : "locked")
        }
        className={`bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer min-w-0 ${
          statusFilter === "locked"
            ? "border-rose-500 ring-2 ring-rose-500/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Khóa PIN</span>
            <span className="hidden sm:inline">Khóa mã PIN</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {lockedPinStudents}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">em</span>
        </div>
      </button>

      {/* 4. Tổng số xu */}
      <div className="bg-white p-3 sm:p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left min-w-0">
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Tổng xu</span>
            <span className="hidden sm:inline">Tổng số xu</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Coins className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1 sm:gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {totalCoins.toLocaleString("vi-VN")}
          </span>
          <span className="text-xs sm:text-sm font-semibold text-slate-500">xu</span>
        </div>
      </div>
    </div>
  );
});
