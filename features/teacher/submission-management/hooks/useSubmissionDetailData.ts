"use client";

import { useMemo } from "react";
import useSWR from "swr";
import {
  AiGradingStatus,
  CACHE_KEYS,
  SubmissionApprovalStatus,
} from "@/constants";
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
}

/**
 * Micro-Hook: Tải dữ liệu Level 2 (Chi tiết 1 bài tập + Danh sách học sinh Roster + Bài nộp kèm lỗi AI)
 * - Chỉ kích hoạt SWR khi `missionId` tồn tại
 * - Tin tưởng `initialDetail` từ Server Component khi khớp lớp (0ms client delay, chống Duplicate Fetch)
 */
export function useSubmissionDetailData({
  missionId,
  workspaceClassId,
  initialClassId,
  initialDetail,
}: UseSubmissionDetailDataParams) {
  const isMatchingInitial = Boolean(
    missionId &&
      initialDetail &&
      initialDetail.mission.id === missionId &&
      (!workspaceClassId || workspaceClassId === initialClassId)
  );

  const swrKey = missionId
    ? CACHE_KEYS.SUBMISSIONS.MISSION_DETAIL(missionId, workspaceClassId)
    : null;

  const {
    data,
    mutate: mutateDetail,
    isLoading: isLoadingDetail,
    error: detailError,
  } = useSWR(
    swrKey,
    () => submissionService.getMissionDetail(missionId!, workspaceClassId),
    {
      fallbackData: isMatchingInitial ? initialDetail : undefined,
      revalidateOnMount: isMatchingInitial ? false : true,
      revalidateIfStale: !isMatchingInitial,
      revalidateOnFocus: false,
      refreshInterval: (latestData) => {
        const list = latestData?.submissions ?? [];
        const nowMs = Date.now();
        const maxPollAgeMs = 5 * 60 * 1000;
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
          return Number.isFinite(createdMs) && nowMs - createdMs < maxPollAgeMs;
        });
        return hasRunningAiJob ? 4000 : 0;
      },
    }
  );

  const selectedMission = data?.mission ?? undefined;

  const studentRoster = useMemo<StudentRosterItem[]>(
    () => data?.roster ?? [],
    [data?.roster]
  );

  const submissionsList = useMemo<TeacherGradingSubmissionItem[]>(
    () => data?.submissions ?? [],
    [data?.submissions]
  );

  const aiPenaltyConfig = useMemo<AiPenaltyDisplayConfig>(
    () =>
      data?.aiPenaltyConfig ?? {
        majorErrorPenalty: 1,
        minorErrorPenalty: 0.5,
      },
    [data?.aiPenaltyConfig]
  );

  return {
    detailData: data ?? null,
    selectedMission,
    studentRoster,
    submissionsList,
    aiPenaltyConfig,
    mutateDetail,
    isLoadingDetail,
    isDetailError: Boolean(detailError),
  };
}
