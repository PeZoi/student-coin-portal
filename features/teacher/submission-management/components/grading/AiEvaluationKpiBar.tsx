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
}

/**
 * Thanh 4 chỉ số KPI của AI (Điểm AI, Độ chính xác, Ảnh, Xu đề xuất)
 * - Bọc React.memo để không bị re-render mỗi khi cô giáo gõ lời nhận xét bên dưới
 */
export const AiEvaluationKpiBar = memo(function AiEvaluationKpiBar({
  submission,
}: AiEvaluationKpiBarProps) {
  const aiStatus = submission.ai_grading_status;
  const activeErrorsCount = submission.errors.filter(
    (e) => !e.is_dismissed
  ).length;

  return (
    <div className="px-3.5 sm:px-4 py-2.5 border-b border-slate-200/80 bg-indigo-50/45 shrink-0">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-white rounded-xl px-2.5 py-2 border border-slate-200/80 shadow-2xs text-center space-y-0.5">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
            <Award className="w-3 h-3 text-indigo-600" />
            <span>Điểm AI</span>
          </div>
          <div className="text-base font-black text-indigo-700 tabular-nums leading-tight transition-all">
            {submission.ai_score !== null
              ? `${submission.ai_score.toFixed(1)}/10`
              : "--"}
          </div>
        </div>

        <div className="bg-white rounded-xl px-2.5 py-2 border border-slate-200/80 shadow-2xs text-center space-y-0.5">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Độ chính xác</span>
          </div>
          <div className="text-base font-black text-emerald-700 tabular-nums leading-tight transition-all">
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

        <div className="bg-white rounded-xl px-2.5 py-2 border border-slate-200/80 shadow-2xs text-center space-y-0.5">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
            <ShieldCheck
              className={cn(
                "w-3 h-3",
                submission.readable ? "text-blue-600" : "text-rose-500"
              )}
            />
            <span>Ảnh</span>
          </div>
          <div
            className={cn(
              "text-sm font-black pt-0.5 leading-tight",
              submission.readable ? "text-blue-700" : "text-rose-600"
            )}
          >
            {submission.readable ? "Rõ nét" : "Bị mờ"}
          </div>
        </div>

        <div className="bg-white rounded-xl px-2.5 py-2 border border-slate-200/80 shadow-2xs text-center space-y-0.5">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
            <Image
              src={SUBMISSION_MEDIA_PATHS.COIN_ICON}
              alt="Xu Heo Đất"
              width={14}
              height={14}
              style={{ height: "auto" }}
              className="w-3.5 select-none shrink-0"
            />
            <span>Xu đề xuất</span>
          </div>
          <div className="text-base font-black text-amber-700 tabular-nums leading-tight transition-all">
            +{submission.ai_suggested_coins}
          </div>
        </div>
      </div>
    </div>
  );
});
