"use client";

import Link from "next/link";
import {
  Clock,
  ExternalLink,
  Loader2,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { formatDate } from "@/lib/date";
import { AppRoutes } from "@/constants/routes";
import { useLeaderboardConfig } from "../hooks/useLeaderboardConfig";
import { LeaderboardConfigPayload } from "../types";
import { BoardRewardsConfigCard } from "./BoardRewardsConfigCard";
import { CutoffScheduleCard } from "./CutoffScheduleCard";

interface LeaderboardConfigViewProps {
  initialData?: LeaderboardConfigPayload;
}

export function LeaderboardConfigView({
  initialData,
}: LeaderboardConfigViewProps) {
  const {
    formState,
    updatedAt,
    isCurrentMonthClosed,
    isPartiallyClosed,
    closedClassesCount,
    totalActiveClassesCount,
    currentMonthLabel,
    nextEffectiveMonthLabel,
    isCutoffPassedInCurrentMonth,
    hasInvalidBoardOrder,
    isDirty,
    isSaving,
    boardSubtotals,
    nextCutoffPreview,
    updateField,
    updateBoardCoin,
    applyTopCoinsToAllBoards,
    handleReset,
    handleRestoreDefaults,
    handleSave,
  } = useLeaderboardConfig(initialData);

  const isSaveDisabled = !isDirty || isSaving || hasInvalidBoardOrder;

  return (
    <div className="space-y-6 pb-24">
      {/* Header Trang */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EAF2FF] text-[#0A62D6] border border-[#CFE1FB] flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              Cấu hình Bảng xếp hạng
            </h1>
            <p className="hidden sm:block text-xs sm:text-sm text-[#64748B] mt-0.5">
              Thiết lập lịch chốt sổ cuối kỳ và mức thưởng xu cho Top 1, 2, 3 của cả 3 bảng thi đua.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-1.5">
              {updatedAt && (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  <span>
                    Cập nhật lần cuối: {formatDate(updatedAt, "HH:mm dd/MM/yyyy")}
                  </span>
                </p>
              )}
              <Link
                href={AppRoutes.TEACHER.LEADERBOARD}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0A62D6] hover:underline"
              >
                <span>Xem Bảng vàng thi đua</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleRestoreDefaults}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-2.5 sm:px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
            <span>Mặc định</span>
          </button>

          <button
            type="button"
            disabled={!isDirty || isSaving}
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-2.5 sm:px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Hoàn tác</span>
          </button>

          <button
            type="button"
            disabled={isSaveDisabled}
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 h-10 px-2.5 sm:px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0851B3] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="sm:hidden">{isSaving ? "Đang lưu" : "Lưu"}</span>
            <span className="hidden sm:inline">{isSaving ? "Đang lưu..." : "Lưu cấu hình"}</span>
          </button>
        </div>
      </header>

      {/* Khối 1: Cấu hình thời gian chốt sổ (truyền slice props để tránh re-render khi sửa xu) */}
      <CutoffScheduleCard
        cutoffDayMode={formState.cutoffDayMode}
        cutoffDay={formState.cutoffDay}
        cutoffTime={formState.cutoffTime}
        autoCloseEnabled={formState.autoCloseEnabled}
        nextCutoffPreview={nextCutoffPreview}
        isCurrentMonthClosed={isCurrentMonthClosed}
        isPartiallyClosed={isPartiallyClosed}
        closedClassesCount={closedClassesCount}
        totalActiveClassesCount={totalActiveClassesCount}
        isCutoffPassedInCurrentMonth={isCutoffPassedInCurrentMonth}
        currentMonthLabel={currentMonthLabel}
        nextEffectiveMonthLabel={nextEffectiveMonthLabel}
        onUpdateField={updateField}
      />

      {/* Khối 2: Cấu hình mức xu thưởng cho cả 3 Bảng xếp hạng (chỉ nhận boards) */}
      <BoardRewardsConfigCard
        boards={formState.boards}
        boardSubtotals={boardSubtotals}
        onUpdateBoardCoin={updateBoardCoin}
        onApplyTopCoinsToAll={applyTopCoinsToAllBoards}
      />

      {/* Thanh hành động nổi dưới đáy khi có thay đổi chưa lưu */}
      {isDirty && (
        <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-4 left-1/2 -translate-x-1/2 lg:left-[calc(50%+8rem)] z-40 w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] max-w-2xl">
          <div className="rounded-2xl bg-[#0F172A] text-white px-3.5 sm:px-4 py-3 shadow-xl border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
              <p className="text-xs sm:text-sm font-semibold">
                {hasInvalidBoardOrder
                  ? "Mức thưởng chưa hợp lệ (Top 1 ≥ Top 2 ≥ Top 3)."
                  : "Bạn có thay đổi cấu hình Bảng xếp hạng chưa được lưu."}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex items-center justify-end gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleReset}
                className="h-9 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy thay đổi
              </button>
              <button
                type="button"
                disabled={isSaveDisabled}
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#1974EB] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{isSaving ? "Đang lưu..." : "Lưu thay đổi"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
