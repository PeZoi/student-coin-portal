"use client";

import { useState, useCallback, useRef } from "react";
import { useSWRConfig, KeyedMutator } from "swr";
import { toast } from "sonner";
import {
  CACHE_KEYS,
  MissionSubmissionType,
  SubmissionApprovalStatus,
} from "@/constants";
import {
  computeSubjectiveCoins,
  computeSubjectiveScore,
} from "@/lib/ai/aiClient";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import { getErrorMessage } from "@/lib/http/httpClient";
import { SUBMISSION_GRADING_CONFIG } from "../constants";
import {
  AiPenaltyDisplayConfig,
  MissionSubmissionDetailPayload,
  TeacherGradingSubmissionItem,
  ToggleAiErrorDismissResult,
} from "../types";
import { submissionService } from "../services/submissionService";

export type SubmissionMutationAction =
  | "approve"
  | "reject"
  | "batch_approve"
  | "grade_ai"
  | "batch_grade_ai"
  | null;

export interface OptimisticToggleErrorOutcome extends ToggleAiErrorDismissResult {
  rolledBack?: boolean;
  superseded?: boolean;
}

const DEFAULT_AI_PENALTY: AiPenaltyDisplayConfig = {
  majorErrorPenalty: 1,
  minorErrorPenalty: 0.5,
};

function recomputeSubmissionWithErrorToggle(
  sub: TeacherGradingSubmissionItem,
  errorId: string,
  isDismissed: boolean,
  penalty: AiPenaltyDisplayConfig
): TeacherGradingSubmissionItem {
  const nextErrors = sub.errors.map((err) =>
    err.id === errorId ? { ...err, is_dismissed: isDismissed } : err
  );

  if (
    !sub.readable ||
    sub.submission_type !== MissionSubmissionType.SUBJECTIVE_WRITING
  ) {
    return { ...sub, errors: nextErrors };
  }

  const activeErrors = nextErrors.filter((err) => !err.is_dismissed);
  const nextScore = computeSubjectiveScore(
    activeErrors,
    penalty.majorErrorPenalty,
    penalty.minorErrorPenalty
  );
  const nextCoins = computeSubjectiveCoins(
    nextScore,
    sub.min_reward_coins,
    sub.max_reward_coins
  );

  return {
    ...sub,
    errors: nextErrors,
    ai_score: nextScore,
    ai_suggested_coins: nextCoins,
  };
}

interface UseSubmissionMutationsParams {
  submissionsList: TeacherGradingSubmissionItem[];
  validAiPendingIds: string[];
  batchAiGradableIds: string[];
  mutateDetail: KeyedMutator<MissionSubmissionDetailPayload | null>;
}

/**
 * Micro-Hook: Xử lý các thao tác ghi dữ liệu thật (Duyệt bài, Yêu cầu nộp lại, Duyệt nhanh & Chấm AI hàng loạt)
 * - Gọi API thật -> Postgres RPC Atomic ACID Transaction
 * - Tự động đồng bộ lại SWR Detail, SWR Overview và Sidebar Badges giáo viên
 */
export function useSubmissionMutations({
  submissionsList,
  validAiPendingIds,
  batchAiGradableIds,
  mutateDetail,
}: UseSubmissionMutationsParams) {
  const { mutate: globalMutate } = useSWRConfig();
  const [submittingAction, setSubmittingAction] =
    useState<SubmissionMutationAction>(null);
  const [pendingDismissErrorIds, setPendingDismissErrorIds] = useState<string[]>(
    []
  );
  const pendingDismissIdsRef = useRef<Set<string>>(new Set());
  const dismissSeqRef = useRef<number>(0);
  const isSubmitting = submittingAction !== null;
  const hasPendingDismissErrors = pendingDismissErrorIds.length > 0;

  // Đồng bộ toàn bộ cache liên quan (Detail + Overview + Sidebar Badges + Dashboard + Roster + Leaderboard + Pet Bag)
  const revalidateRelatedCaches = useCallback(async () => {
    await Promise.all([
      mutateDetail(),
      invalidateSwrKeys(globalMutate, [
        matchKeyPrefix(CACHE_KEYS.SUBMISSIONS.OVERVIEW_PREFIX),
        matchKeyPrefix(CACHE_KEYS.SIDEBAR.TEACHER_BADGES_PREFIX),
        matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
        matchKeyPrefix(CACHE_KEYS.ROSTER.STUDENTS_PREFIX),
        CACHE_KEYS.STUDENTS.MANAGE_ALL,
        matchKeyPrefix(CACHE_KEYS.LEADERBOARD.MONTHLY_PREFIX),
        matchKeyPrefix(CACHE_KEYS.LEADERBOARD.STUDENT_PREFIX),
        CACHE_KEYS.PETS.STUDENT_BAG,
      ]),
    ]);
  }, [mutateDetail, globalMutate]);

  // 1. Duyệt 1 bài nộp & Cộng xu Heo Đất (`POST /api/teacher/submissions/[id]/approve`)
  const handleApproveSubmission = useCallback(
    async (
      submissionId: string,
      finalCoins: number,
      teacherFeedback: string,
      finalScore?: number | null,
      correctCount?: number | null,
      totalQuestions?: number | null
    ): Promise<boolean> => {
      const target = submissionsList.find((s) => s.id === submissionId);
      if (!target) return false;

      if (target.approval_status === SubmissionApprovalStatus.APPROVED) {
        toast.info("Bài nộp này đã được duyệt và cộng xu trước đó.");
        return false;
      }

      if (
        correctCount != null &&
        totalQuestions != null &&
        correctCount > totalQuestions
      ) {
        toast.error("Số câu đúng không được lớn hơn tổng số câu hỏi!");
        return false;
      }

      const safeCoins = Math.max(
        SUBMISSION_GRADING_CONFIG.MIN_COINS,
        Math.round(finalCoins)
      );
      const feedbackText =
        teacherFeedback.trim() ||
        SUBMISSION_GRADING_CONFIG.DEFAULT_APPROVE_FEEDBACK;

      setSubmittingAction("approve");
      try {
        await submissionService.approveSubmission(submissionId, {
          final_coins: safeCoins,
          final_score:
            finalScore !== undefined
              ? finalScore
              : (target.final_score ?? target.ai_score),
          teacher_feedback: feedbackText,
          correct_count: correctCount,
          total_questions: totalQuestions,
        });

        await revalidateRelatedCaches();
        toast.success(
          `Đã duyệt bài của ${target.student_name} (+${safeCoins} xu Heo Đất)!`
        );
        return true;
      } catch (err: unknown) {
        toast.error(
          getErrorMessage(err, "Không thể duyệt bài nộp. Vui lòng thử lại.")
        );
        return false;
      } finally {
        setSubmittingAction(null);
      }
    },
    [submissionsList, revalidateRelatedCaches]
  );

  // 2. Từ chối / Yêu cầu nộp lại (`POST /api/teacher/submissions/[id]/reject`)
  const handleRejectSubmission = useCallback(
    async (submissionId: string, rejectReason: string): Promise<boolean> => {
      const target = submissionsList.find((s) => s.id === submissionId);
      if (!target) return false;

      const reasonText =
        rejectReason.trim() || SUBMISSION_GRADING_CONFIG.DEFAULT_REJECT_FEEDBACK;

      setSubmittingAction("reject");
      try {
        await submissionService.rejectSubmission(submissionId, {
          teacher_feedback: reasonText,
        });

        await revalidateRelatedCaches();
        toast.info(`Đã gửi yêu cầu nộp lại bài cho ${target.student_name}.`);
        return true;
      } catch (err: unknown) {
        toast.error(
          getErrorMessage(
            err,
            "Không thể gửi yêu cầu nộp lại. Vui lòng thử lại."
          )
        );
        return false;
      } finally {
        setSubmittingAction(null);
      }
    },
    [submissionsList, revalidateRelatedCaches]
  );

  // 3. Duyệt nhanh hàng loạt bài hợp lệ trong 1 round-trip RPC (`POST /api/teacher/submissions/batch-approve`)
  const handleBatchApproveValid = useCallback(async (): Promise<boolean> => {
    if (validAiPendingIds.length === 0) {
      toast.info("Không có bài nộp hợp lệ nào đang chờ duyệt nhanh.");
      return false;
    }

    setSubmittingAction("batch_approve");
    try {
      const result = await submissionService.batchApproveSubmissions({
        submission_ids: validAiPendingIds,
        teacher_feedback:
          SUBMISSION_GRADING_CONFIG.DEFAULT_BATCH_APPROVE_FEEDBACK,
      });

      await revalidateRelatedCaches();
      toast.success(
        `Đã duyệt nhanh ${result.approved_count} bài nộp hợp lệ (+${result.total_coins_awarded} xu)!`
      );
      return true;
    } catch (err: unknown) {
      toast.error(
        getErrorMessage(err, "Không thể duyệt hàng loạt bài nộp.")
      );
      return false;
    } finally {
      setSubmittingAction(null);
    }
  }, [validAiPendingIds, revalidateRelatedCaches]);

  // 4. Kích hoạt chấm nháp / chấm lại bằng AI (`POST /api/teacher/submissions/[id]/grade-ai`)
  const handleTriggerAiGrading = useCallback(
    async (submissionId: string): Promise<boolean> => {
      const target = submissionsList.find((s) => s.id === submissionId);
      if (!target) return false;

      if (target.is_media_purged) {
        toast.error(
          "Ảnh bài làm đã được dọn dẹp khỏi lưu trữ, không thể chấm lại bằng AI."
        );
        return false;
      }

      setSubmittingAction("grade_ai");
      try {
        const res = await submissionService.triggerAiGrading(submissionId);
        await revalidateRelatedCaches();
        toast.success(res.message || "Đã hoàn tất chấm nháp bằng AI!");
        return true;
      } catch (err: unknown) {
        await revalidateRelatedCaches().catch(() => {});
        toast.error(
          getErrorMessage(err, "Không thể chấm bài bằng AI lúc này.")
        );
        return false;
      } finally {
        setSubmittingAction(null);
      }
    },
    [submissionsList, revalidateRelatedCaches]
  );

  // 5. Từ chối (bỏ qua) hoặc khôi phục 1 lỗi AI bắt sai với Optimistic UI 0ms
  const handleToggleDismissAiError = useCallback(
    async (
      submissionId: string,
      errorId: string,
      isDismissed: boolean
    ): Promise<OptimisticToggleErrorOutcome | null> => {
      if (pendingDismissIdsRef.current.has(errorId)) {
        return null;
      }

      const reqSeq = ++dismissSeqRef.current;
      pendingDismissIdsRef.current.add(errorId);
      setPendingDismissErrorIds(Array.from(pendingDismissIdsRef.current));

      let optimisticOutcome: OptimisticToggleErrorOutcome | null = null;

      // 1. Cập nhật cache SWR ngay lập tức (0ms) để card, điểm và xu thay đổi mượt mà
      await mutateDetail(
        (prev) => {
          if (!prev) return prev;
          const penalty = prev.aiPenaltyConfig ?? DEFAULT_AI_PENALTY;
          return {
            ...prev,
            submissions: prev.submissions.map((sub) => {
              if (sub.id !== submissionId) return sub;
              const updated = recomputeSubmissionWithErrorToggle(
                sub,
                errorId,
                isDismissed,
                penalty
              );
              optimisticOutcome = {
                error_id: errorId,
                is_dismissed: isDismissed,
                ai_score: updated.ai_score,
                ai_suggested_coins: updated.ai_suggested_coins,
              };
              return updated;
            }),
          };
        },
        { revalidate: false }
      );

      try {
        const result = await submissionService.toggleAiErrorDismiss(
          submissionId,
          errorId,
          isDismissed
        );

        const isLatest = reqSeq === dismissSeqRef.current;
        if (isLatest) {
          // Đồng bộ chính xác điểm/xu từ server (không cần refetch cả trang)
          await mutateDetail(
            (prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                submissions: prev.submissions.map((sub) =>
                  sub.id === submissionId
                    ? {
                        ...sub,
                        ai_score: result.ai_score,
                        ai_suggested_coins: result.ai_suggested_coins,
                      }
                    : sub
                ),
              };
            },
            { revalidate: false }
          );
        }

        toast.success(
          isDismissed
            ? "Đã bỏ qua lỗi AI và cập nhật điểm đề xuất!"
            : "Đã khôi phục lỗi AI và cập nhật điểm đề xuất!",
          { id: "ai-error-toggle" }
        );

        return isLatest ? result : { ...result, superseded: true };
      } catch (err: unknown) {
        // Rollback đúng lỗi vừa thao tác và tính lại điểm/xu an toàn
        let rollbackOutcome: OptimisticToggleErrorOutcome | null = null;
        await mutateDetail(
          (prev) => {
            if (!prev) return prev;
            const penalty = prev.aiPenaltyConfig ?? DEFAULT_AI_PENALTY;
            return {
              ...prev,
              submissions: prev.submissions.map((sub) => {
                if (sub.id !== submissionId) return sub;
                const reverted = recomputeSubmissionWithErrorToggle(
                  sub,
                  errorId,
                  !isDismissed,
                  penalty
                );
                rollbackOutcome = {
                  error_id: errorId,
                  is_dismissed: !isDismissed,
                  ai_score: reverted.ai_score,
                  ai_suggested_coins: reverted.ai_suggested_coins,
                  rolledBack: true,
                };
                return reverted;
              }),
            };
          },
          { revalidate: false }
        );

        toast.error(
          getErrorMessage(err, "Không thể cập nhật trạng thái lỗi AI.")
        );
        return rollbackOutcome ?? (optimisticOutcome ? null : null);
      } finally {
        pendingDismissIdsRef.current.delete(errorId);
        setPendingDismissErrorIds(Array.from(pendingDismissIdsRef.current));
      }
    },
    [mutateDetail]
  );

  // 6. Chấm AI hàng loạt các bài lỗi / chưa chấm (`POST /api/teacher/submissions/batch-grade-ai`)
  const handleBatchGradeAi = useCallback(async (): Promise<boolean> => {
    if (batchAiGradableIds.length === 0) {
      toast.info("Không có bài nộp nào đang cần AI chấm bù.");
      return false;
    }

    const targetIds = batchAiGradableIds.slice(
      0,
      SUBMISSION_GRADING_CONFIG.MAX_BATCH_AI_GRADE_COUNT
    );

    setSubmittingAction("batch_grade_ai");
    try {
      const result = await submissionService.batchGradeAiSubmissions({
        submission_ids: targetIds,
      });

      await revalidateRelatedCaches();
      if (result.failed > 0 && result.succeeded === 0) {
        toast.error(
          `Chấm AI hàng loạt thất bại cả ${result.failed}/${result.total} bài. Vui lòng kiểm tra cấu hình AI hoặc thử lại sau.`
        );
      } else {
        toast.success(
          `Đã chấm AI xong ${result.succeeded}/${result.total} bài${
            result.auto_approved > 0
              ? ` (tự động duyệt ${result.auto_approved} bài)`
              : ""
          }${result.failed > 0 ? `, còn ${result.failed} bài lỗi` : ""}!`
        );
      }
      return true;
    } catch (err: unknown) {
      await revalidateRelatedCaches().catch(() => {});
      toast.error(
        getErrorMessage(err, "Không thể chấm AI hàng loạt lúc này.")
      );
      return false;
    } finally {
      setSubmittingAction(null);
    }
  }, [batchAiGradableIds, revalidateRelatedCaches]);

  return {
    isSubmitting,
    submittingAction,
    pendingDismissErrorIds,
    hasPendingDismissErrors,
    handleApproveSubmission,
    handleRejectSubmission,
    handleBatchApproveValid,
    handleTriggerAiGrading,
    handleBatchGradeAi,
    handleToggleDismissAiError,
  };
}
