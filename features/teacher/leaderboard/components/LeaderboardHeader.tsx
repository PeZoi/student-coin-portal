"use client";

import { memo } from "react";
import {
  Calendar,
  CheckCircle2,
  HelpCircle,
  Lock,
  RefreshCw,
} from "lucide-react";
import { TeacherSelect } from "@/components/ui/TeacherSelect";
import { Tooltip } from "@/components/ui/tooltip";
import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useLeaderboardContext } from "../contexts/LeaderboardContext";

/**
 * Header trang Bảng xếp hạng thi đua
 * - Tích hợp nút Làm mới, Cách tính hạng & Chốt sổ
 */
export const LeaderboardHeader = memo(function LeaderboardHeader() {
  const {
    selectedMonthKey,
    setSelectedMonthKey,
    monthOptions,
    setIsFormulaModalOpen,
    canCloseLeaderboard,
    setIsCloseModalOpen,
    isBoardLoading,
    isRefreshing,
    handleRefresh,
    computed,
    isClosed,
    closedAt,
  } = useLeaderboardContext();

  const hasStudents = computed.topCoinsBoard.length > 0;
  const showCloseButton =
    canCloseLeaderboard && !isClosed && !isBoardLoading && hasStudents;

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-heading tracking-tight">
            Bảng xếp hạng thi đua
          </h1>
          {isClosed && (
            <Tooltip
              content={
                closedAt
                  ? `Đã chốt sổ cố định lúc ${formatDateTime(closedAt)}`
                  : "Bảng xếp hạng tháng này đã được chốt sổ cố định"
              }
              side="top"
            >
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#ECFDF3] text-[#15803D] border border-[#ABEFC6] cursor-default">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Đã chốt sổ</span>
              </span>
            </Tooltip>
          )}
        </div>
        <p className="hidden sm:block text-sm sm:text-[15px] text-[#475569] mt-1">
          Vinh danh học sinh tích lũy xu xuất sắc và ghi nhận công bằng mức độ
          tiến bộ theo từng nhóm phong độ.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 lg:shrink-0">
        <div className="w-full sm:w-56">
          <TeacherSelect
            icon={
              <Calendar
                className="w-4 h-4 text-[#0A62D6]"
                aria-hidden="true"
              />
            }
            size="sm"
            options={monthOptions}
            value={selectedMonthKey}
            onChange={setSelectedMonthKey}
          />
        </div>

        <Tooltip content="Làm mới bảng xếp hạng" side="top">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label="Làm mới bảng xếp hạng"
            className="h-10 w-10 rounded-xl bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 inline-flex items-center justify-center transition-colors shadow-2xs cursor-pointer disabled:opacity-60 shrink-0"
          >
            <RefreshCw
              className={cn("w-4 h-4", isRefreshing && "animate-spin")}
              aria-hidden="true"
            />
          </button>
        </Tooltip>

        <button
          type="button"
          onClick={() => setIsFormulaModalOpen(true)}
          className="h-10 px-2.5 sm:px-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors shadow-2xs cursor-pointer shrink-0 whitespace-nowrap"
        >
          <HelpCircle className="w-4 h-4 text-[#0A62D6] shrink-0" aria-hidden="true" />
          <span className="sm:hidden">Cách tính</span>
          <span className="hidden sm:inline">Cách tính hạng</span>
        </button>

        {showCloseButton && (
          <button
            type="button"
            onClick={() => setIsCloseModalOpen(true)}
            className="h-10 px-3 sm:px-4 flex-1 sm:flex-none rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors shadow-xs cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Chốt sổ</span>
            <span className="hidden sm:inline">Chốt sổ kỳ này</span>
          </button>
        )}
      </div>
    </div>
  );
});
