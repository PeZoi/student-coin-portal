"use client";

import { useCallback, useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Bot,
  CheckCheck,
  Clock,
  Expand,
  Loader2,
  MessageSquareText,
  Phone,
  RefreshCw,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { Tooltip } from "@/components/ui/tooltip";
import { AiGradingStatus, SubmissionApprovalStatus } from "@/constants";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { SUBMISSION_DATE_FORMATS, SUBMISSION_MEDIA_PATHS } from "../constants";
import {
  OptimisticToggleErrorOutcome,
  SubmissionMutationAction,
} from "../hooks/useSubmissionMutations";
import { useSubmissionGradingForm } from "../hooks/useSubmissionGradingForm";
import {
  TeacherGradingSubmissionItem,
  ToggleAiErrorDismissResult,
} from "../types";
import { useManageSubmissionsContext } from "../contexts/ManageSubmissionsContext";
import { AiEvaluationKpiBar } from "./grading/AiEvaluationKpiBar";
import { AiEvaluationSummary } from "./grading/AiEvaluationSummary";
import { AiErrorBreakdownList } from "./grading/AiErrorBreakdownList";
import { TeacherGradingForm } from "./grading/TeacherGradingForm";
import { RejectSubmissionConfirmModal } from "./grading/RejectSubmissionConfirmModal";
import { MobileStudioBottomBar } from "./studio/MobileStudioBottomBar";

/**
 * Cột 2 (Phải): Container Bảng AI Đánh Giá & Chấm Điểm
 * - Tách toàn bộ state & logic form ra Micro-Hook `useSubmissionGradingForm` (Quy tắc 6)
 * - Dùng `key` để tự reset form không cần `useEffect` (Quy tắc 8)
 * - Chuyển học sinh kế tiếp bằng `selectStudentInStudio` (0ms không reload SSR!)
 */
export function SubmissionGradingPanel() {
  const {
    activeSubmission,
    nextPendingSubmission,
    selectStudentInStudio,
    aiPenaltyConfig,
    isGradingFullscreen,
    isSubmitting,
    submittingAction,
    pendingDismissErrorIds,
    hasPendingDismissErrors,
    handleApproveSubmission,
    handleRejectSubmission,
    handleTriggerAiGrading,
    handleToggleDismissAiError,
  } = useManageSubmissionsContext();

  if (!activeSubmission) return null;

  return (
    <SubmissionGradingFormContent
      key={`${activeSubmission.id}-${activeSubmission.approval_status}-${activeSubmission.ai_graded_at ?? "none"}`}
      submission={activeSubmission}
      majorErrorPenalty={aiPenaltyConfig.majorErrorPenalty}
      minorErrorPenalty={aiPenaltyConfig.minorErrorPenalty}
      nextPendingStudentId={nextPendingSubmission?.student_id ?? null}
      nextPendingStudentName={nextPendingSubmission?.student_name ?? null}
      isSubmitting={isSubmitting}
      submittingAction={submittingAction}
      pendingDismissErrorIds={pendingDismissErrorIds}
      hasPendingDismissErrors={hasPendingDismissErrors}
      isStudioFullscreen={isGradingFullscreen}
      onSelectNextStudent={selectStudentInStudio}
      onApprove={handleApproveSubmission}
      onReject={handleRejectSubmission}
      onTriggerAiGrading={handleTriggerAiGrading}
      onToggleDismissAiError={handleToggleDismissAiError}
    />
  );
}

interface SubmissionGradingFormContentProps {
  submission: TeacherGradingSubmissionItem;
  majorErrorPenalty: number;
  minorErrorPenalty: number;
  nextPendingStudentId: string | null;
  nextPendingStudentName: string | null;
  isSubmitting: boolean;
  submittingAction: SubmissionMutationAction;
  pendingDismissErrorIds: string[];
  hasPendingDismissErrors: boolean;
  isStudioFullscreen: boolean;
  onSelectNextStudent: (studentId: string) => void;
  onApprove: (
    id: string,
    coins: number,
    feedback: string,
    finalScore?: number | null,
    correctCount?: number | null,
    totalQuestions?: number | null
  ) => Promise<boolean>;
  onReject: (id: string, reason: string) => Promise<boolean>;
  onTriggerAiGrading: (id: string) => Promise<boolean>;
  onToggleDismissAiError: (
    submissionId: string,
    errorId: string,
    isDismissed: boolean,
    onOptimisticSync?: (next: ToggleAiErrorDismissResult) => void
  ) => Promise<OptimisticToggleErrorOutcome | null>;
}

function SubmissionGradingFormContent({
  submission,
  majorErrorPenalty,
  minorErrorPenalty,
  nextPendingStudentId,
  nextPendingStudentName,
  isSubmitting,
  submittingAction,
  pendingDismissErrorIds,
  hasPendingDismissErrors,
  isStudioFullscreen,
  onSelectNextStudent,
  onApprove,
  onReject,
  onTriggerAiGrading,
  onToggleDismissAiError,
}: SubmissionGradingFormContentProps) {
  const form = useSubmissionGradingForm({
    submission,
    isSubmitting,
    hasPendingDismissErrors,
    onApprove,
    onReject,
    onToggleDismissAiError,
  });

  const handleTriggerAi = useCallback(() => {
    void onTriggerAiGrading(submission.id);
  }, [onTriggerAiGrading, submission.id]);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const proofPhotos = useMemo(
    () => (submission.is_media_purged ? [] : submission.proof_image_urls),
    [submission.is_media_purged, submission.proof_image_urls]
  );
  const lightboxImages = useMemo(
    () =>
      proofPhotos.map((src, idx) => ({
        src,
        alt: `Trang ${idx + 1}`,
      })),
    [proofPhotos]
  );

  const isGradingAi = submittingAction === "grade_ai";
  const canRegradeAi =
    submission.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL &&
    !submission.is_media_purged &&
    submission.ai_grading_status === AiGradingStatus.COMPLETED;

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col overflow-x-clip lg:overflow-hidden",
        isStudioFullscreen ? "h-auto lg:h-full" : "h-auto lg:h-[740px]"
      )}
    >
      {/* 1. Top Header */}
      <div className="p-3 sm:p-4 rounded-t-2xl border-b border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <Bot className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
          <h3 className="text-xs font-black text-[#0F172A] uppercase tracking-wider truncate">
            AI Đánh Giá &amp; Chấm Điểm
          </h3>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-extrabold shrink-0 tabular-nums whitespace-nowrap">
          <Image
            src={SUBMISSION_MEDIA_PATHS.COIN_ICON}
            alt="Xu"
            width={14}
            height={14}
            style={{ height: "auto" }}
            className="w-3.5 select-none shrink-0"
          />
          <span>
            <span className="hidden sm:inline">Khung: </span>+{submission.min_reward_coins}~{submission.max_reward_coins} xu
          </span>
        </div>
      </div>

      {/* 1a. Mobile Info gọn (< lg) */}
      <div className="lg:hidden px-3 py-2 border-b border-slate-200/80 bg-white flex items-center justify-between gap-2 text-[11px] text-slate-500 flex-wrap shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          {submission.student_phone && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Phone className="w-3 h-3 text-slate-400" />
              {submission.student_phone}
            </span>
          )}
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="w-3 h-3 text-slate-400" />
            {formatDate(submission.created_at, SUBMISSION_DATE_FORMATS.SHORT)}
          </span>
        </div>

        {canRegradeAi && (
          <button
            type="button"
            disabled={isGradingAi || isSubmitting || hasPendingDismissErrors}
            onClick={handleTriggerAi}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={cn("w-3 h-3 shrink-0", isGradingAi && "animate-spin")}
            />
            <span>{isGradingAi ? "Đang chấm..." : "Chấm lại AI"}</span>
          </button>
        )}
      </div>

      {/* 1b. Sticky Wrapper trên Mobile (< lg): Ghim cả dải Ảnh bài làm + 4 KPI AI cùng nhau để đối chiếu mọi lúc */}
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top,0px)+3rem)] z-10 bg-white/95 backdrop-blur-sm shadow-2xs shrink-0 lg:static lg:bg-transparent lg:backdrop-blur-none lg:shadow-none">
        {proofPhotos.length > 0 && (
          <div className="lg:hidden px-3 py-1.5 border-b border-slate-200/70 flex items-center gap-2 overflow-x-auto scrollbar-none">
            {proofPhotos.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="relative group flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 shrink-0 cursor-pointer transition-colors"
              >
                <div className="w-7 h-8 rounded-lg overflow-hidden bg-slate-200 border border-slate-300/70 shrink-0">
                  <Image
                    src={imgUrl}
                    alt={`Trang ${idx + 1}`}
                    width={28}
                    height={32}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="text-left leading-tight">
                  <span className="text-[11px] font-bold text-slate-800 block tabular-nums">
                    Ảnh {idx + 1}
                  </span>
                  <span className="text-[10px] font-semibold text-[#0A62D6] inline-flex items-center gap-0.5">
                    <Expand className="w-2.5 h-2.5" />
                    Soi
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        <AiEvaluationKpiBar submission={submission} />
      </div>

      {/* 2. Nội dung: Cuộn tự nhiên trên Mobile (< lg), cuộn nội bộ trên Desktop (>= lg) */}
      <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain teacher-scrollbar will-change-scroll lg:[contain:paint] p-3.5 sm:p-4 space-y-4">
        {submission.student_note && (
          <div className="rounded-xl bg-amber-50/85 border border-amber-200/90 p-3 space-y-1 shadow-2xs">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <MessageSquareText className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Ghi chú của học sinh</span>
            </div>
            <p className="text-xs text-amber-950/90 leading-relaxed whitespace-pre-line">
              {submission.student_note}
            </p>
          </div>
        )}

        <AiEvaluationSummary
          submission={submission}
          isApproved={form.isReadOnly}
          isGradingAi={submittingAction === "grade_ai"}
          isActionDisabled={isSubmitting}
          onApplyAiComment={form.handleApplyAiComment}
          onTriggerAiGrading={handleTriggerAi}
        />

        <AiErrorBreakdownList
          errors={submission.errors}
          readable={submission.readable}
          submissionType={submission.submission_type}
          aiGradingStatus={submission.ai_grading_status}
          majorErrorPenalty={majorErrorPenalty}
          minorErrorPenalty={minorErrorPenalty}
          isReadOnly={form.isReadOnly}
          isDisabled={isSubmitting}
          pendingErrorIds={pendingDismissErrorIds}
          onToggleDismissError={form.handleDismissAiError}
        />

        <TeacherGradingForm
          submission={submission}
          isApproved={form.isReadOnly}
          showQuestionCountEditor={form.showQuestionCountEditor}
          scoreInput={form.scoreInput}
          onScoreChange={form.setScoreInput}
          correctCountInput={form.correctCountInput}
          onCorrectCountChange={form.setCorrectCountInput}
          totalQuestionsInput={form.totalQuestionsInput}
          onTotalQuestionsChange={form.setTotalQuestionsInput}
          parsedCorrect={form.parsedCorrect}
          parsedTotal={form.parsedTotal}
          isQuestionCountInvalid={form.isQuestionCountInvalid}
          onCalcScoreFromQuestions={form.handleCalcScoreFromQuestions}
          coinsInput={form.coinsInput}
          onCoinsChange={form.setCoinsInput}
          feedbackInput={form.feedbackInput}
          onFeedbackChange={form.setFeedbackInput}
          onApplyAiComment={form.handleApplyAiComment}
        />
      </div>

      {/* 3. Sticky Footer (Desktop >= lg giữ nguyên 100%; Mobile dùng MobileStudioBottomBar) */}
      <div className="hidden lg:flex p-3.5 border-t border-slate-200/80 bg-slate-50/90 flex-col sm:flex-row items-center gap-2 shrink-0">
        {form.isReadOnly ? (
          <>
            {form.isApproved ? (
              <div className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold">
                <CheckCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {!submission.reviewed_by
                    ? `AI tự động duyệt (+${submission.final_coins ?? form.coinsInput} xu)`
                    : `Đã duyệt (+${submission.final_coins ?? form.coinsInput} xu)`}
                </span>
              </div>
            ) : (
              <div className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-bold">
                <RotateCcw className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Đã yêu cầu nộp lại bài</span>
              </div>
            )}

            {nextPendingStudentId && (
              <Tooltip
                content={
                  nextPendingStudentName
                    ? `Chấm tiếp bài của ${nextPendingStudentName}`
                    : "Chấm học sinh tiếp theo"
                }
                side="top"
                wrapperClassName="w-full sm:w-auto"
              >
                <button
                  type="button"
                  onClick={() => onSelectNextStudent(nextPendingStudentId)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#0A62D6] hover:bg-[#0850B0] text-white text-xs sm:text-sm font-bold transition-all shadow-xs shrink-0 cursor-pointer"
                >
                  <span>Chấm học sinh tiếp theo</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </Tooltip>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={isSubmitting || hasPendingDismissErrors}
              onClick={() => form.setIsRejectModalOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/90 text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submittingAction === "reject" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Đang gửi...</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>Yêu cầu nộp lại</span>
                </>
              )}
            </button>

            <Tooltip
              content="Phím tắt: Ctrl + Enter"
              side="top"
              wrapperClassName="w-full sm:flex-1"
            >
              <button
                type="button"
                disabled={
                  isSubmitting ||
                  hasPendingDismissErrors ||
                  form.isQuestionCountInvalid
                }
                onClick={() => void form.handleConfirmApprove()}
                className="w-full inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer active:scale-98 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submittingAction === "approve" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Đang duyệt bài...</span>
                  </>
                ) : (
                  <>
                    <CheckCheck className="w-4 h-4 shrink-0" />
                    <span>Duyệt (+{form.coinsInput} xu)</span>
                  </>
                )}
              </button>
            </Tooltip>
          </>
        )}
      </div>

      {/* Thanh tác vụ cố định đáy màn hình cho Mobile Studio (< lg, render qua Portal) */}
      <MobileStudioBottomBar
        scoreInput={form.scoreInput}
        coinsInput={form.coinsInput}
        finalCoins={submission.final_coins}
        reviewedBy={submission.reviewed_by}
        isReadOnly={form.isReadOnly}
        isApproved={form.isApproved}
        isSubmitting={isSubmitting}
        submittingAction={submittingAction}
        hasPendingDismissErrors={hasPendingDismissErrors}
        isQuestionCountInvalid={form.isQuestionCountInvalid}
        nextPendingStudentId={nextPendingStudentId}
        onOpenReject={() => form.setIsRejectModalOpen(true)}
        onConfirmApprove={() => void form.handleConfirmApprove()}
        onSelectNextStudent={onSelectNextStudent}
      />

      {/* Lightbox mở từ Mini Proof Strip trên Tab AI Mobile */}
      <ImageLightbox
        images={lightboxImages}
        initialIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />

      {/* Hộp xác nhận trước khi gửi Yêu cầu nộp lại bài (chống bấm nhầm) */}
      <RejectSubmissionConfirmModal
        key={form.isRejectModalOpen ? `reject-${submission.id}` : "closed"}
        isOpen={form.isRejectModalOpen}
        studentName={submission.student_name}
        initialReason={form.feedbackInput}
        isSubmitting={submittingAction === "reject"}
        onClose={() => form.setIsRejectModalOpen(false)}
        onConfirm={form.handleConfirmReject}
      />
    </div>
  );
}
