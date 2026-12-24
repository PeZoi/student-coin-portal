"use client";

import { useCallback, useMemo } from "react";
import useSWR from "swr";
import { CACHE_KEYS } from "@/constants";
import { useSeedSwrCache } from "@/hooks/useSeedSwrCache";
import { MissionSubmissionSummary } from "../types";
import { submissionService } from "../services/submissionService";

interface UseSubmissionOverviewDataParams {
  enabled: boolean;
  workspaceClassId: string | null;
  initialClassId?: string;
  initialMissionsOverview?: MissionSubmissionSummary[];
  initialHasError?: boolean;
}

/**
 * Micro-Hook: Tải & tổng hợp dữ liệu Level 1 (Danh sách Bài tập cần duyệt + 4 KPI toàn cục)
 * - Áp dụng SWR 2 tầng (Quy tắc 9 AGENTS.md): Không refetch ngầm nếu SSR đã cung cấp dữ liệu đúng lớp
 * - Bật `keepPreviousData: true` để chuyển lớp trên Header mượt, không nháy Skeleton
 * - Memoize toàn bộ object trả về để tránh re-render dây chuyền qua Context
 */
export function useSubmissionOverviewData({
  enabled,
  workspaceClassId,
  initialClassId,
  initialMissionsOverview,
  initialHasError = false,
}: UseSubmissionOverviewDataParams) {
  const isMatchingInitialClass =
    !workspaceClassId || workspaceClassId === initialClassId;
  const hasServerInitial = Boolean(
    !initialHasError &&
      isMatchingInitialClass &&
      initialMissionsOverview !== undefined
  );

  const swrKey = enabled
    ? CACHE_KEYS.SUBMISSIONS.OVERVIEW(workspaceClassId)
    : null;

  useSeedSwrCache(swrKey, initialMissionsOverview, hasServerInitial);

  const {
    data,
    mutate: mutateOverview,
    isLoading: isLoadingOverviewRaw,
    isValidating: isValidatingOverview,
    error: overviewError,
  } = useSWR(
    swrKey,
    () => submissionService.getMissionsOverview(workspaceClassId),
    {
      fallbackData: hasServerInitial ? initialMissionsOverview : undefined,
      revalidateOnMount: !hasServerInitial,
      revalidateIfStale: false,
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      keepPreviousData: true,
    }
  );

  const missionsOverview = useMemo<MissionSubmissionSummary[]>(
    () => data ?? [],
    [data]
  );

  const globalKpis = useMemo(() => {
    let totalPending = 0;
    let totalApproved = 0;
    let totalRejected = 0;

    for (const mission of missionsOverview) {
      totalPending += mission.pending_count;
      totalApproved += mission.approved_count;
      totalRejected += mission.rejected_count;
    }

    return {
      totalMissionsCount: missionsOverview.length,
      totalPendingAllMissions: totalPending,
      totalApprovedAllMissions: totalApproved,
      totalRejectedAllMissions: totalRejected,
    };
  }, [missionsOverview]);

  const handleRefreshOverview = useCallback(async () => {
    await mutateOverview();
  }, [mutateOverview]);

  const isLoadingOverview = isLoadingOverviewRaw && !data;
  const isRefreshingOverview = isValidatingOverview && !isLoadingOverview;
  const isOverviewError =
    Boolean(overviewError) ||
    (initialHasError && !data && !isValidatingOverview);

  return useMemo(
    () => ({
      missionsOverview,
      mutateOverview,
      handleRefreshOverview,
      isLoadingOverview,
      isRefreshingOverview,
      isOverviewError,
      ...globalKpis,
    }),
    [
      missionsOverview,
      mutateOverview,
      handleRefreshOverview,
      isLoadingOverview,
      isRefreshingOverview,
      isOverviewError,
      globalKpis,
    ]
  );
}
