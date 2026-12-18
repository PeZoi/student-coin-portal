"use client";

import { memo, useMemo } from "react";
import { Search, X, RotateCw, Filter, UserCheck, RotateCcw } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import {
  TeacherSelect,
  TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import {
  AssignmentFilter,
  StatusFilter,
} from "@/features/teacher/class-management/types";
import { useTeacherClassesContext } from "@/features/teacher/class-management/contexts/TeacherClassesContext";

export const ClassesToolbar = memo(function ClassesToolbar() {
  const {
    statusFilter,
    setStatusFilter,
    assignmentFilter,
    setAssignmentFilter,
    searchQuery,
    setSearchQuery,
    hasActiveFilter,
    handleResetFilter,
    totalClasses,
    activeClasses,
    inactiveClasses,
    unassignedClasses,
    deletedClasses,
    isAdmin,
    handleRefresh,
    isRefreshing,
  } = useTeacherClassesContext();

  const statusFilterOptions: TeacherSelectOption[] = useMemo(
    () => [
      { label: "Tất cả trạng thái", value: "all", badge: `${totalClasses}` },
      { label: "Đang hoạt động", value: "active", badge: `${activeClasses}` },
      { label: "Tạm ẩn", value: "inactive", badge: `${inactiveClasses}` },
    ],
    [totalClasses, activeClasses, inactiveClasses]
  );

  const assignmentFilterOptions: TeacherSelectOption[] = useMemo(
    () => [
      { label: "Mọi phân công GV", value: "all" },
      {
        label: "Đã có giáo viên",
        value: "assigned",
        badge: `${Math.max(0, totalClasses - unassignedClasses)}`,
      },
      {
        label: "Chưa có giáo viên",
        value: "unassigned",
        badge: `${unassignedClasses}`,
      },
    ],
    [totalClasses, unassignedClasses]
  );

  return (
    <div className="p-3 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
      {/* 1. Bên trái: Select Trạng thái + Select Phân công GV + Nút Đã xóa */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="w-full sm:w-52 shrink-0">
          <TeacherSelect
            icon={<Filter className="w-3.5 h-3.5 text-slate-500" />}
            size="sm"
            options={statusFilterOptions}
            value={statusFilter === "deleted" ? "" : statusFilter}
            placeholder={
              statusFilter === "deleted" ? "Lọc trạng thái" : undefined
            }
            onChange={(val) => setStatusFilter(val as StatusFilter)}
          />
        </div>

        {statusFilter !== "deleted" && (
          <div className="w-full sm:w-52 shrink-0">
            <TeacherSelect
              icon={<UserCheck className="w-3.5 h-3.5 text-slate-500" />}
              size="sm"
              options={assignmentFilterOptions}
              value={assignmentFilter}
              onChange={(val) => setAssignmentFilter(val as AssignmentFilter)}
            />
          </div>
        )}

        {isAdmin && (
          <button
            type="button"
            onClick={() => setStatusFilter("deleted")}
            className={`h-10 px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
              statusFilter === "deleted"
                ? "bg-rose-600 text-white shadow-2xs"
                : "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80"
            }`}
          >
            Đã xóa ({deletedClasses})
          </button>
        )}

        {hasActiveFilter && (
          <Tooltip content="Đặt lại toàn bộ bộ lọc & sắp xếp" side="top">
            <button
              type="button"
              onClick={handleResetFilter}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          </Tooltip>
        )}
      </div>

      {/* 2. Bên phải: Ô Tìm kiếm & Nút làm mới */}
      <div className="flex items-center gap-2 w-full lg:w-auto shrink-0">
        <div className="relative flex-1 lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên lớp hoặc giáo viên..."
            className="w-full h-10 pl-9 pr-8 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-[#0F172A] placeholder-slate-400 transition-all focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20"
          />
          {searchQuery.length > 0 && (
            <Tooltip content="Xóa từ khóa tìm kiếm" side="top">
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="w-5 h-5 absolute right-2 top-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </Tooltip>
          )}
        </div>

        <Tooltip
          content={isRefreshing ? "Đang đồng bộ..." : "Làm mới danh sách lớp"}
          side="top"
        >
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="w-10 h-10 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 hover:text-[#0A62D6] hover:border-[#0A62D6]/40 flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-2xs disabled:opacity-50"
          >
            <RotateCw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[#0A62D6]" : ""}`}
            />
          </button>
        </Tooltip>
      </div>
    </div>
  );
});
