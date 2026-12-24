"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import useSWR, { KeyedMutator } from "swr";
import {
  AiGradingStatus,
  CACHE_KEYS,
  SubmissionApprovalStatus,
} from "@/constants";
import { useSeedSwrCache } from "@/hooks/useSeedSwrCache";
import { SUBMISSION_GRADING_CONFIG } from "../constants";
import {
  AiPenaltyDisplayConfig,
  MissionSubmissionDetailPayload,
  StudentRosterItem,
  TeacherGradingSubmissionItem,
} from "../types";
import { submissionService } from "../services/submissionService";

interface UseSubmissionDetailDataParams {
  missionId: string | null;
  workspaceClassId: string | null;
  initialClassId?: string;
  initialDetail?: MissionSubmissionDetailPayload | null;
  initialHasError?: boolean;
}

const EMPTY_ROSTER: StudentRosterItem[] = [];
const EMPTY_SUBMISSIONS: TeacherGradingSubmissionItem[] = [];
const FALLBACK_AI_PENALTY: AiPenaltyDisplayConfig = {
  majorErrorPenalty: SUBMISSION_GRADING_CONFIG.DEFAULT_MAJOR_ERROR_PENALTY,
  minorErrorPenalty: SUBMISSION_GRADING_CONFIG.DEFAULT_MINOR_ERROR_PENALTY,
};

/**
 * Micro-Hook: Tải dữ liệu Level 2 (Chi tiết 1 bài tập + Danh sách học sinh Roster + Bài nộp kèm lỗi AI)
 * - Chỉ kích hoạt SWR khi `missionId` tồn tại
 * - Tin tưởng `initialDetail` từ Server Component khi khớp lớp (0ms client delay, chống Duplicate Fetch)
 * - Memoize toàn bộ object trả về để tránh re-render dây chuyền qua Context
 */
export function useSubmissionDetailData({
  missionId,
  workspaceClassId,
  initialClassId,
  initialDetail,
  initialHasError = false,
}: UseSubmissionDetailDataParams) {
  const isMatchingInitial = Boolean(
    !initialHasError &&
      missionId &&
      initialDetail &&
      initialDetail.mission.id === missionId &&
      (!workspaceClassId || workspaceClassId === initialClassId)
  );

  const swrKey = missionId
    ? CACHE_KEYS.SUBMISSIONS.MISSION_DETAIL(missionId, workspaceClassId)
    : null;

  useSeedSwrCache(swrKey, initialDetail, isMatchingInitial);

  const {
    data,
    mutate: rawMutateDetail,
    isLoading: isLoadingDetailRaw,
    isValidating: isValidatingDetail,
    error: detailError,
  } = useSWR(
    swrKey,
    () => submissionService.getMissionDetail(missionId!, workspaceClassId),
    {
      fallbackData: isMatchingInitial ? initialDetail : undefined,
      revalidateOnMount: !isMatchingInitial,
      revalidateIfStale: false,
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      refreshInterval: (latestData) => {
        const list = latestData?.submissions ?? EMPTY_SUBMISSIONS;
        const nowMs = Date.now();
        const hasRunningAiJob = list.some((sub) => {
          if (
            sub.approval_status !== SubmissionApprovalStatus.PENDING_APPROVAL
          ) {
            return false;
          }
          const isRunning =
            sub.ai_grading_status === AiGradingStatus.PENDING ||
            sub.ai_grading_status === AiGradingStatus.PROCESSING;
          if (!isRunning) return false;
          const createdMs = new Date(sub.created_at).getTime();
          return (
            Number.isFinite(createdMs) &&
            nowMs - createdMs < SUBMISSION_GRADING_CONFIG.AI_POLLING_MAX_AGE_MS
          );
        });
        return hasRunningAiJob
          ? SUBMISSION_GRADING_CONFIG.AI_POLLING_INTERVAL_MS
          : 0;
      },
    }
  );

  const latestDataRef = useRef<MissionSubmissionDetailPayload | null>(
    data ?? null
  );

  useEffect(() => {
    latestDataRef.current = data ?? null;
  }, [data]);

  /**
   * Wrapper an toàn cho `mutateDetail`:
   * - Khi trang load bằng SSR `fallbackData` (`revalidateOnMount: false`), cache nội bộ SWR ban đầu là `undefined`.
   * - Nếu gọi `mutateDetail((prev) => ...)`, SWR truyền `prev = undefined` khiến các bản vá Optimistic / Local Cache bị bỏ qua.
   * - Fallback `prev ?? latestDataRef.current` giúp cập nhật UI 0ms tức thì ngay từ lần thao tác đầu tiên.
   */
  const mutateDetail = useCallback<
    KeyedMutator<MissionSubmissionDetailPayload | null>
  >(
    (updater, options) => {
      if (typeof updater === "function") {
        const fn = updater as (
          currentData?: MissionSubmissionDetailPayload | null
        ) =>
          | MissionSubmissionDetailPayload
          | null
          | Promise<MissionSubmissionDetailPayload | null | undefined>
          | undefined;
        return rawMutateDetail(
          (prev) => fn(prev ?? latestDataRef.current),
          options
        );
      }
      return rawMutateDetail(updater, options);
    },
    [rawMutateDetail]
  );

  const selectedMission = data?.mission ?? undefined;
  const studentRoster = data?.roster ?? EMPTY_ROSTER;
  const submissionsList = data?.submissions ?? EMPTY_SUBMISSIONS;
  const aiPenaltyConfig = data?.aiPenaltyConfig ?? FALLBACK_AI_PENALTY;

  const handleRefreshDetail = useCallback(async () => {
    await mutateDetail();
  }, [mutateDetail]);

  const isLoadingDetail = isLoadingDetailRaw && !data;
  const isRefreshingDetail = isValidatingDetail && !isLoadingDetail;
  const isDetailError =
    Boolean(detailError) || (initialHasError && !data && !isValidatingDetail);

  return useMemo(
    () => ({
      detailData: data ?? null,
      selectedMission,
      studentRoster,
      submissionsList,
      aiPenaltyConfig,
      mutateDetail,
      handleRefreshDetail,
      isLoadingDetail,
      isRefreshingDetail,
      isDetailError,
    }),
    [
      data,
      selectedMission,
      studentRoster,
      submissionsList,
      aiPenaltyConfig,
      mutateDetail,
      handleRefreshDetail,
      isLoadingDetail,
      isRefreshingDetail,
      isDetailError,
    ]
  );
}
