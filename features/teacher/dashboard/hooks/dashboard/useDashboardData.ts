"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import useSWR, { KeyedMutator, mutate as globalMutate } from "swr";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { useSeedSwrCache } from "@/hooks/useSeedSwrCache";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import { EMPTY_DASHBOARD_PAYLOAD } from "../../constants";
import { dashboardService } from "../../services/dashboardService";
import { TeacherDashboardPayload } from "../../types";

export interface UseDashboardDataParams {
  initialData?: TeacherDashboardPayload;
  initialClassId?: string;
  initialHasError?: boolean;
}

/**
 * Micro-Hook 1: Chuyên trách Data Fetching 2 tầng (SSR initialData + SWR theo lớp Header)
 * - Tự động nhận diện lớp học đang chọn từ useTeacherWorkspaceStore
 * - Khi lớp khớp initialClassId từ Server: 0ms tải, không refetch thừa (revalidateOnMount: false)
 * - Tắt revalidateOnFocus (tránh spam API khi cô giáo chuyển sang Zalo) & bật keepPreviousData để đổi lớp mượt
 * - Tự động đồng bộ cache badge Sidebar khi tải dữ liệu mới (tránh lệch số liệu giữa KPI và Sidebar)
 */
export function useDashboardData({
  initialData,
  initialClassId,
  initialHasError = false,
}: UseDashboardDataParams = {}) {
  const classes = useTeacherWorkspaceStore((state) => state.classes);
  const selectedWorkspaceClassId = useTeacherWorkspaceStore(
    (state) => state.selectedClassId
  );

  const activeClassId = selectedWorkspaceClassId ?? initialClassId ?? null;
  const activeClass = classes.find((c) => c.id === activeClassId) ?? null;

  const isMatchingInitial = Boolean(
    !initialHasError &&
      initialData &&
      (!initialClassId || activeClassId === initialClassId)
  );

  const swrKey = CACHE_KEYS.DASHBOARD.TEACHER(activeClassId);

  useSeedSwrCache(swrKey, initialData, isMatchingInitial);

  const {
    data,
    mutate: rawMutate,
    isLoading,
    isValidating,
    error,
  } = useSWR<TeacherDashboardPayload>(
      swrKey,
      () => dashboardService.getDashboard(activeClassId),
      {
        fallbackData: isMatchingInitial ? initialData : undefined,
        revalidateOnMount: !isMatchingInitial,
        revalidateIfStale: false,
        revalidateOnFocus: false,
        dedupingInterval: 30_000,
        keepPreviousData: true,
        onSuccess: (freshData) => {
          void globalMutate(
            CACHE_KEYS.SIDEBAR.TEACHER_BADGES(activeClassId),
            {
              pendingRewards: freshData.kpis.pending_rewards_count,
              pendingSubmissions: freshData.kpis.pending_submissions_count,
            },
            { revalidate: false }
          );
        },
      }
    );

  const latestDataRef = useRef<TeacherDashboardPayload | undefined>(data);

  useEffect(() => {
    latestDataRef.current = data;
  }, [data]);

  const mutate = useCallback<KeyedMutator<TeacherDashboardPayload>>(
    (updater, options) => {
      if (typeof updater === "function") {
        const fn = updater as (
          currentData?: TeacherDashboardPayload
        ) =>
          | TeacherDashboardPayload
          | Promise<TeacherDashboardPayload | undefined>
          | undefined;
        return rawMutate(
          (prev) => fn(prev ?? latestDataRef.current),
          options
        );
      }
      return rawMutate(updater, options);
    },
    [rawMutate]
  );

  const handleRefresh = useCallback(async () => {
    await mutate();
  }, [mutate]);

  const dashboard =
    data ??
    (isMatchingInitial && initialData ? initialData : EMPTY_DASHBOARD_PAYLOAD);

  const isInitialLoading = isLoading && !data;
  const isRefreshing = isValidating && !isInitialLoading;
  const isError = Boolean(error) || (initialHasError && !data && !isValidating);

  const activeClassName = activeClass?.class_name ?? null;

  return useMemo(
    () => ({
      activeClassId,
      activeClassName,
      dashboard,
      period: dashboard.period,
      kpis: dashboard.kpis,
      recentSubmissions: dashboard.recentSubmissions,
      attentionStudents: dashboard.attentionStudents,
      topStudents: dashboard.topStudents,
      pendingRewards: dashboard.pendingRewards,
      coinBreakdown: dashboard.coinBreakdown,
      isLoading: isInitialLoading,
      isRefreshing,
      isError,
      mutate,
      handleRefresh,
    }),
    [
      activeClassId,
      activeClassName,
      dashboard,
      isInitialLoading,
      isRefreshing,
      isError,
      mutate,
      handleRefresh,
    ]
  );
}
