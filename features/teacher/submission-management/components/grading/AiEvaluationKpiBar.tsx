"use client";

import { memo } from "react";
import Image from "next/image";
import { Award, CheckCircle2, ShieldCheck } from "lucide-react";
import { AiGradingStatus } from "@/constants";
import { cn } from "@/lib/utils";
import { SUBMISSION_MEDIA_PATHS } from "../../constants";
import { TeacherGradingSubmissionItem } from "../../types";

interface AiEvaluationKpiBarProps {
  submission: TeacherGradingSubmissionItem;
  stickyOnMobile?: boolean;
}

/**
 * Thanh 4 chỉ số KPI của AI (Điểm AI, Độ chính xác, Ảnh, Xu đề xuất)
 * - Bọc React.memo để không bị re-render mỗi khi cô giáo gõ lời nhận xét bên dưới
 * - Hỗ trợ ghim sticky trên mobile khi truyền `stickyOnMobile`
 */
export const AiEvaluationKpiBar = memo(function AiEvaluationKpiBar({
  submission,
  stickyOnMobile = false,
}: AiEvaluationKpiBarProps) {
  const aiStatus = submission.ai_grading_status;
  const activeErrorsCount = submission.errors.filter(
    (e) => !e.is_dismissed
  ).length;

  return (
    <div
      className={cn(
        "px-2.5 sm:px-4 py-2 sm:py-2.5 border-b border-slate-200/80 shrink-0",
        stickyOnMobile
          ? "sticky top-[calc(4rem+env(safe-area-inset-top,0px)+3rem)] z-10 bg-indigo-50/95 backdrop-blur-sm shadow-2xs lg:static lg:bg-indigo-50/45 lg:backdrop-blur-none lg:shadow-none"
          : "bg-indigo-50/45"
      )}
    >
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        <div className="bg-white rounded-xl px-1.5 sm:px-2.5 py-1.5 sm:py-2 border border-slate-200/80 shadow-2xs text-center space-y-0.5 min-w-0">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1 whitespace-nowrap">
            <Award className="hidden sm:block w-3 h-3 text-indigo-600 shrink-0" />
            <span>Điểm AI</span>
          </div>
          <div className="text-sm sm:text-base font-black text-indigo-700 tabular-nums leading-tight transition-all truncate">
            {submission.ai_score !== null
              ? `${submission.ai_score.toFixed(1)}/10`
              : "--"}
          </div>
        </div>

        <div className="bg-white rounded-xl px-1.5 sm:px-2.5 py-1.5 sm:py-2 border border-slate-200/80 shadow-2xs text-center space-y-0.5 min-w-0">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1 whitespace-nowrap">
            <CheckCircle2 className="hidden sm:block w-3 h-3 text-emerald-600 shrink-0" />
            <span className="sm:hidden">Đúng</span>
            <span className="hidden sm:inline">Độ chính xác</span>
          </div>
          <div className="text-sm sm:text-base font-black text-emerald-700 tabular-nums leading-tight transition-all truncate">
            {submission.correct_count !== null &&
            submission.total_questions !== null
              ? `${submission.correct_count}/${submission.total_questions}`
              : aiStatus !== AiGradingStatus.COMPLETED || !submission.readable
                ? "--"
                : activeErrorsCount === 0
                  ? "100%"
                  : `${activeErrorsCount} lỗi`}
          </div>
        </div>

        <div className="bg-white rounded-xl px-1.5 sm:px-2.5 py-1.5 sm:py-2 border border-slate-200/80 shadow-2xs text-center space-y-0.5 min-w-0">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1 whitespace-nowrap">
            <ShieldCheck
              className={cn(
                "hidden sm:block w-3 h-3 shrink-0",
                submission.readable ? "text-blue-600" : "text-rose-500"
              )}
            />
            <span>Ảnh</span>
          </div>
          <div
            className={cn(
              "text-xs sm:text-sm font-black pt-0.5 leading-tight whitespace-nowrap truncate",
              submission.readable ? "text-blue-700" : "text-rose-600"
            )}
          >
            {submission.readable ? "Rõ nét" : "Bị mờ"}
          </div>
        </div>

        <div className="bg-white rounded-xl px-1.5 sm:px-2.5 py-1.5 sm:py-2 border border-slate-200/80 shadow-2xs text-center space-y-0.5 min-w-0">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1 whitespace-nowrap">
            <Image
              src={SUBMISSION_MEDIA_PATHS.COIN_ICON}
              alt="Xu"
              width={14}
              height={14}
              style={{ height: "auto" }}
              className="hidden sm:block w-3.5 select-none shrink-0"
            />
            <span className="sm:hidden">Xu AI</span>
            <span className="hidden sm:inline">Xu đề xuất</span>
          </div>
          <div className="text-sm sm:text-base font-black text-amber-700 tabular-nums leading-tight transition-all truncate">
            +{submission.ai_suggested_coins}
          </div>
        </div>
      </div>
    </div>
  );
});
