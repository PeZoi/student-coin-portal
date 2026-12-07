"use client";

import { RotateCcw, Search, X } from "lucide-react";
import {
  AI_GRADING_ERROR_TYPE_LABELS,
  AI_GRADING_SEVERITY_LABELS,
  ALL_AI_GRADING_ERROR_TYPES,
  ALL_AI_GRADING_LOG_STATUSES,
  ALL_AI_GRADING_SEVERITIES,
  ALL_AI_GRADING_TRIGGER_SOURCES,
  ALL_MISSION_SUBMISSION_TYPES,
  MISSION_SUBMISSION_TYPE_LABELS,
} from "@/constants";
import { TeacherSelect, TeacherSelectOption } from "@/components/ui/TeacherSelect";
import { cn } from "@/lib/utils";
import {
  AI_LOG_STATUS_META,
  AI_LOG_TRIGGER_SOURCE_META,
  AI_LOGS_RANGE_OPTIONS,
} from "../constants";
import { useAiLogsContext } from "../contexts/AiLogsContext";
import {
  AiLogErrorTypeFilter,
  AiLogSeverityFilter,
  AiLogsRangeFilter,
  AiLogStatusFilter,
  AiLogSubmissionTypeFilter,
  AiLogTriggerSourceFilter,
} from "../types";

const RANGE_OPTIONS: TeacherSelectOption[] = AI_LOGS_RANGE_OPTIONS.map((o) => ({
  value: o.value,
  label: o.label,
}));

const STATUS_OPTIONS: TeacherSelectOption[] = [
  { value: "all", label: "Tất cả trạng thái" },
  ...ALL_AI_GRADING_LOG_STATUSES.map((s) => ({
    value: s,
    label: AI_LOG_STATUS_META[s].label,
  })),
];

const SUBMISSION_TYPE_OPTIONS: TeacherSelectOption[] = [
  { value: "all", label: "Mọi loại bài tập" },
  ...ALL_MISSION_SUBMISSION_TYPES.map((t) => ({
    value: t,
    label: MISSION_SUBMISSION_TYPE_LABELS[t],
  })),
];

const TRIGGER_SOURCE_OPTIONS: TeacherSelectOption[] = [
  { value: "all", label: "Mọi nguồn gọi" },
  ...ALL_AI_GRADING_TRIGGER_SOURCES.map((s) => ({
    value: s,
    label: AI_LOG_TRIGGER_SOURCE_META[s].label,
  })),
];

const ERROR_TYPE_OPTIONS: TeacherSelectOption[] = [
  { value: "all", label: "Tất cả loại lỗi" },
  ...ALL_AI_GRADING_ERROR_TYPES.map((t) => ({
    value: t,
    label: AI_GRADING_ERROR_TYPE_LABELS[t],
  })),
];

const SEVERITY_OPTIONS: TeacherSelectOption[] = [
  { value: "all", label: "Mọi mức độ" },
  ...ALL_AI_GRADING_SEVERITIES.map((s) => ({
    value: s,
    label: AI_GRADING_SEVERITY_LABELS[s],
  })),
];

/**
 * Thanh Tab (Lịch sử gọi AI | Lỗi AI bắt nhầm) + Bộ lọc & Tìm kiếm
 */
export function AiLogsToolbar() {
  const {
    activeTab,
    handleChangeTab,
    searchQuery,
    handleSearchChange,
    statusFilter,
    handleStatusFilterChange,
    submissionTypeFilter,
    handleSubmissionTypeFilterChange,
    triggerSourceFilter,
    handleTriggerSourceFilterChange,
    rangeFilter,
    handleRangeFilterChange,
    errorTypeFilter,
    handleErrorTypeFilterChange,
    severityFilter,
    handleSeverityFilterChange,
    hasActiveFilter,
    handleResetFilters,
    kpiSummary,
  } = useAiLogsContext();

  return (
    <div className="border-b border-slate-100">
      {/* 1. Tabs chuyển chế độ */}
      <div className="px-4 pt-3 flex items-center gap-2 border-b border-slate-100 overflow-x-auto">
        <button
          type="button"
          onClick={() => handleChangeTab("calls")}
          className={cn(
            "px-3.5 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer",
            activeTab === "calls"
              ? "border-[#0A62D6] text-[#0A62D6]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <span>Lịch sử gọi AI</span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold tabular-nums">
            {kpiSummary.totalCalls}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleChangeTab("dismissed_errors")}
          className={cn(
            "px-3.5 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer",
            activeTab === "dismissed_errors"
              ? "border-[#0A62D6] text-[#0A62D6]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <span>Lỗi AI bắt nhầm</span>
          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold tabular-nums">
            {kpiSummary.totalDismissedErrors}
          </span>
        </button>
      </div>

      {/* 2. Bộ lọc tìm kiếm & dropdowns */}
      <div className="p-3 sm:p-4 flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3 bg-slate-50/40">
        <div className="flex flex-wrap items-center gap-2">
          <TeacherSelect
            size="sm"
            value={rangeFilter}
            onChange={(val) => handleRangeFilterChange(val as AiLogsRangeFilter)}
            options={RANGE_OPTIONS}
            containerClassName="w-full sm:w-40 shrink-0"
          />

          {activeTab === "calls" ? (
            <>
              <TeacherSelect
                size="sm"
                value={statusFilter}
                onChange={(val) =>
                  handleStatusFilterChange(val as AiLogStatusFilter)
                }
                options={STATUS_OPTIONS}
                containerClassName="w-full sm:w-44 shrink-0"
              />
              <TeacherSelect
                size="sm"
                value={submissionTypeFilter}
                onChange={(val) =>
                  handleSubmissionTypeFilterChange(
                    val as AiLogSubmissionTypeFilter
                  )
                }
                options={SUBMISSION_TYPE_OPTIONS}
                containerClassName="w-full sm:w-44 shrink-0"
              />
              <TeacherSelect
                size="sm"
                value={triggerSourceFilter}
                onChange={(val) =>
                  handleTriggerSourceFilterChange(
                    val as AiLogTriggerSourceFilter
                  )
                }
                options={TRIGGER_SOURCE_OPTIONS}
                containerClassName="w-full sm:w-44 shrink-0"
              />
            </>
          ) : (
            <>
              <TeacherSelect
                size="sm"
                value={errorTypeFilter}
                onChange={(val) =>
                  handleErrorTypeFilterChange(val as AiLogErrorTypeFilter)
                }
                options={ERROR_TYPE_OPTIONS}
                containerClassName="w-full sm:w-48 shrink-0"
              />
              <TeacherSelect
                size="sm"
                value={severityFilter}
                onChange={(val) =>
                  handleSeverityFilterChange(val as AiLogSeverityFilter)
                }
                options={SEVERITY_OPTIONS}
                containerClassName="w-full sm:w-40 shrink-0"
              />
            </>
          )}

          {hasActiveFilter && (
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

        <div className="relative w-full 2xl:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={
              activeTab === "calls"
                ? "Tìm học sinh, bài tập, model, lỗi..."
                : "Tìm chữ viết sai, sửa lại, giải thích..."
            }
            className="w-full h-10 pl-9 pr-8 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => handleSearchChange("")}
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
