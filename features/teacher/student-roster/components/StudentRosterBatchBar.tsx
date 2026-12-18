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
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#0F172A] text-white px-5 py-3 rounded-2xl shadow-xl border border-slate-700/60 flex items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-200">
      <div className="flex items-center gap-2 pr-3 border-r border-slate-700">
        <span className="w-2 h-2 rounded-full bg-[#0A62D6] animate-pulse" />
        <span className="text-xs sm:text-sm font-bold text-slate-200 whitespace-nowrap">
          Đã chọn <strong className="text-white">{selectedCount}</strong> học sinh
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleQuickAward()}
          className="h-8.5 px-3 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 whitespace-nowrap"
        >
          <Award className="w-3.5 h-3.5" />
          <span>Thưởng / Trừ xu</span>
        </button>

        <button
          type="button"
          onClick={() => handleOpenExportModal("selected")}
          className="h-8.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 whitespace-nowrap"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Xuất Excel</span>
        </button>

        <Tooltip
          content={
            isSingleSelected
              ? "Đặt lại mã PIN cho học sinh đang chọn"
              : "Chỉ áp dụng khi chọn đúng 1 học sinh"
          }
          side="top"
        >
          <button
            type="button"
            disabled={!isSingleSelected}
            onClick={onBatchResetPin}
            className="h-8.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Đặt lại PIN</span>
          </button>
        </Tooltip>

        <button
          type="button"
          onClick={handleClearSelection}
          className="h-8.5 px-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors flex items-center gap-1 text-xs cursor-pointer"
          title="Bỏ chọn tất cả"
        >
          <X className="w-3.5 h-3.5" />
          <span>Bỏ chọn</span>
        </button>
      </div>
    </div>
  );
});
