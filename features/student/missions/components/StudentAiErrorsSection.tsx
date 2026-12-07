"use client";

import { useState } from "react";
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Wand2,
} from "lucide-react";
import { AI_ERROR_TYPE_META, AiGradingSeverity } from "@/constants";
import { cn } from "@/lib/utils";
import { StudentSubmissionAiErrorItem } from "../types";

interface StudentAiErrorsSectionProps {
  errors: StudentSubmissionAiErrorItem[];
  suggestedRevision?: string | null;
}

/**
 * Hiển thị danh sách lỗi sai AI đã chỉ ra (sau khi loại bỏ các lỗi được cô giáo bỏ qua)
 * và bản viết lại gợi ý hoàn chỉnh (khi bài đã hoàn thành).
 */
export function StudentAiErrorsSection({
  errors,
  suggestedRevision,
}: StudentAiErrorsSectionProps) {
  const [showSuggestedRevision, setShowSuggestedRevision] = useState(false);

  const trimmedRevision = suggestedRevision?.trim() || null;
  if (errors.length === 0 && !trimmedRevision) return null;

  return (
    <div className="space-y-2">
      {errors.length > 0 && (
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
      )}

      {trimmedRevision && (
        <div className="rounded-xl bg-white/90 border border-teal-200/90 overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => setShowSuggestedRevision((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-teal-50/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-5 h-5 rounded-md bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                <Wand2 className="w-3.5 h-3.5" />
              </div>
              <span className="font-heading font-black text-teal-950 text-[11px] sm:text-xs truncate">
                Gợi ý viết lại hoàn chỉnh
              </span>
            </div>
            {showSuggestedRevision ? (
              <ChevronUp className="w-4 h-4 text-teal-600 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-teal-600 shrink-0" />
            )}
          </button>

          {showSuggestedRevision && (
            <div className="px-3 pb-3 pt-1 border-t border-teal-100 space-y-1">
              <p className="text-[10px] font-heading font-semibold text-teal-700">
                Em tham khảo bản đã sửa lỗi bên dưới để rút kinh nghiệm cho bài sau nhé:
              </p>
              <p className="text-xs font-heading text-slate-800 leading-relaxed bg-teal-50/50 p-2.5 rounded-lg border border-teal-100 whitespace-pre-line break-words">
                {trimmedRevision}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
