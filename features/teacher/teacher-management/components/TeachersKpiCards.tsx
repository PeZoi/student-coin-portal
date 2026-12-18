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
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Tổng giáo viên */}
      <button
        type="button"
        onClick={() => {
          setStatusFilter("all");
          setAssignmentFilter("all");
        }}
        className={`bg-white p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer ${
          statusFilter === "all" && assignmentFilter === "all"
            ? "border-[#0A62D6]/50 ring-2 ring-[#0A62D6]/10"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Tổng giáo viên
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
              {totalTeachers}
            </span>
            <span className="text-sm font-semibold text-slate-500">
              giáo viên
            </span>
          </div>
          {lockedLoginTeachers > 0 && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
              {lockedLoginTeachers} khóa ĐN
            </span>
          )}
        </div>
      </button>

      {/* 2. Đang hoạt động */}
      <button
        type="button"
        onClick={() => setStatusFilter("active")}
        className={`bg-white p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer ${
          statusFilter === "active"
            ? "border-emerald-400 ring-2 ring-emerald-500/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Đang hoạt động
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {activeTeachers}
          </span>
          <span className="text-sm font-semibold text-slate-500">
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
        className={`bg-white p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer ${
          assignmentFilter === "assigned"
            ? "border-[#0A62D6]/50 ring-2 ring-[#0A62D6]/10"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Đã phân công lớp
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <School className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {assignedTeachersCount}
          </span>
          <span className="text-sm font-semibold text-slate-500">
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
        className={`bg-white p-5 rounded-2xl border shadow-2xs text-left transition-all cursor-pointer ${
          assignmentFilter === "unassigned"
            ? "border-amber-400 ring-2 ring-amber-500/15"
            : "border-[#E2E8F0] hover:border-slate-300"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-[#475569]">
            Chưa phân công
          </span>
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0A62D6] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="text-3xl font-heading font-extrabold text-[#0F172A] tracking-tight tabular-nums">
            {unassignedTeachersCount}
          </span>
          <span className="text-sm font-semibold text-slate-500">
            giáo viên
          </span>
        </div>
      </button>
    </div>
  );
});
