"use client";

import { useMemo } from "react";
import { RotateCcw, Search, X } from "lucide-react";
import { TeacherSelect, TeacherSelectOption } from "@/components/ui/TeacherSelect";
import { cn } from "@/lib/utils";
import { useReportConfigContext } from "../contexts/ReportConfigContext";
import { ReportRuleStatusFilter } from "../types";

export function ReportConfigToolbar() {
  const {
    rules,
    classes,
    statusFilter,
    setStatusFilter,
    selectedClassFilter,
    setSelectedClassFilter,
    searchQuery,
    setSearchQuery,
    handleResetFilters,
  } = useReportConfigContext();

  const enabledCount = rules.filter((r) => r.enabled).length;
  const disabledCount = rules.length - enabledCount;

  const tabs: {
    id: ReportRuleStatusFilter;
    label: string;
    count: number;
  }[] = [
    { id: "all", label: "Tất cả", count: rules.length },
    { id: "enabled", label: "Đang bật", count: enabledCount },
    { id: "disabled", label: "Đang tắt", count: disabledCount },
  ];

  const classFilterOptions: TeacherSelectOption[] = useMemo(
    () => [
      { value: "all", label: "Tất cả các lớp" },
      ...classes.map((c) => ({
        value: c.id,
        label: c.class_name,
        badge: `${c.student_count} HS`,
      })),
    ],
    [classes]
  );

  const hasFilter =
    statusFilter !== "all" ||
    selectedClassFilter !== "all" ||
    Boolean(searchQuery.trim());

  return (
    <div className="border-b border-[#E2E8F0]">
      {/* Hàng 1: Tab gạch chân chuẩn hệ thống (không scroll) */}
      <div className="px-4 sm:px-6 border-b border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-1">
        {tabs.map((tab) => {
          const isActive = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                "relative py-3.5 text-sm font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-2 border-b-2",
                isActive
                  ? "text-[#0A62D6] border-[#0A62D6]"
                  : "text-slate-500 border-transparent hover:text-[#0F172A]"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums",
                  isActive
                    ? "bg-[#EAF2FF] text-[#0A62D6]"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Hàng 2: Lọc theo Lớp + Tìm kiếm + Đặt lại */}
      <div className="p-4 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <TeacherSelect
            size="sm"
            searchable
            searchPlaceholder="Tìm tên lớp..."
            value={selectedClassFilter}
            onChange={setSelectedClassFilter}
            options={classFilterOptions}
            containerClassName="w-full sm:w-56"
          />

          {hasFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-slate-600 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>
          )}
        </div>

        <div className="relative w-full lg:w-76">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên người nhận, email..."
            className="w-full h-10 pl-9 pr-8 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
