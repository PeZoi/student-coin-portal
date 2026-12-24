"use client";

import { memo } from "react";
import { Users, CheckCircle2, School, UserCheck } from "lucide-react";
import { useManageTeachersContext } from "@/features/teacher/teacher-management/contexts/ManageTeachersContext";

export const TeachersKpiCards = memo(function TeachersKpiCards() {
  const {
    totalTeachers,
    activeTeachers,
    lockedLoginTeachers,
    assignedTeachersCount,
    unassignedTeachersCount,
    statusFilter,
    assignmentFilter,
    setStatusFilter,
    setAssignmentFilter,
  } = useManageTeachersContext();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Tổng giáo viên */}
      <button
        type="button"
        onClick={() => {
          setStatusFilter("all");
          setAssignmentFilter("all");
        }}
        className={`bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer min-w-0 ${
          statusFilter === "all" && assignmentFilter === "all"
            ? "border-[#0A62D6]/50 ring-2 ring-[#0A62D6]/10"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Tổng GV</span>
            <span className="hidden sm:inline">Tổng giáo viên</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Users className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline justify-between gap-1.5 sm:gap-2 flex-wrap min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
              {totalTeachers}
            </span>
            <span className="hidden sm:inline text-sm font-semibold text-slate-500">
              giáo viên
            </span>
          </div>
          {lockedLoginTeachers > 0 && (
            <span className="text-[10px] sm:text-[11px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
              {lockedLoginTeachers} khóa
              <span className="hidden sm:inline"> ĐN</span>
            </span>
          )}
        </div>
      </button>

      {/* 2. Đang hoạt động */}
      <button
        type="button"
        onClick={() => setStatusFilter("active")}
        className={`bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer min-w-0 ${
          statusFilter === "active"
            ? "border-emerald-400 ring-2 ring-emerald-500/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Hoạt động</span>
            <span className="hidden sm:inline">Đang hoạt động</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {activeTeachers}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">
            giáo viên
          </span>
        </div>
      </button>

      {/* 3. Đã phân công lớp */}
      <button
        type="button"
        onClick={() => {
          if (statusFilter === "deleted") setStatusFilter("all");
          setAssignmentFilter(
            assignmentFilter === "assigned" ? "all" : "assigned"
          );
        }}
        className={`bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer min-w-0 ${
          assignmentFilter === "assigned"
            ? "border-[#0A62D6]/50 ring-2 ring-[#0A62D6]/10"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Đã gán lớp</span>
            <span className="hidden sm:inline">Đã phân công lớp</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <School className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {assignedTeachersCount}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">
            giáo viên
          </span>
        </div>
      </button>

      {/* 4. Chưa phân công */}
      <button
        type="button"
        onClick={() => {
          if (statusFilter === "deleted") setStatusFilter("all");
          setAssignmentFilter(
            assignmentFilter === "unassigned" ? "all" : "unassigned"
          );
        }}
        className={`bg-white p-3 sm:p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer min-w-0 ${
          assignmentFilter === "unassigned"
            ? "border-amber-400 ring-2 ring-amber-500/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-center sm:items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-[#475569] whitespace-nowrap truncate">
            <span className="sm:hidden">Chưa gán</span>
            <span className="hidden sm:inline">Chưa phân công</span>
          </span>
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <UserCheck className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
          </div>
        </div>
        <div className="mt-2 sm:mt-3 flex items-baseline gap-1.5 flex-wrap min-w-0">
          <span className="text-xl sm:text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {unassignedTeachersCount}
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-500">
            giáo viên
          </span>
        </div>
      </button>
    </div>
  );
});
