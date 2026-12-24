"use client";

import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import { MissionSubmissionType, SubmissionApprovalStatus } from "@/constants";
import { SUBMISSION_GRADING_CONFIG } from "../constants";
import {
  TeacherGradingSubmissionItem,
  ToggleAiErrorDismissResult,
} from "../types";
import type { OptimisticToggleErrorOutcome } from "./useSubmissionMutations";

interface UseSubmissionGradingFormParams {
  submission: TeacherGradingSubmissionItem;
  isSubmitting: boolean;
  hasPendingDismissErrors: boolean;
  onApprove: (
    id: string,
    coins: number,
    feedback: string,
    finalScore?: number | null,
    correctCount?: number | null,
    totalQuestions?: number | null
  ) => Promise<boolean>;
  onReject: (id: string, reason: string) => Promise<boolean>;
  onToggleDismissAiError: (
    submissionId: string,
    errorId: string,
    isDismissed: boolean,
    onOptimisticSync?: (next: ToggleAiErrorDismissResult) => void
  ) => Promise<OptimisticToggleErrorOutcome | null>;
}

/**
 * Micro-Hook chuyên trách Form Chấm bài trong Studio (`SubmissionGradingPanel`):
 * - Khởi tạo trực tiếp từ props (reset sạch qua `key` ở component cha - Quy tắc 8)
 * - Quản lý Điểm, Số câu đúng/tổng, Xu thưởng, Lời phê và hộp xác nhận Yêu cầu nộp lại
 * - Hỗ trợ phím tắt `Ctrl+Enter` / `Cmd+Enter` duyệt nhanh bài nộp
 */
export function useSubmissionGradingForm({
  submission,
  isSubmitting,
  hasPendingDismissErrors,
  onApprove,
  onReject,
  onToggleDismissAiError,
}: UseSubmissionGradingFormParams) {
  const isApproved =
    submission.approval_status === SubmissionApprovalStatus.APPROVED;
  const isRejected =
    submission.approval_status === SubmissionApprovalStatus.REJECTED;
  const isReadOnly = isApproved || isRejected;
  const showQuestionCountEditor =
    submission.submission_type === MissionSubmissionType.PLATFORM_PROOF ||
    submission.total_questions !== null;

  const [scoreInput, setScoreInput] = useState<number>(
    submission.final_score ??
      (submission.ai_suggested_coins <= 0
        ? SUBMISSION_GRADING_CONFIG.MIN_SCORE
        : (submission.ai_score ?? SUBMISSION_GRADING_CONFIG.MAX_SCORE))
  );
  const [correctCountInput, setCorrectCountInput] = useState<string>(
    submission.correct_count !== null ? String(submission.correct_count) : ""
  );
  const [totalQuestionsInput, setTotalQuestionsInput] = useState<string>(
    submission.total_questions !== null
      ? String(submission.total_questions)
      : ""
  );
  const [coinsInput, setCoinsInput] = useState<number>(
    isReadOnly
      ? (submission.final_coins ?? submission.ai_suggested_coins)
      : submission.ai_suggested_coins
  );
  const [feedbackInput, setFeedbackInput] = useState<string>(
    submission.teacher_feedback ?? ""
  );
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);

  const parsedCorrect =
    correctCountInput.trim() === ""
      ? null
      : Math.max(0, Number(correctCountInput));
  const parsedTotal =
    totalQuestionsInput.trim() === ""
      ? null
      : Math.max(0, Number(totalQuestionsInput));
  const isQuestionCountInvalid =
    parsedCorrect !== null &&
    parsedTotal !== null &&
    parsedCorrect > parsedTotal;

  const handleApplyAiComment = useCallback(
    (comment?: string) => {
      const text =
        typeof comment === "string"
          ? comment
          : submission.ai_raw_response?.overall_comment;
      if (text) {
        setFeedbackInput(text);
        toast.info("Đã chèn nhận xét của AI vào khung lời phê!");
      }
    },
    [submission.ai_raw_response?.overall_comment]
  );

  // Optimistic sync 0ms từ 1 nguồn tính toán duy nhất (`useSubmissionAiMutations`)
  const handleDismissAiError = useCallback(
    async (errorId: string, isDismissed: boolean) => {
      const syncFormInputs = (next: ToggleAiErrorDismissResult) => {
        if (next.ai_suggested_coins <= 0) {
          setScoreInput(SUBMISSION_GRADING_CONFIG.MIN_SCORE);
        } else if (next.ai_score !== null) {
          setScoreInput(next.ai_score);
        }
        setCoinsInput(next.ai_suggested_coins);
      };

      const updated = await onToggleDismissAiError(
        submission.id,
        errorId,
        isDismissed,
        syncFormInputs
      );
      if (!updated || updated.superseded) return;
      syncFormInputs(updated);
    },
    [onToggleDismissAiError, submission.id]
  );

  const handleCalcScoreFromQuestions = useCallback(() => {
    if (
      parsedCorrect !== null &&
      parsedTotal !== null &&
      parsedTotal > 0 &&
      parsedCorrect <= parsedTotal
    ) {
      const calculated =
        Math.round(
          (parsedCorrect / parsedTotal) *
            SUBMISSION_GRADING_CONFIG.MAX_SCORE *
            10
        ) / 10;
      setScoreInput(calculated);
    }
  }, [parsedCorrect, parsedTotal]);

  const handleConfirmApprove = useCallback(async () => {
    if (
      isReadOnly ||
      isSubmitting ||
      hasPendingDismissErrors ||
      isQuestionCountInvalid
    ) {
      return;
    }

    await onApprove(
      submission.id,
      coinsInput,
      feedbackInput,
      scoreInput,
      showQuestionCountEditor ? parsedCorrect : undefined,
      showQuestionCountEditor ? parsedTotal : undefined
    );
  }, [
    coinsInput,
    feedbackInput,
    hasPendingDismissErrors,
    isQuestionCountInvalid,
    isReadOnly,
    isSubmitting,
    onApprove,
    parsedCorrect,
    parsedTotal,
    scoreInput,
    showQuestionCountEditor,
    submission.id,
  ]);

  const handleConfirmReject = useCallback(
    async (reasonOverride?: string): Promise<boolean> => {
      if (isReadOnly || isSubmitting || hasPendingDismissErrors) {
        return false;
      }

      const finalReason =
        typeof reasonOverride === "string" ? reasonOverride : feedbackInput;
      const ok = await onReject(submission.id, finalReason);
      if (ok) {
        setIsRejectModalOpen(false);
      }
      return ok;
    },
    [
      feedbackInput,
      hasPendingDismissErrors,
      isReadOnly,
      isSubmitting,
      onReject,
      submission.id,
    ]
  );

  // Phím tắt `Ctrl + Enter` (hoặc `Cmd + Enter`) để duyệt bài tức thì
  useEffect(() => {
    if (isReadOnly) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !isRejectModalOpen) {
        e.preventDefault();
        void handleConfirmApprove();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleConfirmApprove, isReadOnly, isRejectModalOpen]);

  return {
    isApproved,
    isRejected,
    isReadOnly,
    showQuestionCountEditor,
    scoreInput,
    setScoreInput,
    correctCountInput,
    setCorrectCountInput,
    totalQuestionsInput,
    setTotalQuestionsInput,
    parsedCorrect,
    parsedTotal,
    isQuestionCountInvalid,
    coinsInput,
    setCoinsInput,
    feedbackInput,
    setFeedbackInput,
    isRejectModalOpen,
    setIsRejectModalOpen,
    handleApplyAiComment,
    handleDismissAiError,
    handleCalcScoreFromQuestions,
    handleConfirmApprove,
    handleConfirmReject,
  };
}
