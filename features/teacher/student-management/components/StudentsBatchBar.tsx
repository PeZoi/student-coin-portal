"use client";

import { memo, useMemo } from "react";
import {
  RotateCcw,
  Trash2,
  X,
  CheckSquare,
  Lock,
  Unlock,
  Loader2,
  ArrowRightLeft,
  Coins,
  KeyRound,
  FileSpreadsheet,
} from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { useManageStudentsContext } from "@/features/teacher/student-management/contexts/ManageStudentsContext";
import { isStudentPinLocked } from "../hooks/useStudentFilters";

/**
 * Thanh tác vụ hàng loạt nổi (Floating Batch Action Bar) cho Học sinh
 * - Hỗ trợ: Chuyển lớp, Thưởng/Trừ xu & lượt quay, Mở khóa PIN, Kích hoạt, Tạm ngưng, Xóa/Khôi phục, Xuất Excel
 */
export const StudentsBatchBar = memo(function StudentsBatchBar() {
  const {
    isAdmin,
    canSoftDelete,
    maxFailedAttempts,
    studentsList,
    selectedIds,
    statusFilter,
    handleClearSelection,
    handleBatchRestore,
    handleBatchActivate,
    handleBatchUnlockPin,
    handleOpenBatchPermanentModal,
    handleOpenBatchChangeClass,
    handleOpenBatchAdjustCoins,
    handleOpenExportModal,
    setConfirmBatchAction,
    isSubmitting,
    batchActionLoading,
  } = useManageStudentsContext();

  const lockedInSelectionCount = useMemo(() => {
    if (selectedIds.length === 0) return 0;
    const selectedSet = new Set(selectedIds);
    const nowMs = Date.now();
    let count = 0;
    for (const s of studentsList) {
      if (
        selectedSet.has(s.id) &&
        !s.is_deleted &&
        (isStudentPinLocked(s, maxFailedAttempts, nowMs) ||
          (s.failed_login_attempts ?? 0) > 0)
      ) {
        count++;
      }
    }
    return count;
  }, [selectedIds, studentsList, maxFailedAttempts]);

  if (selectedIds.length === 0) return null;

  const isDeletedTab = statusFilter === "deleted";
  const isAnyLoading = Boolean(batchActionLoading) || isSubmitting;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl px-4 sm:px-5 py-3 flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-200 border border-slate-700/80 max-w-[96vw] overflow-x-auto">
      <div className="flex items-center gap-2 text-sm font-medium shrink-0">
        <CheckSquare className="w-4 h-4 text-[#38BDF8]" />
        <span>
          Đã chọn{" "}
          <strong className="text-white font-bold tabular-nums">
            {selectedIds.length}
          </strong>{" "}
          em
        </span>
      </div>

      <div className="h-5 w-[1px] bg-slate-700 shrink-0" />

      <div className="flex items-center gap-2 shrink-0">
        {isDeletedTab ? (
          <>
            {isAdmin && (
              <Tooltip
                content="Khôi phục các hồ sơ học sinh đã chọn về trạng thái đang học"
                side="top"
              >
                <button
                  type="button"
                  onClick={handleBatchRestore}
                  disabled={isAnyLoading}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {batchActionLoading === "restore" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang khôi phục...</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>Khôi phục ({selectedIds.length})</span>
                    </>
                  )}
                </button>
              </Tooltip>
            )}

            {isAdmin && (
              <Tooltip
                content="Mở hộp thoại xác nhận xóa vĩnh viễn các hồ sơ đã chọn"
                side="top"
              >
                <button
                  type="button"
                  onClick={handleOpenBatchPermanentModal}
                  disabled={isAnyLoading}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {batchActionLoading === "permanent_delete" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xóa...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>Xóa vĩnh viễn ({selectedIds.length})</span>
                    </>
                  )}
                </button>
              </Tooltip>
            )}
          </>
        ) : (
          <>
            <Tooltip
              content="Chuyển tất cả học sinh đã chọn sang lớp học khác"
              side="top"
            >
              <button
                type="button"
                onClick={handleOpenBatchChangeClass}
                disabled={isAnyLoading}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span>Chuyển lớp</span>
              </button>
            </Tooltip>

            <Tooltip
              content="Thưởng hoặc trừ xu / lượt quay cho nhóm học sinh đã chọn"
              side="top"
            >
              <button
                type="button"
                onClick={handleOpenBatchAdjustCoins}
                disabled={isAnyLoading}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Coins className="w-4 h-4" />
                <span>Xu / Quay</span>
              </button>
            </Tooltip>

            {lockedInSelectionCount > 0 && (
              <Tooltip
                content={`Mở khóa PIN tức thì cho ${lockedInSelectionCount} học sinh đang khóa/sai PIN`}
                side="top"
              >
                <button
                  type="button"
                  onClick={handleBatchUnlockPin}
                  disabled={isAnyLoading}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {batchActionLoading === "unlock_pin" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )}
                  <span>Mở PIN ({lockedInSelectionCount})</span>
                </button>
              </Tooltip>
            )}

            <Tooltip
              content="Xuất file Excel các học sinh đang chọn"
              side="top"
            >
              <button
                type="button"
                onClick={() => handleOpenExportModal("selected")}
                disabled={isAnyLoading}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Excel</span>
              </button>
            </Tooltip>

            <Tooltip
              content="Kích hoạt trạng thái đang học cho các bạn đã chọn"
              side="top"
            >
              <button
                type="button"
                onClick={handleBatchActivate}
                disabled={isAnyLoading}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {batchActionLoading === "activate" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Unlock className="w-4 h-4" />
                )}
                <span>Kích hoạt</span>
              </button>
            </Tooltip>

            <Tooltip
              content="Tạm ngưng học tập các học sinh đã chọn"
              side="top"
            >
              <button
                type="button"
                onClick={() => setConfirmBatchAction("deactivate")}
                disabled={isAnyLoading}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {batchActionLoading === "deactivate" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                <span>Tạm ngưng</span>
              </button>
            </Tooltip>

            {canSoftDelete && (
              <Tooltip
                content="Chuyển tất cả học sinh đã chọn vào thùng rác"
                side="top"
              >
                <button
                  type="button"
                  onClick={() => setConfirmBatchAction("soft_delete")}
                  disabled={isAnyLoading}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {batchActionLoading === "soft_delete" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  <span>Thùng rác</span>
                </button>
              </Tooltip>
            )}
          </>
        )}

        <Tooltip content="Bỏ chọn tất cả học sinh" side="top">
          <button
            type="button"
            onClick={handleClearSelection}
            disabled={isAnyLoading}
            aria-label="Bỏ chọn tất cả học sinh"
            className="w-9 h-9 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </Tooltip>
      </div>
    </div>
  );
});
