"use client";

import { Bot, Lightbulb } from "lucide-react";
import { AI_ERROR_TYPE_META, AiGradingSeverity } from "@/constants";
import { cn } from "@/lib/utils";
import { StudentSubmissionAiErrorItem } from "../types";

interface StudentAiErrorsSectionProps {
  errors: StudentSubmissionAiErrorItem[];
}

/**
 * Hiển thị danh sách lỗi sai AI đã chỉ ra (sau khi loại bỏ các lỗi được cô giáo bỏ qua)
 * Giúp học sinh xem lại bài làm để biết mình sai ở đâu và cách sửa đúng.
 */
export function StudentAiErrorsSection({
  errors,
}: StudentAiErrorsSectionProps) {
  if (errors.length === 0) return null;

  return (
    <div className="p-2.5 rounded-xl bg-white/90 border border-amber-200/90 space-y-2 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-5 h-5 rounded-md bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
            <Bot className="w-3.5 h-3.5" />
          </div>
          <span className="font-heading font-black text-amber-950 text-[11px] sm:text-xs truncate">
            Các lỗi cần chú ý trong bài
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-heading font-bold text-[10px] shrink-0">
          {errors.length} lỗi
        </span>
      </div>

      <div className="space-y-1.5">
        {errors.map((err) => {
          const typeMeta = AI_ERROR_TYPE_META[err.errorType];
          const isMajor = err.severity === AiGradingSeverity.MAJOR;

          return (
            <div
              key={err.id}
              className="p-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {typeMeta && (
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-md text-[10px] font-heading font-bold border",
                        typeMeta.badgeClass
                      )}
                    >
                      {typeMeta.label}
                    </span>
                  )}
                  {err.lineNumber !== null && (
                    <span className="text-[10px] font-heading font-bold text-slate-600">
                      Dòng {err.lineNumber}
                    </span>
                  )}
                </div>

                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded text-[10px] font-heading font-bold border",
                    isMajor
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  )}
                >
                  {isMajor ? "Lỗi nặng" : "Lỗi nhẹ"}
                </span>
              </div>

              <div className="text-xs font-heading space-y-0.5 leading-snug">
                <p className="text-rose-600 line-through font-medium break-words">
                  {err.studentText}
                </p>
                <p className="text-emerald-700 font-bold break-words">
                  → {err.correctionText}
                </p>
              </div>

              {err.explanation && (
                <p className="text-[11px] font-heading text-slate-600 leading-snug flex items-start gap-1 pt-0.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>{err.explanation}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
