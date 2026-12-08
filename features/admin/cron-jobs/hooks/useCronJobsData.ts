"use client";

import useSWR from "swr";
import { CronJobOrgJobStatus } from "@/lib/cron/cronJobOrgClient";
import { cronJobsService } from "../services/cronJobsService";
import { AdminCronJobsPayload, CronJobsKpiSummary } from "../types";

const CRON_JOBS_CACHE_KEY = "admin:cron-jobs:list";

const EMPTY_KPI: CronJobsKpiSummary = {
  totalJobs: 0,
  enabledJobs: 0,
  disabledJobs: 0,
  healthyJobs: 0,
  failingJobs: 0,
  successRatePercent: 100,
  avgDurationMs: 0,
  nextExecutionUnix: null,
};

const EMPTY_PAYLOAD: AdminCronJobsPayload = {
  jobs: [],
  someFailed: false,
  kpiSummary: EMPTY_KPI,
  errorMessage: null,
};

/**
 * Micro-Hook 1: Data Fetching 2 tầng (SSR initialData + SWR Cache)
 * - Tắt revalidateOnFocus/Reconnect để tiết kiệm quota 100 req/ngày của cron-job.org
 */
export function useCronJobsData(initialData?: AdminCronJobsPayload) {
  const { data, isLoading, isValidating, error, mutate } =
    useSWR<AdminCronJobsPayload>(
      CRON_JOBS_CACHE_KEY,
      () => cronJobsService.listJobs(false),
      {
        fallbackData: initialData,
        revalidateOnMount: initialData ? false : true,
        revalidateIfStale: !initialData,
        revalidateOnFocus: false,
        revalidateOnReconnect: false,
      }
    );

  const payload = data ?? initialData ?? EMPTY_PAYLOAD;

  const jobs = payload.jobs;
  const kpiSummary = payload.kpiSummary;
  const failingCount = jobs.filter(
    (j) =>
      j.lastStatus !== CronJobOrgJobStatus.UNKNOWN &&
      j.lastStatus !== CronJobOrgJobStatus.OK
  ).length;

  return {
    jobs,
    kpiSummary,
    failingCount,
    apiErrorMessage:
      payload.errorMessage ?? (error instanceof Error ? error.message : null),
    isLoading: isLoading && !data && !initialData,
    isValidating,
    mutate,
    refreshFromOrg: () => mutate(() => cronJobsService.listJobs(true), false),
  };
}
