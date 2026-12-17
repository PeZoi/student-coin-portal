"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { KeyedMutator, useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS, MissionSubmissionType } from "@/constants";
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
import type { SubmissionMutationAction } from "./useSubmissionMutations";

export interface OptimisticToggleErrorOutcome
  extends ToggleAiErrorDismissResult {
  rolledBack?: boolean;
  superseded?: boolean;
}

const DEFAULT_AI_PENALTY: AiPenaltyDisplayConfig = {
  majorErrorPenalty: SUBMISSION_GRADING_CONFIG.DEFAULT_MAJOR_ERROR_PENALTY,
  minorErrorPenalty: SUBMISSION_GRADING_CONFIG.DEFAULT_MINOR_ERROR_PENALTY,
};

function recomputeSubmissionWithErrorToggle(
  sub: TeacherGradingSubmissionItem,
  errorId: string,
  isDismissed: boolean,
  penalty: AiPenaltyDisplayConfig
): { updated: TeacherGradingSubmissionItem; activeErrorCount: number } {
  const nextErrors = sub.errors.map((err) =>
    err.id === errorId ? { ...err, is_dismissed: isDismissed } : err
  );
  const activeErrors = nextErrors.filter((err) => !err.is_dismissed);

  if (
    !sub.readable ||
    sub.submission_type !== MissionSubmissionType.SUBJECTIVE_WRITING
  ) {
    return {
      updated: { ...sub, errors: nextErrors },
      activeErrorCount: activeErrors.length,
    };
  }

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
    updated: {
      ...sub,
      errors: nextErrors,
      ai_score: nextScore,
      ai_suggested_coins: nextCoins,
    },
    activeErrorCount: activeErrors.length,
  };
}

interface UseSubmissionAiMutationsParams {
  submissionsList: TeacherGradingSubmissionItem[];
  batchAiGradableIds: string[];
  mutateDetail: KeyedMutator<MissionSubmissionDetailPayload | null>;
  setSubmittingAction: (action: SubmissionMutationAction) => void;
}

/**
 * Micro-Hook chuyên trách: Chấm AI 1 bài, Chấm AI hàng loạt và Optimistic Toggle Lỗi AI
 * - Optimistic UI 0ms đồng bộ đồng thời: card lỗi, 4 KPI AI, form Điểm/Xu (qua callback 1 nguồn duy nhất)
 *   và bản ghi `roster[]` tương ứng trong SWR cache!
 * - Chống race-condition theo sequence (`dismissSeqRef`) khi giáo viên bấm nhanh nhiều lỗi liên tiếp,
 *   tự động rollback chính xác đúng lỗi gặp sự cố nếu API thất bại.
 */
export function useSubmissionAiMutations({
  submissionsList,
  batchAiGradableIds,
  mutateDetail,
  setSubmittingAction,
}: UseSubmissionAiMutationsParams) {
  const { mutate: globalMutate } = useSWRConfig();
  const [pendingDismissErrorIds, setPendingDismissErrorIds] = useState<
    string[]
  >([]);

  const submissionsRef = useRef(submissionsList);
  const batchAiIdsRef = useRef(batchAiGradableIds);

  useEffect(() => {
    submissionsRef.current = submissionsList;
    batchAiIdsRef.current = batchAiGradableIds;
  }, [submissionsList, batchAiGradableIds]);

  const pendingDismissIdsRef = useRef<Set<string>>(new Set());
  const dismissSeqRef = useRef<number>(0);

  const revalidateAfterAiGrading = useCallback(async () => {
    await Promise.all([
      mutateDetail(),
      invalidateSwrKeys(globalMutate, [
        matchKeyPrefix(CACHE_KEYS.SUBMISSIONS.OVERVIEW_PREFIX),
        matchKeyPrefix(CACHE_KEYS.SIDEBAR.TEACHER_BADGES_PREFIX),
        matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
      ]),
    ]);
  }, [mutateDetail, globalMutate]);

  // 1. Kích hoạt chấm nháp / chấm lại bằng AI cho 1 bài
  const handleTriggerAiGrading = useCallback(
    async (submissionId: string): Promise<boolean> => {
      const target = submissionsRef.current.find((s) => s.id === submissionId);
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
        await revalidateAfterAiGrading();
        toast.success(res.message || "Đã hoàn tất chấm nháp bằng AI!");
        return true;
      } catch (err: unknown) {
        await revalidateAfterAiGrading().catch(() => {});
        toast.error(
          getErrorMessage(err, "Không thể chấm bài bằng AI lúc này.")
        );
        return false;
      } finally {
        setSubmittingAction(null);
      }
    },
    [revalidateAfterAiGrading, setSubmittingAction]
  );

  // 2. Bỏ qua hoặc khôi phục 1 lỗi AI bắt sai với Optimistic UI 0ms đồng bộ toàn bộ (submissions + roster + form)
  const handleToggleDismissAiError = useCallback(
    async (
      submissionId: string,
      errorId: string,
      isDismissed: boolean,
      onOptimisticSync?: (next: ToggleAiErrorDismissResult) => void
    ): Promise<OptimisticToggleErrorOutcome | null> => {
      if (pendingDismissIdsRef.current.has(errorId)) {
        return null;
      }

      const reqSeq = ++dismissSeqRef.current;
      pendingDismissIdsRef.current.add(errorId);
      setPendingDismissErrorIds(Array.from(pendingDismissIdsRef.current));

      let optimisticNext: ToggleAiErrorDismissResult | null = null;

      // Bước 1: Cập nhật Optimistic 0ms cho cả `submissions[]` và `roster[]` trong SWR cache
      await mutateDetail(
        (prev) => {
          if (!prev) return prev;
          const penalty = prev.aiPenaltyConfig ?? DEFAULT_AI_PENALTY;
          let updatedErrorCount = 0;

          const nextSubmissions = prev.submissions.map((sub) => {
            if (sub.id !== submissionId) return sub;
            const { updated, activeErrorCount } =
              recomputeSubmissionWithErrorToggle(
                sub,
                errorId,
                isDismissed,
                penalty
              );
            updatedErrorCount = activeErrorCount;
            optimisticNext = {
              ai_score: updated.ai_score,
              ai_suggested_coins: updated.ai_suggested_coins,
            };
            return updated;
          });

          const nextRoster = prev.roster.map((item) =>
            item.submission_id === submissionId && optimisticNext
              ? {
                  ...item,
                  error_count: updatedErrorCount,
                  ai_score: optimisticNext.ai_score,
                  ai_suggested_coins: optimisticNext.ai_suggested_coins,
                }
              : item
          );

          return {
            ...prev,
            submissions: nextSubmissions,
            roster: nextRoster,
          };
        },
        { revalidate: false }
      );

      // Đồng bộ tức thì ô Điểm & Xu trong form (0ms, không tính lặp logic)
      if (optimisticNext && onOptimisticSync) {
        onOptimisticSync(optimisticNext);
      }

      try {
        const result = await submissionService.toggleAiErrorDismiss(
          submissionId,
          errorId,
          isDismissed
        );

        const isLatest = reqSeq === dismissSeqRef.current;
        if (isLatest) {
          // Đồng bộ chính xác điểm/xu từ Postgres RPC vào cả `submissions[]` & `roster[]`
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
                roster: prev.roster.map((item) =>
                  item.submission_id === submissionId
                    ? {
                        ...item,
                        ai_score: result.ai_score,
                        ai_suggested_coins: result.ai_suggested_coins,
                      }
                    : item
                ),
              };
            },
            { revalidate: false }
          );
        }

        toast.success(
          isDismissed
            ? "Đã bỏ qua lỗi AI và cập nhật điểm đề xuất"
            : "Đã khôi phục lỗi AI và cập nhật điểm đề xuất",
          { id: "ai-error-toggle", duration: 2000 }
        );

        return isLatest ? result : { ...result, superseded: true };
      } catch (err: unknown) {
        let rollbackOutcome: OptimisticToggleErrorOutcome | null = null;
        await mutateDetail(
          (prev) => {
            if (!prev) return prev;
            const penalty = prev.aiPenaltyConfig ?? DEFAULT_AI_PENALTY;
            let revertedErrorCount = 0;

            const nextSubmissions = prev.submissions.map((sub) => {
              if (sub.id !== submissionId) return sub;
              const { updated, activeErrorCount } =
                recomputeSubmissionWithErrorToggle(
                  sub,
                  errorId,
                  !isDismissed,
                  penalty
                );
              revertedErrorCount = activeErrorCount;
              rollbackOutcome = {
                ai_score: updated.ai_score,
                ai_suggested_coins: updated.ai_suggested_coins,
                rolledBack: true,
              };
              return updated;
            });

            const nextRoster = prev.roster.map((item) =>
              item.submission_id === submissionId && rollbackOutcome
                ? {
                    ...item,
                    error_count: revertedErrorCount,
                    ai_score: rollbackOutcome.ai_score,
                    ai_suggested_coins: rollbackOutcome.ai_suggested_coins,
                  }
                : item
            );

            return {
              ...prev,
              submissions: nextSubmissions,
              roster: nextRoster,
            };
          },
          { revalidate: false }
        );

        toast.error(
          getErrorMessage(err, "Không thể cập nhật trạng thái lỗi AI.")
        );
        return rollbackOutcome;
      } finally {
        pendingDismissIdsRef.current.delete(errorId);
        setPendingDismissErrorIds(Array.from(pendingDismissIdsRef.current));
      }
    },
    [mutateDetail]
  );

  // 3. Chấm AI hàng loạt các bài lỗi / chưa chấm
  const handleBatchGradeAi = useCallback(async (): Promise<boolean> => {
    const ids = batchAiIdsRef.current;
    if (ids.length === 0) {
      toast.info("Không có bài nộp nào đang cần AI chấm bù.");
      return false;
    }

    const targetIds = ids.slice(
      0,
      SUBMISSION_GRADING_CONFIG.MAX_BATCH_AI_GRADE_COUNT
    );

    setSubmittingAction("batch_grade_ai");
    try {
      const result = await submissionService.batchGradeAiSubmissions({
        submission_ids: targetIds,
      });

      await revalidateAfterAiGrading();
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
      await revalidateAfterAiGrading().catch(() => {});
      toast.error(
        getErrorMessage(err, "Không thể chấm AI hàng loạt lúc này.")
      );
      return false;
    } finally {
      setSubmittingAction(null);
    }
  }, [revalidateAfterAiGrading, setSubmittingAction]);

  const hasPendingDismissErrors = pendingDismissErrorIds.length > 0;

  return useMemo(
    () => ({
      pendingDismissErrorIds,
      hasPendingDismissErrors,
      handleTriggerAiGrading,
      handleBatchGradeAi,
      handleToggleDismissAiError,
    }),
    [
      pendingDismissErrorIds,
      hasPendingDismissErrors,
      handleTriggerAiGrading,
      handleBatchGradeAi,
      handleToggleDismissAiError,
    ]
  );
}
