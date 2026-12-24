"use client";

import { memo, useCallback } from "react";
import { CheckCircle2, Clock, EyeOff, RotateCcw } from "lucide-react";
import {
  AiGradingSeverity,
  AiGradingStatus,
  MissionSubmissionType,
} from "@/constants";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";
import {
  AI_ERROR_TYPE_META,
  SUBMISSION_GRADING_CONFIG,
} from "../../constants";
import { GradingSubmissionErrorItem } from "../../types";

interface AiErrorBreakdownListProps {
  errors: GradingSubmissionErrorItem[];
  readable: boolean;
  submissionType: MissionSubmissionType;
  aiGradingStatus: AiGradingStatus;
  majorErrorPenalty?: number;
  minorErrorPenalty?: number;
  isReadOnly?: boolean;
  isDisabled?: boolean;
  pendingErrorIds?: readonly string[];
  onToggleDismissError?: (
    errorId: string,
    isDismissed: boolean
  ) => Promise<void>;
}

function getPenaltyValue(
  severity: AiGradingSeverity,
  majorPenalty: number,
  minorPenalty: number
): number {
  return severity === AiGradingSeverity.MAJOR ? majorPenalty : minorPenalty;
}

function formatSeverityLabel(
  severity: AiGradingSeverity,
  majorPenalty: number,
  minorPenalty: number
): string {
  const isMajor = severity === AiGradingSeverity.MAJOR;
  const penalty = isMajor ? majorPenalty : minorPenalty;
  const baseLabel = isMajor ? "Lỗi nặng" : "Lỗi nhẹ";
  return penalty > 0 ? `${baseLabel} (-${penalty}đ)` : baseLabel;
}

interface AiErrorItemCardProps {
  err: GradingSubmissionErrorItem;
  majorErrorPenalty: number;
  minorErrorPenalty: number;
  showScoreDelta: boolean;
  isReadOnly: boolean;
  isDisabled: boolean;
  isPendingItem: boolean;
  onToggle?: (errorId: string, nextDismissed: boolean) => void;
}

/**
 * Thẻ hiển thị 1 lỗi AI riêng lẻ được bọc React.memo:
 * - Bỏ qua / Khôi phục lỗi #1 không gây re-render lên lỗi #2, #3, #4
 * - Hiển thị rõ delta điểm (+0.5đ / +1đ hoặc -0.5đ / -1đ) & transition mượt 0ms
 */
const AiErrorItemCard = memo(function AiErrorItemCard({
  err,
  majorErrorPenalty,
  minorErrorPenalty,
  showScoreDelta,
  isReadOnly,
  isDisabled,
  isPendingItem,
  onToggle,
}: AiErrorItemCardProps) {
  const meta = AI_ERROR_TYPE_META[err.error_type];
  const isDismissed = Boolean(err.is_dismissed);
  const penalty = getPenaltyValue(
    err.severity,
    majorErrorPenalty,
    minorErrorPenalty
  );
  const deltaText =
    showScoreDelta && penalty > 0
      ? isDismissed
        ? ` (-${penalty}đ)`
        : ` (+${penalty}đ)`
      : "";

  return (
    <div
      className={cn(
        "w-full text-left p-3 rounded-xl border space-y-1.5 transition-all duration-200 ease-out",
        isDismissed
          ? "bg-slate-100/75 border-dashed border-slate-300/90 opacity-70"
          : "bg-slate-50/75 border-slate-200/90 hover:border-slate-300"
      )}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "px-2 py-0.5 rounded-md text-[10px] font-bold border transition-opacity",
              meta.badgeClass,
              isDismissed && "opacity-65"
            )}
          >
            {meta.label}
          </span>
          {err.line_number && (
            <span className="text-[11px] font-bold text-slate-600 tabular-nums">
              Dòng {err.line_number}
            </span>
          )}
          {isDismissed && (
            <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-bold">
              Đã bỏ qua
            </span>
          )}
          {isPendingItem && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-[#0A62D6] animate-pulse"
              title="Đang lưu thay đổi..."
            />
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums transition-colors",
              isDismissed
                ? "bg-slate-200/80 text-slate-500 line-through"
                : err.severity === AiGradingSeverity.MAJOR
                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
            )}
          >
            {formatSeverityLabel(
              err.severity,
              majorErrorPenalty,
              minorErrorPenalty
            )}
          </span>

          {!isReadOnly && onToggle && (
            <Tooltip
              content={
                isDismissed
                  ? "Khôi phục lại lỗi AI này và tự động trừ lại điểm"
                  : "AI bắt nhầm? Bỏ qua lỗi này và tự động cộng lại điểm"
              }
              side="top"
            >
              <button
                type="button"
                disabled={isDisabled || isPendingItem}
                onClick={() => onToggle(err.id, !isDismissed)}
                className={cn(
                  "inline-flex items-center gap-1 min-h-[32px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-lg sm:rounded-md text-[11px] sm:text-[10px] font-bold border transition-all active:scale-95 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed tabular-nums",
                  isDismissed
                    ? "bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-800 border-slate-300 hover:border-amber-300"
                    : "bg-white hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 border-slate-200 hover:border-emerald-300"
                )}
              >
                {isDismissed ? (
                  <RotateCcw className="w-3 h-3 shrink-0" />
                ) : (
                  <EyeOff className="w-3 h-3 shrink-0" />
                )}
                <span>
                  {isDismissed ? `Khôi phục${deltaText}` : `Bỏ qua${deltaText}`}
                </span>
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      <div
        className={cn(
          "text-xs space-y-0.5 transition-opacity duration-200",
          isDismissed && "line-through opacity-75"
        )}
      >
        <p className="text-rose-600 line-through font-medium">
          {err.student_text}
        </p>
        <p className="text-emerald-700 font-bold">→ {err.correction_text}</p>
      </div>

      {err.explanation && (
        <p className="text-[11px] text-slate-600 leading-snug pt-0.5">
          💡 {err.explanation}
        </p>
      )}
    </div>
  );
});

/**
 * Khối 2 trong Panel Chấm bài: Chi tiết bóc tách lỗi sai do AI phát hiện (`ai_submission_errors`)
 * - Optimistic UI 0ms mượt mà, bọc React.memo toàn danh sách và từng item lỗi
 */
export const AiErrorBreakdownList = memo(function AiErrorBreakdownList({
  errors,
  readable,
  submissionType,
  aiGradingStatus,
  majorErrorPenalty = SUBMISSION_GRADING_CONFIG.DEFAULT_MAJOR_ERROR_PENALTY,
  minorErrorPenalty = SUBMISSION_GRADING_CONFIG.DEFAULT_MINOR_ERROR_PENALTY,
  isReadOnly = false,
  isDisabled = false,
  pendingErrorIds = [],
  onToggleDismissError,
}: AiErrorBreakdownListProps) {
  const isCompleted = aiGradingStatus === AiGradingStatus.COMPLETED;
  const activeCount = errors.filter((e) => !e.is_dismissed).length;
  const dismissedCount = errors.length - activeCount;
  const showScoreDelta =
    readable && submissionType === MissionSubmissionType.SUBJECTIVE_WRITING;

  const handleToggleItem = useCallback(
    (errorId: string, nextDismissed: boolean) => {
      if (!onToggleDismissError || isDisabled) return;
      void onToggleDismissError(errorId, nextDismissed);
    },
    [onToggleDismissError, isDisabled]
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black text-[#0F172A] uppercase tracking-wider">
            Bóc tách lỗi chi tiết
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] tabular-nums">
            {dismissedCount > 0
              ? `${activeCount}/${errors.length} lỗi hiệu lực`
              : `${errors.length} lỗi`}
          </span>
        </div>
      </div>

      {errors.length === 0 ? (
        isCompleted && readable ? (
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center gap-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold">
                Không phát hiện lỗi chính tả hay ngữ pháp nào!
              </p>
              <p className="text-[11px] text-emerald-700/90 mt-0.5">
                Bài làm đạt chuẩn chất lượng cao, đúng cú pháp và từ vựng yêu cầu.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-2.5 text-xs font-medium text-slate-600">
            <Clock className="w-4.5 h-4.5 text-slate-400 shrink-0" />
            <div>
              <p className="font-bold text-slate-700">
                {aiGradingStatus === AiGradingStatus.PENDING ||
                aiGradingStatus === AiGradingStatus.PROCESSING
                  ? "Đang chờ AI bóc tách lỗi..."
                  : !readable
                    ? "Chưa thể quét lỗi do chất lượng ảnh chụp chưa đạt chuẩn"
                    : "Chưa có dữ liệu bóc tách lỗi từ AI"}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Cô giáo có thể xem ảnh bên trái để kiểm tra chi tiết hoặc bấm Chấm bằng AI.
              </p>
            </div>
          </div>
        )
      ) : (
        <div className="space-y-2">
          {errors.map((err) => (
            <AiErrorItemCard
              key={err.id}
              err={err}
              majorErrorPenalty={majorErrorPenalty}
              minorErrorPenalty={minorErrorPenalty}
              showScoreDelta={showScoreDelta}
              isReadOnly={isReadOnly}
              isDisabled={isDisabled}
              isPendingItem={pendingErrorIds.includes(err.id)}
              onToggle={onToggleDismissError ? handleToggleItem : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
});
