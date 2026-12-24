"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  CheckCheck,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { SubmissionMutationAction } from "../../hooks/useSubmissionMutations";

interface MobileStudioBottomBarProps {
  scoreInput: number;
  coinsInput: number;
  finalCoins?: number | null;
  reviewedBy?: string | null;
  isReadOnly: boolean;
  isApproved: boolean;
  isSubmitting: boolean;
  submittingAction: SubmissionMutationAction;
  hasPendingDismissErrors: boolean;
  isQuestionCountInvalid: boolean;
  nextPendingStudentId: string | null;
  onOpenReject: () => void;
  onConfirmApprove: () => void;
  onSelectNextStudent: (studentId: string) => void;
}

const emptySubscribe = () => () => {};

/**
 * Thanh tác vụ chấm bài cố định đáy màn hình dành riêng cho Mobile / Tablet dọc (< lg)
 * - Mount qua Portal để luôn bám sát đáy viewport (tương thích hoàn hảo iOS Safe Area & Android Chrome)
 * - Hiển thị trực tiếp điểm & xu đang chốt trên nút Duyệt dù đang ở Tab Ảnh hay Tab AI
 */
export function MobileStudioBottomBar({
  scoreInput,
  coinsInput,
  finalCoins,
  reviewedBy,
  isReadOnly,
  isApproved,
  isSubmitting,
  submittingAction,
  hasPendingDismissErrors,
  isQuestionCountInvalid,
  nextPendingStudentId,
  onOpenReject,
  onConfirmApprove,
  onSelectNextStudent,
}: MobileStudioBottomBarProps) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isMounted) return null;

  const displayedCoins = finalCoins ?? coinsInput;

  return createPortal(
    <div className="teacher-portal lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_20px_rgba(15,23,42,0.08)]">
      <div className="flex items-center gap-2 max-w-2xl mx-auto">
        {isReadOnly ? (
          <>
            {isApproved ? (
              <div className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 h-11 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold truncate">
                <CheckCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">
                  {!reviewedBy
                    ? `AI duyệt (+${displayedCoins} xu)`
                    : `Đã duyệt (+${displayedCoins} xu)`}
                </span>
              </div>
            ) : (
              <div className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 h-11 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold truncate">
                <RotateCcw className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="truncate">Đã yêu cầu nộp lại</span>
              </div>
            )}

            {nextPendingStudentId && (
              <button
                type="button"
                onClick={() => onSelectNextStudent(nextPendingStudentId)}
                className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] active:scale-98 text-white text-xs font-extrabold transition-all shadow-xs shrink-0 cursor-pointer whitespace-nowrap"
              >
                <span>HS tiếp</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={isSubmitting || hasPendingDismissErrors}
              onClick={onOpenReject}
              className="w-[34%] max-w-[136px] inline-flex items-center justify-center gap-1.5 h-11 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 active:scale-98 text-rose-700 border border-rose-200/90 text-xs font-extrabold transition-all cursor-pointer shrink-0 disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {submittingAction === "reject" ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0" />
              )}
              <span>Nộp lại</span>
            </button>

            <button
              type="button"
              disabled={
                isSubmitting ||
                hasPendingDismissErrors ||
                isQuestionCountInvalid
              }
              onClick={onConfirmApprove}
              className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 h-11 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white text-xs font-extrabold transition-all shadow-xs cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap tabular-nums"
            >
              {submittingAction === "approve" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Đang duyệt...</span>
                </>
              ) : (
                <>
                  <CheckCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Duyệt · {scoreInput}đ · +{coinsInput} xu
                  </span>
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
