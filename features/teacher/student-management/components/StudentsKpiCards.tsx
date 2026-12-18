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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Tổng học sinh */}
      <button
        type="button"
        onClick={() => setStatusFilter("all")}
        className={`bg-white p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer ${
          statusFilter === "all"
            ? "border-[#0A62D6] ring-2 ring-[#0A62D6]/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tổng học sinh
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {totalStudents}
          </span>
          <span className="text-sm font-semibold text-slate-500">học sinh</span>
        </div>
      </button>

      {/* 2. Đang học */}
      <button
        type="button"
        onClick={() =>
          setStatusFilter(statusFilter === "active" ? "all" : "active")
        }
        className={`bg-white p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer ${
          statusFilter === "active"
            ? "border-emerald-500 ring-2 ring-emerald-500/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Đang học tập
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {activeStudents}
          </span>
          <span className="text-sm font-semibold text-slate-500">em</span>
        </div>
      </button>

      {/* 3. Khóa PIN */}
      <button
        type="button"
        onClick={() =>
          setStatusFilter(statusFilter === "locked" ? "all" : "locked")
        }
        className={`bg-white p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer ${
          statusFilter === "locked"
            ? "border-rose-500 ring-2 ring-rose-500/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Khóa mã PIN
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {lockedPinStudents}
          </span>
          <span className="text-sm font-semibold text-slate-500">em</span>
        </div>
      </button>

      {/* 4. Tổng số xu */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tổng số xu
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {totalCoins.toLocaleString("vi-VN")}
          </span>
          <span className="text-sm font-semibold text-slate-500">xu</span>
        </div>
      </div>
    </div>
  );
});
