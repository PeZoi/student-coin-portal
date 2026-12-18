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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Sĩ số lớp (Click xem tất cả) */}
      <button
        type="button"
        onClick={() => setStatusFilter("all")}
        className={cn(
          "bg-white p-5 rounded-2xl border shadow-2xs text-left transition-all hover:shadow-xs cursor-pointer",
          statusFilter === "all"
            ? "border-[#0A62D6]/50 ring-2 ring-[#0A62D6]/10"
            : "border-[#E2E8F0] hover:border-slate-300"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Sĩ số lớp
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight">
            {totalStudents}
          </span>
          <span className="text-sm font-semibold text-slate-500">học sinh</span>
        </div>
      </button>

      {/* 2. Tổng số dư xu lớp */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left transition-all hover:shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tổng số dư xu lớp
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] flex items-center justify-center shrink-0">
            <Image
              src={WHEEL_ASSETS.COIN}
              alt="Xu"
              width={22}
              height={22}
              unoptimized
              style={{ height: "auto" }}
              className="w-5.5 h-5.5 object-contain"
            />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight">
            {totalCoins.toLocaleString("vi-VN")}
          </span>
          <span className="text-sm font-semibold text-slate-500">xu</span>
        </div>
      </div>

      {/* 3. Tỷ lệ hoàn thành bài tập */}
      <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-2xs text-left transition-all hover:shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Hoàn thành bài tập
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight">
            {completionRate}%
          </span>
          <span className="text-sm font-semibold text-slate-500">tiến độ</span>
        </div>
      </div>

      {/* 4. Cần hỗ trợ mã PIN (Click lọc nhanh HS cần hỗ trợ PIN) */}
      <button
        type="button"
        onClick={() =>
          setStatusFilter(statusFilter === "locked" ? "all" : "locked")
        }
        className={cn(
          "bg-white p-5 rounded-2xl border shadow-2xs text-left transition-all hover:shadow-xs cursor-pointer",
          statusFilter === "locked"
            ? "border-rose-400 ring-2 ring-rose-400/20"
            : "border-[#E2E8F0] hover:border-rose-300"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Cần hỗ trợ PIN
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight">
            {lockedPinCount}
          </span>
          <span className="text-sm font-semibold text-slate-500">học sinh</span>
        </div>
      </button>
    </div>
  );
});
