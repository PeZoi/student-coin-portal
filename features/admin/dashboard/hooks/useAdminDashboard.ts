"use client";

import { useCallback } from "react";
import useSWR from "swr";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { adminDashboardService } from "../services/adminDashboardService";
import type { AdminDashboardPayload } from "../types";

export function useAdminDashboard(initialData?: AdminDashboardPayload) {
  const { data, isLoading, isValidating, error, mutate } = useSWR(
    CACHE_KEYS.SYSTEM.ADMIN_DASHBOARD,
    () => adminDashboardService.getSummary(),
    {
      fallbackData: initialData,
      revalidateOnMount: initialData ? false : true,
      revalidateIfStale: !initialData,
      revalidateOnFocus: false,
    }
  );

  const handleRefresh = useCallback(async () => {
    await mutate();
  }, [mutate]);

  return {
    data,
    isLoading: isLoading && !data,
    isRefreshing: isValidating,
    isError: Boolean(error),
    handleRefresh,
  };
}
