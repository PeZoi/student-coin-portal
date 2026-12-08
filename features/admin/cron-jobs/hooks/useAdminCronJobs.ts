"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { AdminCronJobsPayload } from "../types";
import { useCronJobHistory } from "./useCronJobHistory";
import { useCronJobMutations } from "./useCronJobMutations";
import { useCronJobsData } from "./useCronJobsData";
import { useCronJobsFilters } from "./useCronJobsFilters";

/**
 * Root Orchestrator Hook: Kết hợp 4 Micro-Hooks cho trang Quản lý Cronjob Admin
 */
export function useAdminCronJobs(initialData?: AdminCronJobsPayload) {
  const data = useCronJobsData(initialData);
  const filters = useCronJobsFilters(data.jobs);
  const mutations = useCronJobMutations({
    refreshFromOrg: data.refreshFromOrg,
    mutate: data.mutate,
  });
  const history = useCronJobHistory();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleManualRefresh = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await data.refreshFromOrg();
      toast.success("Đã đồng bộ danh sách Cronjob mới nhất từ cron-job.org.");
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể đồng bộ lại danh sách.");
    } finally {
      setIsRefreshing(false);
    }
  }, [data, isRefreshing]);

  return {
    ...data,
    ...filters,
    ...mutations,
    ...history,
    isRefreshing: isRefreshing || data.isValidating,
    handleManualRefresh,
  };
}
