"use client";

import { memo } from "react";
import { Award, KeyRound, X, FileSpreadsheet } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { useStudentRosterContext } from "../contexts/StudentRosterContext";

export const StudentRosterBatchBar = memo(function StudentRosterBatchBar() {
  const {
    selectedIds,
    handleClearSelection,
    handleQuickAward,
    handleResetPin,
    handleOpenExportModal,
    students,
  } = useStudentRosterContext();

  const selectedCount = selectedIds.length;
  if (selectedCount === 0) return null;

  const isSingleSelected = selectedCount === 1;

  const onBatchResetPin = () => {
    if (!isSingleSelected) return;
    const found = students.find((s) => s.id === selectedIds[0]);
    if (found) handleResetPin(found);
  };

  return (
    <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-6 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-40 bg-[#0F172A]/95 backdrop-blur-md text-white px-3.5 py-2.5 sm:px-5 sm:py-3 rounded-2xl shadow-xl border border-slate-700/60 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 animate-in fade-in slide-in-from-bottom-4 duration-200">
      <div className="flex items-center justify-between sm:justify-start gap-2 pb-2 sm:pb-0 sm:pr-3 border-b sm:border-b-0 sm:border-r border-slate-700">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#0A62D6] animate-pulse shrink-0" />
          <span className="text-xs sm:text-sm font-bold text-slate-200 whitespace-nowrap">
            Đã chọn <strong className="text-white tabular-nums">{selectedCount}</strong>{" "}
            <span className="sm:hidden">HS</span>
            <span className="hidden sm:inline">học sinh</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleClearSelection}
          className="sm:hidden w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Bỏ chọn tất cả"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => handleQuickAward()}
          className="h-9 sm:h-8.5 px-2.5 sm:px-3 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 whitespace-nowrap"
        >
          <Award className="w-3.5 h-3.5 shrink-0" />
          <span className="sm:hidden">Thưởng xu</span>
          <span className="hidden sm:inline">Thưởng / Trừ xu</span>
        </button>

        <button
          type="button"
          onClick={() => handleOpenExportModal("selected")}
          className="h-9 sm:h-8.5 px-2.5 sm:px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 whitespace-nowrap"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
          <span className="sm:hidden">Excel</span>
          <span className="hidden sm:inline">Xuất Excel</span>
        </button>

        <Tooltip
          content={
            isSingleSelected
              ? "Đặt lại mã PIN cho học sinh đang chọn"
              : "Chỉ áp dụng khi chọn đúng 1 học sinh"
          }
          side="top"
          wrapperClassName="w-full sm:w-auto"
        >
          <button
            type="button"
            disabled={!isSingleSelected}
            onClick={onBatchResetPin}
            className="w-full sm:w-auto h-9 sm:h-8.5 px-2.5 sm:px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-slate-700 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Đặt PIN</span>
            <span className="hidden sm:inline">Đặt lại PIN</span>
          </button>
        </Tooltip>

        <button
          type="button"
          onClick={handleClearSelection}
          className="hidden sm:flex h-8.5 px-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors items-center gap-1 text-xs cursor-pointer"
          title="Bỏ chọn tất cả"
        >
          <X className="w-3.5 h-3.5" />
          <span>Bỏ chọn</span>
        </button>
      </div>
    </div>
  );
});
