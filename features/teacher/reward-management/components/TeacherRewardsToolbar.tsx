"use client";

import { memo, useMemo } from "react";
import {
  Search,
  X,
  RotateCw,
  Filter,
  List,
  LayoutGrid,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import {
  TeacherSelect,
  TeacherSelectOption,
} from "@/components/ui/TeacherSelect";
import { cn } from "@/lib/utils";
import { ExchangeFilterStatus, ExchangeFilterChoiceType } from "../types";
import {
  ExchangeChoiceType,
  EXCHANGE_CHOICE_TYPE_LABELS,
  ExchangeRequestStatus,
} from "@/constants/rewards";
import { useTeacherRewardsContext } from "../contexts/TeacherRewardsContext";

/**
 * Toolbar tìm kiếm, lọc trạng thái và hình thức đổi quà
 */
export const TeacherRewardsToolbar = memo(function TeacherRewardsToolbar() {
  const {
    searchQuery,
    setSearchQuery: onSearchChange,
    statusFilter,
    setStatusFilter: onStatusChange,
    choiceTypeFilter,
    setChoiceTypeFilter: onChoiceTypeChange,
    viewMode,
    setViewMode: onViewModeChange,
    counts,
    handleRefresh: onRefresh,
    handleOpenExportModal,
    isExportingExcel,
    isValidating,
    isLoading,
  } = useTeacherRewardsContext();

  const isRefreshing = Boolean(isValidating || isLoading);

  const statusOptions: TeacherSelectOption[] = useMemo(
    () => [
      { label: "Tất cả trạng thái", value: "all", badge: `${counts.all}` },
      {
        label: "Chờ cô duyệt",
        value: ExchangeRequestStatus.PENDING,
        badge: `${counts.pending}`,
      },
      {
        label: "Đã duyệt",
        value: ExchangeRequestStatus.COMPLETED,
        badge: `${counts.completed}`,
      },
      {
        label: "Đã từ chối",
        value: ExchangeRequestStatus.REJECTED,
        badge: `${counts.rejected}`,
      },
    ],
    [counts.all, counts.pending, counts.completed, counts.rejected]
  );

  const choiceTypeOptions: TeacherSelectOption[] = useMemo(
    () => [
      { label: "Tất cả hình thức", value: "all" },
      {
        label: EXCHANGE_CHOICE_TYPE_LABELS[ExchangeChoiceType.CASH],
        value: ExchangeChoiceType.CASH,
      },
      {
        label: EXCHANGE_CHOICE_TYPE_LABELS[ExchangeChoiceType.GIFT],
        value: ExchangeChoiceType.GIFT,
      },
      {
        label: EXCHANGE_CHOICE_TYPE_LABELS[ExchangeChoiceType.SPIN_GIFT],
        value: ExchangeChoiceType.SPIN_GIFT,
      },
    ],
    []
  );

  return (
    <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 max-w-2xl">
        <div className="w-full sm:w-56 shrink-0">
          <TeacherSelect
            icon={<Filter className="w-4 h-4 text-slate-500" />}
            options={statusOptions}
            value={statusFilter}
            onChange={(val) => onStatusChange(val as ExchangeFilterStatus)}
          />
        </div>

        <div className="w-full sm:w-52 shrink-0">
          <TeacherSelect
            options={choiceTypeOptions}
            value={choiceTypeFilter}
            onChange={(val) =>
              onChoiceTypeChange(val as ExchangeFilterChoiceType)
            }
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 justify-end">
        <div className="relative flex-1 min-w-0 sm:flex-initial sm:w-64 md:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm tên HS, SĐT, lớp, ghi chú..."
            className="w-full pl-9.5 pr-8 py-2 text-sm bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0A62D6]/20 focus:border-[#0A62D6] transition-all text-[#0F172A] placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-md cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => onViewModeChange("table")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              viewMode === "table"
                ? "bg-white text-[#0A62D6] shadow-2xs font-bold"
                : "text-slate-600 hover:text-[#0F172A]"
            )}
          >
            <List className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Bảng</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("grid")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              viewMode === "grid"
                ? "bg-white text-[#0A62D6] shadow-2xs font-bold"
                : "text-slate-600 hover:text-[#0F172A]"
            )}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Thẻ</span>
          </button>
        </div>

        <Tooltip content="Tùy chọn & Xuất danh sách Excel" side="bottom">
          <button
            type="button"
            onClick={() => handleOpenExportModal("table")}
            disabled={isLoading || isExportingExcel}
            className="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 hover:text-emerald-700 hover:border-emerald-300 transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0 text-xs font-semibold"
          >
            {isExportingExcel ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            )}
            <span className="hidden sm:inline">Xuất Excel</span>
          </button>
        </Tooltip>

        <Tooltip content="Làm mới" side="bottom">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 transition-colors shadow-2xs flex items-center justify-center cursor-pointer disabled:opacity-60 shrink-0"
          >
            <RotateCw
              className={cn(
                "w-3.5 h-3.5 text-slate-600",
                isRefreshing && "animate-spin text-[#0A62D6]"
              )}
            />
          </button>
        </Tooltip>
      </div>
    </div>
  );
});
