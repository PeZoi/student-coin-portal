"use client";

import { useState } from "react";
import { CheckCircle2, Clock, EyeOff, Loader2, RotateCcw } from "lucide-react";
import { AiGradingSeverity, AiGradingStatus } from "@/constants";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";
import { AI_ERROR_TYPE_META } from "../../constants";
import { GradingSubmissionErrorItem } from "../../types";

interface AiErrorBreakdownListProps {
  errors: GradingSubmissionErrorItem[];
  readable: boolean;
  aiGradingStatus: AiGradingStatus;
  majorErrorPenalty?: number;
  minorErrorPenalty?: number;
  isReadOnly?: boolean;
  isDisabled?: boolean;
  onToggleDismissError?: (
    errorId: string,
    isDismissed: boolean
  ) => Promise<void>;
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

/**
 * Khối 2 trong Panel Chấm bài: Chi tiết bóc tách lỗi sai do AI phát hiện (`ai_submission_errors`)
 * - Cho phép giáo viên từ chối/bỏ qua lỗi AI bắt sai (và khôi phục lại nếu cần)
 */
export function AiErrorBreakdownList({
  errors,
  readable,
  aiGradingStatus,
  majorErrorPenalty = 1,
  minorErrorPenalty = 0.5,
  isReadOnly = false,
  isDisabled = false,
  onToggleDismissError,
}: AiErrorBreakdownListProps) {
  const [updatingErrorId, setUpdatingErrorId] = useState<string | null>(null);
  const isCompleted = aiGradingStatus === AiGradingStatus.COMPLETED;
  const activeCount = errors.filter((e) => !e.is_dismissed).length;
  const dismissedCount = errors.length - activeCount;

  const handleToggle = async (err: GradingSubmissionErrorItem) => {
    if (!onToggleDismissError || updatingErrorId || isDisabled) return;
    setUpdatingErrorId(err.id);
    try {
      await onToggleDismissError(err.id, !err.is_dismissed);
    } finally {
      setUpdatingErrorId(null);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black text-[#0F172A] uppercase tracking-wider">
            Bóc tách lỗi chi tiết
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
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
          {errors.map((err) => {
            const meta = AI_ERROR_TYPE_META[err.error_type];
            const isDismissed = Boolean(err.is_dismissed);
            const isUpdating = updatingErrorId === err.id;

            return (
              <div
                key={err.id}
                className={cn(
                  "w-full text-left p-3 rounded-xl border space-y-1.5 transition-all",
                  isDismissed
                    ? "bg-slate-100/70 border-dashed border-slate-300 opacity-65"
                    : "bg-slate-50/70 border-slate-200"
                )}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-bold border",
                        meta.badgeClass
                      )}
                    >
                      {meta.label}
                    </span>
                    {err.line_number && (
                      <span className="text-[11px] font-bold text-slate-600">
                        Dòng {err.line_number}
                      </span>
                    )}
                    {isDismissed && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-bold">
                        Đã bỏ qua
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded text-[10px] font-bold",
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

                    {!isReadOnly && onToggleDismissError && (
                      <Tooltip
                        content={
                          isDismissed
                            ? "Khôi phục lại lỗi AI này và tính lại điểm"
                            : "AI bắt nhầm? Bỏ qua lỗi này và tự động tính lại điểm"
                        }
                        side="top"
                      >
                        <button
                          type="button"
                          disabled={Boolean(updatingErrorId) || isDisabled}
                          onClick={() => handleToggle(err)}
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer disabled:opacity-50",
                            isDismissed
                              ? "bg-white hover:bg-slate-50 text-slate-700 border-slate-300"
                              : "bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 border-slate-200 hover:border-rose-200"
                          )}
                        >
                          {isUpdating ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : isDismissed ? (
                            <RotateCcw className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                          <span>{isDismissed ? "Khôi phục" : "Bỏ qua lỗi"}</span>
                        </button>
                      </Tooltip>
                    )}
                  </div>
                </div>

                <div
                  className={cn(
                    "text-xs space-y-0.5",
                    isDismissed && "line-through opacity-75"
                  )}
                >
                  <p className="text-rose-600 line-through font-medium">
                    {err.student_text}
                  </p>
                  <p className="text-emerald-700 font-bold">
                    → {err.correction_text}
                  </p>
                </div>

                {err.explanation && (
                  <p className="text-[11px] text-slate-600 leading-snug pt-0.5">
                    💡 {err.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
