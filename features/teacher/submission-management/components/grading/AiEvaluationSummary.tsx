"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Award,
  ChevronDown,
  ChevronUp,
  Copy,
  Wand2,
  HelpCircle,
  Loader2,
  RefreshCw,
  Scissors,
  Bot,
} from "lucide-react";
import { toast } from "sonner";
import { AiGradingStatus } from "@/constants";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { SUBMISSION_MEDIA_PATHS } from "../../constants";
import { TeacherGradingSubmissionItem } from "../../types";

interface AiEvaluationSummaryProps {
  submission: TeacherGradingSubmissionItem;
  isApproved: boolean;
  isGradingAi?: boolean;
  isActionDisabled?: boolean;
  onApplyAiComment: (comment: string) => void;
  onTriggerAiGrading?: () => void;
}

/**
 * Khối 1 trong Panel Chấm bài: Bảng chỉ số AI tổng quan (Trạng thái chấm AI, 4 Mini KPI,
 * Nhận xét AI, Điểm AI chưa chắc chắn và OCR chữ viết tay)
 */
export function AiEvaluationSummary({
  submission,
  isApproved,
  isGradingAi = false,
  isActionDisabled = false,
  onApplyAiComment,
  onTriggerAiGrading,
}: AiEvaluationSummaryProps) {
  const [showOcrText, setShowOcrText] = useState(false);
  const [showSuggestedRevision, setShowSuggestedRevision] = useState(false);

  const aiStatus = submission.ai_grading_status;
  const isAiRunning =
    aiStatus === AiGradingStatus.PENDING ||
    aiStatus === AiGradingStatus.PROCESSING;
  const isAiFailed = aiStatus === AiGradingStatus.FAILED;
  const isAiNotRunYet =
    aiStatus === AiGradingStatus.IDLE || aiStatus === AiGradingStatus.SKIPPED;
  const canTriggerAi =
    !isApproved && !submission.is_media_purged && Boolean(onTriggerAiGrading);
  const activeErrorsCount = submission.errors.filter(
    (e) => !e.is_dismissed
  ).length;

  const handleCopyText = (text: string | undefined, successMsg: string) => {
    if (text) {
      navigator.clipboard.writeText(text);
      toast.success(successMsg);
    }
  };

  return (
    <div
      className={cn(
        "p-3.5 rounded-2xl border space-y-3",
        isAiFailed
          ? "bg-rose-50/70 border-rose-200"
          : !submission.readable
            ? "bg-rose-50 border-rose-200"
            : "bg-indigo-50/40 border-indigo-100"
      )}
    >
      {/* Trạng thái AI đang chạy nền */}
      {isAiRunning && (
        <div className="flex items-start justify-between gap-2.5 p-2.5 rounded-xl bg-white border border-indigo-200 text-indigo-900 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">AI đang chấm bài làm này...</p>
              <p className="text-[11px] text-indigo-700/80 mt-0.5">
                Kết quả sẽ tự động cập nhật sau ít giây, cô giáo có thể xem ảnh hoặc chờ giây lát.
              </p>
            </div>
          </div>
          {canTriggerAi && (
            <button
              type="button"
              disabled={isGradingAi || isActionDisabled}
              onClick={onTriggerAiGrading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={cn("w-3 h-3", isGradingAi && "animate-spin")}
              />
              <span>{isGradingAi ? "Đang chấm..." : "Chấm ngay"}</span>
            </button>
          )}
        </div>
      )}

      {/* Trạng thái AI chấm lỗi */}
      {isAiFailed && (
        <div className="flex items-start justify-between gap-2.5 p-2.5 rounded-xl bg-white border border-rose-200 text-rose-800 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold">AI chưa thể chấm tự động bài này</p>
              <p className="text-[11px] text-rose-600 mt-0.5 break-words">
                {submission.ai_grading_error ||
                  "Kết nối AI gặp sự cố tạm thời. Cô giáo có thể thử chấm lại hoặc tự chấm tay."}
              </p>
            </div>
          </div>
          {canTriggerAi && (
            <button
              type="button"
              disabled={isGradingAi || isActionDisabled}
              onClick={onTriggerAiGrading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isGradingAi ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <RefreshCw className="w-3 h-3" />
              )}
              <span>{isGradingAi ? "Đang chấm..." : "Thử chấm AI lại"}</span>
            </button>
          )}
        </div>
      )}

      {/* Bài tắt AI hoặc bài cũ chưa chấm AI */}
      {isAiNotRunYet && (
        <div className="flex items-start justify-between gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <Bot className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-800">
                {aiStatus === AiGradingStatus.SKIPPED
                  ? "Bài tập đang bật chế độ giáo viên tự chấm"
                  : "Bài nộp chưa có dữ liệu chấm nháp AI"}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {submission.is_media_purged
                  ? "Ảnh bài làm đã được dọn dẹp khỏi lưu trữ."
                  : "Cô giáo có thể tự chấm điểm hoặc bấm nhờ AI chấm nháp hỗ trợ."}
              </p>
            </div>
          </div>
          {canTriggerAi && (
            <button
              type="button"
              disabled={isGradingAi || isActionDisabled}
              onClick={onTriggerAiGrading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0A62D6] hover:bg-[#0850B0] text-white text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isGradingAi ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>{isGradingAi ? "Đang chấm..." : "Chấm nháp bằng AI"}</span>
            </button>
          )}
        </div>
      )}

      {/* Cảnh báo ảnh bị cắt phần cuối */}
      {submission.ai_raw_response?.possibly_truncated && (
        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
          <Scissors className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Ảnh bài làm có thể bị cắt mất một phần</p>
            <p className="text-[11px] text-amber-800/90 mt-0.5">
              AI nhận thấy dòng cuối hoặc mép ảnh có dấu hiệu bị cắt ngang, cô giáo kiểm tra lại ảnh gốc trước khi chốt điểm nhé.
            </p>
          </div>
        </div>
      )}

      {/* Cảnh báo ảnh mờ nếu bài không đọc được */}
      {!submission.readable && (
        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-white/90 border border-rose-200 text-rose-800 text-xs font-semibold">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Chất lượng ảnh không đảm bảo</p>
            <p className="text-[11px] text-rose-600 mt-0.5">
              {submission.unreadable_reason ||
                "Ảnh chụp mờ hoặc thiếu sáng, đề xuất yêu cầu học sinh chụp lại."}
            </p>
          </div>
        </div>
      )}

      {/* Grid 4 Chỉ số thật từ DB: Điểm AI, Độ chính xác, Chất lượng ảnh, Xu đề xuất */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-white rounded-xl p-2.5 border border-slate-200/80 shadow-2xs text-center space-y-0.5">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
            <Award className="w-3 h-3 text-indigo-600" />
            <span>Điểm AI</span>
          </div>
          <div className="text-base font-black text-indigo-700 tabular-nums">
            {submission.ai_score !== null
              ? `${submission.ai_score.toFixed(1)}/10`
              : "--"}
          </div>
        </div>

        <div className="bg-white rounded-xl p-2.5 border border-slate-200/80 shadow-2xs text-center space-y-0.5">
          <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Độ chính xác</span>
          </div>
          <div className="text-base font-black text-emerald-700 tabular-nums">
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

        <div className="bg-white rounded-xl p-2.5 border border-slate-200/80 shadow-2xs text-center space-y-0.5">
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
              "text-sm font-black pt-0.5",
              submission.readable ? "text-blue-700" : "text-rose-600"
            )}
          >
            {submission.readable ? "Rõ nét" : "Bị mờ"}
          </div>
        </div>

        <div className="bg-white rounded-xl p-2.5 border border-slate-200/80 shadow-2xs text-center space-y-0.5">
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
          <div className="text-base font-black text-amber-700 tabular-nums">
            +{submission.ai_suggested_coins}
          </div>
        </div>
      </div>

      {/* Nhận xét tổng quan của AI */}
      {submission.ai_raw_response?.overall_comment && (
        <div className="bg-white/95 rounded-xl p-3 border border-indigo-100/80 shadow-2xs space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Đánh giá từ AI Trợ Giảng</span>
            </div>
            <div className="flex items-center gap-2.5">
              {canTriggerAi && aiStatus === AiGradingStatus.COMPLETED && (
                <Tooltip
                  content="Yêu cầu AI phân tích và chấm lại bài làm này"
                  side="top"
                >
                  <button
                    type="button"
                    disabled={isGradingAi || isActionDisabled}
                    onClick={onTriggerAiGrading}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      className={cn("w-3 h-3", isGradingAi && "animate-spin")}
                    />
                    <span>{isGradingAi ? "Đang chấm..." : "Chấm lại AI"}</span>
                  </button>
                </Tooltip>
              )}
              {!isApproved && (
                <Tooltip
                  content="Dùng nội dung này làm lời nhận xét gửi học sinh"
                  side="top"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onApplyAiComment(submission.ai_raw_response!.overall_comment!)
                    }
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0A62D6] hover:underline cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Dùng nhận xét này</span>
                  </button>
                </Tooltip>
              )}
            </div>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            {submission.ai_raw_response.overall_comment}
          </p>
        </div>
      )}

      {/* Điểm AI chưa chắc chắn */}
      {submission.ai_raw_response?.uncertainties &&
        submission.ai_raw_response.uncertainties.length > 0 && (
          <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200/80 space-y-1">
            <span className="text-[11px] font-bold text-amber-900 flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Điểm AI cần cô giáo kiểm tra lại:</span>
            </span>
            <ul className="text-[11px] text-amber-800 space-y-0.5 pl-4 list-disc">
              {submission.ai_raw_response.uncertainties.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

      {/* Khung OCR Nhận diện chữ viết tay */}
      {submission.ai_raw_response?.transcribed_text && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowOcrText((prev) => !prev)}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-xs font-bold text-[#0A62D6] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>
                {showOcrText
                  ? "Ẩn văn bản nhận diện từ vở (OCR)"
                  : "Xem văn bản nhận diện từ vở (OCR)"}
              </span>
            </div>
            {showOcrText ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showOcrText && (
            <div className="mt-2 p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold border-b border-slate-100 pb-1.5">
                <span>Nội dung AI trích xuất từ chữ viết tay:</span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      submission.ai_raw_response?.transcribed_text,
                      "Đã sao chép văn bản nhận diện OCR vào bộ nhớ tạm!"
                    )
                  }
                  className="inline-flex items-center gap-1 text-[#0A62D6] hover:underline cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Sao chép</span>
                </button>
              </div>
              <p className="leading-relaxed font-mono text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-100 whitespace-pre-line">
                &ldquo;{submission.ai_raw_response.transcribed_text}&rdquo;
              </p>
            </div>
          )}
        </div>
      )}

      {/* Khung Bản viết lại gợi ý từ AI */}
      {submission.ai_raw_response?.suggested_revision && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowSuggestedRevision((prev) => !prev)}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200/80 text-xs font-bold text-emerald-800 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {showSuggestedRevision
                  ? "Ẩn bản viết lại gợi ý (AI)"
                  : "Xem bản viết lại gợi ý (AI)"}
              </span>
            </div>
            {showSuggestedRevision ? (
              <ChevronUp className="w-4 h-4 text-emerald-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-emerald-500" />
            )}
          </button>

          {showSuggestedRevision && (
            <div className="mt-2 p-3 rounded-xl bg-white border border-emerald-200 text-xs text-slate-700 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between text-[11px] text-emerald-700 font-semibold border-b border-emerald-100 pb-1.5">
                <span>Đoạn văn gợi ý sau khi đã sửa lỗi:</span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      submission.ai_raw_response?.suggested_revision,
                      "Đã sao chép bản viết lại gợi ý vào bộ nhớ tạm!"
                    )
                  }
                  className="inline-flex items-center gap-1 text-emerald-700 hover:underline cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Sao chép</span>
                </button>
              </div>
              <p className="leading-relaxed text-slate-800 bg-emerald-50/40 p-2.5 rounded-lg border border-emerald-100 whitespace-pre-line">
                {submission.ai_raw_response.suggested_revision}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
