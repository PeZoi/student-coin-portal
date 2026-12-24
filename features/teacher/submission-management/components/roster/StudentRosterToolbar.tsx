"use client";

import { Bot, CheckCheck, Loader2, Search, Sparkles, X } from "lucide-react";
import { SubmissionApprovalStatus } from "@/constants";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { SUBMISSION_GRADING_CONFIG } from "../../constants";
import { SubmissionStatusFilter } from "../../types";

interface RosterTabCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
  unsubmitted: number;
}

interface StudentRosterToolbarProps {
  statusFilter: SubmissionStatusFilter;
  onStatusFilterChange: (filter: SubmissionStatusFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  counts: RosterTabCounts;
  validAiPendingCount: number;
  batchAiGradableCount: number;
  isSubmitting: boolean;
  isBatchGradingAi: boolean;
  onBatchApprove: () => void;
  onBatchGradeAi: () => void;
}

/**
 * Thanh công cụ lọc trạng thái, tìm kiếm học sinh, Chấm AI hàng loạt và Duyệt nhanh bài hợp lệ
 */
export function StudentRosterToolbar({
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  counts,
  validAiPendingCount,
  batchAiGradableCount,
  isSubmitting,
  isBatchGradingAi,
  onBatchApprove,
  onBatchGradeAi,
}: StudentRosterToolbarProps) {
  const tabs: {
    key: SubmissionStatusFilter;
    label: string;
    count: number;
    dot?: string;
  }[] = [
    { key: "all", label: "Tất cả", count: counts.all },
    {
      key: SubmissionApprovalStatus.PENDING_APPROVAL,
      label: "Chờ duyệt",
      count: counts.pending,
      dot: "bg-amber-500",
    },
    {
      key: SubmissionApprovalStatus.APPROVED,
      label: "Đã duyệt",
      count: counts.approved,
    },
    {
      key: SubmissionApprovalStatus.REJECTED,
      label: "Cần sửa",
      count: counts.rejected,
    },
    { key: "unsubmitted", label: "Chưa nộp", count: counts.unsubmitted },
  ];

  return (
    <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#E2E8F0] shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
      {/* Tabs lọc trạng thái */}
      <div className="flex flex-wrap xl:flex-nowrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
        {tabs.map((tab) => {
          const isActive = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onStatusFilterChange(tab.key)}
              className={cn(
                "px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer",
                isActive
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-slate-600 hover:text-[#0F172A]"
              )}
            >
              {tab.dot && (
                <span className={cn("w-1.5 h-1.5 rounded-full", tab.dot)} />
              )}
              <span>{tab.label}</span>
              <span className="text-[11px] opacity-75">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* Tìm kiếm + Duyệt nhanh hàng loạt */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative w-full sm:w-56">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm tên học sinh, SĐT..."
            className="w-full h-10 pl-9 pr-8 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#0A62D6] focus:ring-2 focus:ring-[#0A62D6]/20 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Xóa từ khóa tìm kiếm"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          className={cn(
            "grid gap-2 sm:flex sm:items-center sm:gap-2.5",
            batchAiGradableCount > 0 ? "grid-cols-2" : "grid-cols-1"
          )}
        >
          {batchAiGradableCount > 0 && (
            <Tooltip
              content={
                isBatchGradingAi
                  ? "Đang chấm AI hàng loạt..."
                  : `AI chấm hàng loạt (${batchAiGradableCount} bài lỗi / chưa chấm)`
              }
              side="top"
              wrapperClassName="w-full sm:w-auto"
            >
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onBatchGradeAi}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 px-3 sm:px-3.5 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer active:scale-98 disabled:cursor-not-allowed shrink-0 whitespace-nowrap"
              >
                {isBatchGradingAi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Đang chấm...</span>
                  </>
                ) : (
                  <>
                    <span className="relative inline-flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4" />
                      <Sparkles className="w-2.5 h-2.5 text-amber-300 fill-amber-300 absolute -bottom-0.5 -right-1" />
                    </span>
                    <span>Chấm AI ({batchAiGradableCount})</span>
                  </>
                )}
              </button>
            </Tooltip>
          )}

          <Tooltip
            content={`Duyệt nhanh toàn bộ bài có ảnh rõ nét và điểm AI >= ${SUBMISSION_GRADING_CONFIG.VALID_AI_BATCH_APPROVE_MIN_SCORE.toFixed(1)}`}
            side="top"
            wrapperClassName="w-full sm:w-auto"
          >
            <button
              type="button"
              disabled={validAiPendingCount === 0 || isSubmitting}
              onClick={onBatchApprove}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 px-3 sm:px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer active:scale-98 disabled:cursor-not-allowed shrink-0 whitespace-nowrap"
            >
              {isSubmitting && !isBatchGradingAi ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Đang duyệt...</span>
                </>
              ) : (
                <>
                  <CheckCheck className="w-4 h-4 shrink-0" />
                  <span className="sm:hidden">Duyệt nhanh ({validAiPendingCount})</span>
                  <span className="hidden sm:inline">Duyệt nhanh bài hợp lệ ({validAiPendingCount})</span>
                </>
              )}
            </button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}
