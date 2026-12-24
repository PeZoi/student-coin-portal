"use client";

import { memo } from "react";
import {
  RotateCcw,
  Trash2,
  X,
  CheckSquare,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { useTeacherClassesContext } from "@/features/teacher/class-management/contexts/TeacherClassesContext";

export const ClassesBatchBar = memo(function ClassesBatchBar() {
  const {
    isAdmin,
    canSoftDelete,
    selectedIds,
    statusFilter,
    handleClearSelection,
    handleBatchRestore,
    handleBatchActivate,
    setConfirmBatchAction,
    handleOpenBatchPermanentModal,
    isSubmitting,
    batchActionLoading,
  } = useTeacherClassesContext();

  if (!canSoftDelete || selectedIds.length === 0) return null;

  const isDeletedTab = statusFilter === "deleted";
  const isAnyLoading = Boolean(batchActionLoading) || isSubmitting;

  return (
    <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:bottom-6 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl px-3.5 py-2.5 sm:px-6 sm:py-3 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 animate-in slide-in-from-bottom-5 duration-200 border border-slate-700/80 sm:max-w-[95vw] sm:overflow-x-auto">
      <div className="flex items-center justify-between sm:justify-start gap-2 pb-2 sm:pb-0 border-b sm:border-b-0 border-slate-700/80 text-xs sm:text-sm font-medium shrink-0">
        <div className="flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <span>
            Đã chọn{" "}
            <strong className="text-white font-bold tabular-nums">{selectedIds.length}</strong>{" "}
            lớp
          </span>
        </div>

        <button
          type="button"
          onClick={handleClearSelection}
          disabled={isAnyLoading}
          aria-label="Bỏ chọn tất cả các lớp"
          className="sm:hidden w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="hidden sm:block h-5 w-[1px] bg-slate-700 shrink-0" />

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 sm:shrink-0">
        {isDeletedTab ? (
          <>
            <Tooltip
              content="Khôi phục các lớp đã chọn về trạng thái hoạt động"
              side="top"
            >
              <button
                type="button"
                onClick={handleBatchRestore}
                disabled={isAnyLoading}
                className="inline-flex items-center gap-1.5 h-8.5 sm:h-9 px-2.5 sm:px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {batchActionLoading === "restore" ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                    <span>Đang khôi phục...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>Khôi phục ({selectedIds.length})</span>
                  </>
                )}
              </button>
            </Tooltip>

            {isAdmin && (
              <Tooltip
                content="Mở hộp thoại xác nhận xóa vĩnh viễn các lớp đã chọn"
                side="top"
              >
                <button
                  type="button"
                  onClick={handleOpenBatchPermanentModal}
                  disabled={isAnyLoading}
                  className="inline-flex items-center gap-1.5 h-8.5 sm:h-9 px-2.5 sm:px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {batchActionLoading === "delete_permanent" ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                      <span>Đang xóa...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>Xóa vĩnh viễn ({selectedIds.length})</span>
                    </>
                  )}
                </button>
              </Tooltip>
            )}
          </>
        ) : (
          <>
            <Tooltip content="Hiện lại tất cả lớp học đã chọn" side="top">
              <button
                type="button"
                onClick={handleBatchActivate}
                disabled={isAnyLoading}
                className="inline-flex items-center gap-1.5 h-8.5 sm:h-9 px-2.5 sm:px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {batchActionLoading === "activate" ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                    <span>Đang hiện...</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="sm:hidden">Hiện lại</span>
                    <span className="hidden sm:inline">Hiện lại ({selectedIds.length})</span>
                  </>
                )}
              </button>
            </Tooltip>

            <Tooltip content="Tạm ẩn tất cả lớp học đã chọn" side="top">
              <button
                type="button"
                onClick={() => setConfirmBatchAction("deactivate")}
                disabled={isAnyLoading}
                className="inline-flex items-center gap-1.5 h-8.5 sm:h-9 px-2.5 sm:px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {batchActionLoading === "deactivate" ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                    <span>Đang ẩn...</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="sm:hidden">Tạm ẩn</span>
                    <span className="hidden sm:inline">Tạm ẩn ({selectedIds.length})</span>
                  </>
                )}
              </button>
            </Tooltip>

            <Tooltip
              content="Chuyển tất cả lớp học đã chọn vào thùng rác"
              side="top"
            >
              <button
                type="button"
                onClick={() => setConfirmBatchAction("delete_soft")}
                disabled={isAnyLoading}
                className="inline-flex items-center gap-1.5 h-8.5 sm:h-9 px-2.5 sm:px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {batchActionLoading === "delete_soft" ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                    <span>Đang chuyển...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="sm:hidden">Thùng rác</span>
                    <span className="hidden sm:inline">Chuyển thùng rác ({selectedIds.length})</span>
                  </>
                )}
              </button>
            </Tooltip>
          </>
        )}

        <Tooltip
          content="Bỏ chọn tất cả các lớp"
          side="top"
          wrapperClassName="hidden sm:inline-flex"
        >
          <button
            type="button"
            onClick={handleClearSelection}
            disabled={isAnyLoading}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </Tooltip>
      </div>
    </div>
  );
});
