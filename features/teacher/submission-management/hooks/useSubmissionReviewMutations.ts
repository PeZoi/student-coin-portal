"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { KeyedMutator, useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS, SubmissionApprovalStatus } from "@/constants";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import { getErrorMessage } from "@/lib/http/httpClient";
import { useUserStore } from "@/stores/useUserStore";
import { SUBMISSION_GRADING_CONFIG } from "../constants";
import {
  ApproveSubmissionResult,
  MissionSubmissionDetailPayload,
  RejectSubmissionResult,
  TeacherGradingSubmissionItem,
} from "../types";
import { submissionService } from "../services/submissionService";
import type { SubmissionMutationAction } from "./useSubmissionMutations";

interface UseSubmissionReviewMutationsParams {
  submissionsList: TeacherGradingSubmissionItem[];
  validAiPendingIds: string[];
  mutateDetail: KeyedMutator<MissionSubmissionDetailPayload | null>;
  setSubmittingAction: (action: SubmissionMutationAction) => void;
}

function patchApprovedSubmissionCache(
  prev: MissionSubmissionDetailPayload | null | undefined,
  submissionId: string,
  result: ApproveSubmissionResult,
  feedbackText: string,
  reviewerId: string | null,
  reviewerName: string | null
): MissionSubmissionDetailPayload | null | undefined {
  if (!prev) return prev;

  const targetSub = prev.submissions.find((s) => s.id === submissionId);
  const wasPending =
    targetSub?.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL;

  return {
    ...prev,
    mission: wasPending
      ? {
          ...prev.mission,
          pending_count: Math.max(0, prev.mission.pending_count - 1),
          approved_count: prev.mission.approved_count + 1,
        }
      : prev.mission,
    submissions: prev.submissions.map((sub) =>
      sub.id === submissionId
        ? {
            ...sub,
            approval_status: SubmissionApprovalStatus.APPROVED,
            final_coins: result.final_coins,
            final_score: result.final_score,
            correct_count: result.correct_count,
            total_questions: result.total_questions,
            teacher_feedback: feedbackText,
            reviewed_by: reviewerId,
            reviewed_by_name: reviewerName,
            reviewed_at: result.reviewed_at,
          }
        : sub
    ),
    roster: prev.roster.map((item) =>
      item.submission_id === submissionId
        ? {
            ...item,
            approval_status: SubmissionApprovalStatus.APPROVED,
            final_coins: result.final_coins,
            final_score: result.final_score,
            correct_count: result.correct_count,
            total_questions: result.total_questions,
            teacher_feedback: feedbackText,
            reviewed_by: reviewerId,
            reviewed_by_name: reviewerName,
            reviewed_at: result.reviewed_at,
          }
        : item
    ),
  };
}

function patchRejectedSubmissionCache(
  prev: MissionSubmissionDetailPayload | null | undefined,
  submissionId: string,
  result: RejectSubmissionResult,
  reviewerId: string | null,
  reviewerName: string | null
): MissionSubmissionDetailPayload | null | undefined {
  if (!prev) return prev;

  const targetSub = prev.submissions.find((s) => s.id === submissionId);
  const wasPending =
    targetSub?.approval_status === SubmissionApprovalStatus.PENDING_APPROVAL;

  return {
    ...prev,
    mission: wasPending
      ? {
          ...prev.mission,
          pending_count: Math.max(0, prev.mission.pending_count - 1),
          rejected_count: prev.mission.rejected_count + 1,
        }
      : prev.mission,
    submissions: prev.submissions.map((sub) =>
      sub.id === submissionId
        ? {
            ...sub,
            approval_status: SubmissionApprovalStatus.REJECTED,
            final_coins: 0,
            teacher_feedback: result.teacher_feedback,
            reviewed_by: reviewerId,
            reviewed_by_name: reviewerName,
            reviewed_at: result.reviewed_at,
          }
        : sub
    ),
    roster: prev.roster.map((item) =>
      item.submission_id === submissionId
        ? {
            ...item,
            approval_status: SubmissionApprovalStatus.REJECTED,
            final_coins: 0,
            teacher_feedback: result.teacher_feedback,
            reviewed_by: reviewerId,
            reviewed_by_name: reviewerName,
            reviewed_at: result.reviewed_at,
          }
        : item
    ),
  };
}

function patchBatchApprovedCache(
  prev: MissionSubmissionDetailPayload | null | undefined,
  approvedIds: string[],
  feedbackText: string,
  reviewerId: string | null,
  reviewerName: string | null
): MissionSubmissionDetailPayload | null | undefined {
  if (!prev || approvedIds.length === 0) return prev;
  const approvedSet = new Set(approvedIds);
  const reviewedAt = new Date().toISOString();

  return {
    ...prev,
    mission: {
      ...prev.mission,
      pending_count: Math.max(0, prev.mission.pending_count - approvedIds.length),
      approved_count: prev.mission.approved_count + approvedIds.length,
    },
    submissions: prev.submissions.map((sub) =>
      approvedSet.has(sub.id)
        ? {
            ...sub,
            approval_status: SubmissionApprovalStatus.APPROVED,
            final_coins: sub.ai_suggested_coins,
            final_score: sub.ai_score,
            teacher_feedback: sub.teacher_feedback?.trim() || feedbackText,
            reviewed_by: reviewerId,
            reviewed_by_name: reviewerName,
            reviewed_at: reviewedAt,
          }
        : sub
    ),
    roster: prev.roster.map((item) =>
      item.submission_id && approvedSet.has(item.submission_id)
        ? {
            ...item,
            approval_status: SubmissionApprovalStatus.APPROVED,
            final_coins: item.ai_suggested_coins ?? 0,
            final_score: item.ai_score,
            teacher_feedback: item.teacher_feedback?.trim() || feedbackText,
            reviewed_by: reviewerId,
            reviewed_by_name: reviewerName,
            reviewed_at: reviewedAt,
          }
        : item
    ),
  };
}

/**
 * Micro-Hook chuyên trách: Duyệt 1 bài, Yêu cầu nộp lại, và Duyệt nhanh hàng loạt
 * - Patch ngay SWR cache Level 2 từ kết quả API (0ms, không chờ refetch lại 40+ học sinh)
 * - Đẩy invalidation các cache phụ (Overview, Dashboard, Sidebar, BXH...) chạy nền
 * - Dùng ref cho `submissionsList` để giữ callback ổn định, không phá vỡ React.memo
 */
export function useSubmissionReviewMutations({
  submissionsList,
  validAiPendingIds,
  mutateDetail,
  setSubmittingAction,
}: UseSubmissionReviewMutationsParams) {
  const { mutate: globalMutate } = useSWRConfig();
  const currentUser = useUserStore((state) => state.student);

  const submissionsRef = useRef(submissionsList);
  const validAiIdsRef = useRef(validAiPendingIds);

  useEffect(() => {
    submissionsRef.current = submissionsList;
    validAiIdsRef.current = validAiPendingIds;
  }, [submissionsList, validAiPendingIds]);

  const invalidateSecondaryCachesInBackground = useCallback(() => {
    void invalidateSwrKeys(globalMutate, [
      matchKeyPrefix(CACHE_KEYS.SUBMISSIONS.OVERVIEW_PREFIX),
      matchKeyPrefix(CACHE_KEYS.SIDEBAR.TEACHER_BADGES_PREFIX),
      matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
      matchKeyPrefix(CACHE_KEYS.ROSTER.STUDENTS_PREFIX),
      CACHE_KEYS.STUDENTS.MANAGE_ALL,
      matchKeyPrefix(CACHE_KEYS.LEADERBOARD.MONTHLY_PREFIX),
      matchKeyPrefix(CACHE_KEYS.LEADERBOARD.STUDENT_PREFIX),
      CACHE_KEYS.PETS.STUDENT_BAG,
    ]);
  }, [globalMutate]);

  const handleApproveSubmission = useCallback(
    async (
      submissionId: string,
      finalCoins: number,
      teacherFeedback: string,
      finalScore?: number | null,
      correctCount?: number | null,
      totalQuestions?: number | null
    ): Promise<boolean> => {
      const target = submissionsRef.current.find((s) => s.id === submissionId);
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
        const result = await submissionService.approveSubmission(submissionId, {
          final_coins: safeCoins,
          final_score:
            finalScore !== undefined
              ? finalScore
              : (target.final_score ?? target.ai_score),
          teacher_feedback: feedbackText,
          correct_count: correctCount,
          total_questions: totalQuestions,
        });

        // Patch ngay cache cục bộ 0ms, không block UI đợi refetch toàn trang
        await mutateDetail(
          (prev) =>
            patchApprovedSubmissionCache(
              prev,
              submissionId,
              result,
              feedbackText,
              currentUser?.id ?? null,
              currentUser?.full_name ??
                SUBMISSION_GRADING_CONFIG.DEFAULT_REVIEWER_NAME
            ),
          { revalidate: false }
        );
        invalidateSecondaryCachesInBackground();

        toast.success(
          `Đã duyệt bài của ${target.student_name} (+${result.final_coins} xu Heo Đất)!`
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
    [
      currentUser?.full_name,
      currentUser?.id,
      invalidateSecondaryCachesInBackground,
      mutateDetail,
      setSubmittingAction,
    ]
  );

  const handleRejectSubmission = useCallback(
    async (submissionId: string, rejectReason: string): Promise<boolean> => {
      const target = submissionsRef.current.find((s) => s.id === submissionId);
      if (!target) return false;

      const reasonText =
        rejectReason.trim() || SUBMISSION_GRADING_CONFIG.DEFAULT_REJECT_FEEDBACK;

      setSubmittingAction("reject");
      try {
        const result = await submissionService.rejectSubmission(submissionId, {
          teacher_feedback: reasonText,
        });

        await mutateDetail(
          (prev) =>
            patchRejectedSubmissionCache(
              prev,
              submissionId,
              result,
              currentUser?.id ?? null,
              currentUser?.full_name ??
                SUBMISSION_GRADING_CONFIG.DEFAULT_REVIEWER_NAME
            ),
          { revalidate: false }
        );
        invalidateSecondaryCachesInBackground();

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
    [
      currentUser?.full_name,
      currentUser?.id,
      invalidateSecondaryCachesInBackground,
      mutateDetail,
      setSubmittingAction,
    ]
  );

  const handleBatchApproveValid = useCallback(async (): Promise<boolean> => {
    const ids = validAiIdsRef.current;
    if (ids.length === 0) {
      toast.info("Không có bài nộp hợp lệ nào đang chờ duyệt nhanh.");
      return false;
    }

    setSubmittingAction("batch_approve");
    try {
      const result = await submissionService.batchApproveSubmissions({
        submission_ids: ids,
        teacher_feedback:
          SUBMISSION_GRADING_CONFIG.DEFAULT_BATCH_APPROVE_FEEDBACK,
      });

      await mutateDetail(
        (prev) =>
          patchBatchApprovedCache(
            prev,
            result.approved_ids,
            SUBMISSION_GRADING_CONFIG.DEFAULT_BATCH_APPROVE_FEEDBACK,
            currentUser?.id ?? null,
            currentUser?.full_name ??
              SUBMISSION_GRADING_CONFIG.DEFAULT_REVIEWER_NAME
          ),
        { revalidate: false }
      );
      invalidateSecondaryCachesInBackground();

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
  }, [
    currentUser?.full_name,
    currentUser?.id,
    invalidateSecondaryCachesInBackground,
    mutateDetail,
    setSubmittingAction,
  ]);

  return useMemo(
    () => ({
      handleApproveSubmission,
      handleRejectSubmission,
      handleBatchApproveValid,
    }),
    [handleApproveSubmission, handleRejectSubmission, handleBatchApproveValid]
  );
}
