"use client";

import { useMemo, useState } from "react";
import { KeyedMutator } from "swr";
import {
  MissionSubmissionDetailPayload,
  TeacherGradingSubmissionItem,
} from "../types";
import { useSubmissionReviewMutations } from "./useSubmissionReviewMutations";
import {
  useSubmissionAiMutations,
  OptimisticToggleErrorOutcome,
} from "./useSubmissionAiMutations";

export type { OptimisticToggleErrorOutcome };

export type SubmissionMutationAction =
  | "approve"
  | "reject"
  | "batch_approve"
  | "grade_ai"
  | "batch_grade_ai"
  | null;

interface UseSubmissionMutationsParams {
  submissionsList: TeacherGradingSubmissionItem[];
  validAiPendingIds: string[];
  batchAiGradableIds: string[];
  mutateDetail: KeyedMutator<MissionSubmissionDetailPayload | null>;
}

/**
 * Orchestrator nhỏ gộp 2 Micro-Hooks chuyên trách:
 * - `useSubmissionReviewMutations` (Duyệt, Từ chối, Duyệt nhanh hàng loạt + patch SWR 0ms)
 * - `useSubmissionAiMutations` (Chấm AI, Chấm AI hàng loạt, Optimistic Toggle lỗi AI)
 */
export function useSubmissionMutations({
  submissionsList,
  validAiPendingIds,
  batchAiGradableIds,
  mutateDetail,
}: UseSubmissionMutationsParams) {
  const [submittingAction, setSubmittingAction] =
    useState<SubmissionMutationAction>(null);

  const reviewMutations = useSubmissionReviewMutations({
    submissionsList,
    validAiPendingIds,
    mutateDetail,
    setSubmittingAction,
  });

  const aiMutations = useSubmissionAiMutations({
    submissionsList,
    batchAiGradableIds,
    mutateDetail,
    setSubmittingAction,
  });

  const isSubmitting = submittingAction !== null;

  return useMemo(
    () => ({
      isSubmitting,
      submittingAction,
      ...reviewMutations,
      ...aiMutations,
    }),
    [isSubmitting, submittingAction, reviewMutations, aiMutations]
  );
}
