"use client";

import useSWR from "swr";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { useSeedSwrCache } from "@/hooks/useSeedSwrCache";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import {
  AI_LOGS_DEFAULT_RANGE,
  AI_LOGS_DEFAULT_TAB,
  AI_LOGS_DETAIL_SWR_DEDUPE_MS,
  AI_LOGS_SWR_DEDUPE_MS,
  EMPTY_AI_LOGS_PAYLOAD,
} from "../constants";
import { aiLogsService } from "../services/aiLogsService";
import {
  AiLogErrorTypeFilter,
  AiLogSeverityFilter,
  AiLogsPagePayload,
  AiLogsRangeFilter,
  AiLogsTab,
  AiLogStatusFilter,
  AiLogSubmissionTypeFilter,
  AiLogTriggerSourceFilter,
} from "../types";

interface UseAiLogsQueryProps {
  initialData?: AiLogsPagePayload;
  activeTab: AiLogsTab;
  page: number;
  pageSize: number;
  debouncedSearch: string;
  statusFilter: AiLogStatusFilter;
  submissionTypeFilter: AiLogSubmissionTypeFilter;
  triggerSourceFilter: AiLogTriggerSourceFilter;
  rangeFilter: AiLogsRangeFilter;
  errorTypeFilter: AiLogErrorTypeFilter;
  severityFilter: AiLogSeverityFilter;
  selectedLogId: string | null;
}

/**
 * Micro-Hook 2: Data Fetching 2 tầng (Server Component + SWR Cache + Lazy Detail Modal)
 * - Tin tưởng hoàn toàn initialData ở truy vấn mặc định đầu tiên (chống Duplicate Fetch)
 * - Tự động tải lười Prompt & Response chi tiết qua SWR khi Admin bấm mở Modal
 */
export function useAiLogsQuery({
  initialData,
  activeTab,
  page,
  pageSize,
  debouncedSearch,
  statusFilter,
  submissionTypeFilter,
  triggerSourceFilter,
  rangeFilter,
  errorTypeFilter,
  severityFilter,
  selectedLogId,
}: UseAiLogsQueryProps) {
  const isMatchingInitialDefault = Boolean(
    initialData &&
      activeTab === AI_LOGS_DEFAULT_TAB &&
      page === TABLE_PAGINATION_DEFAULTS.PAGE &&
      pageSize === TABLE_PAGINATION_DEFAULTS.PAGE_SIZE &&
      debouncedSearch === "" &&
      statusFilter === "all" &&
      submissionTypeFilter === "all" &&
      triggerSourceFilter === "all" &&
      rangeFilter === AI_LOGS_DEFAULT_RANGE
  );

  const queryParams = {
    tab: activeTab,
    page,
    pageSize,
    search: debouncedSearch,
    status: activeTab === "calls" ? statusFilter : ("all" as const),
    submissionType:
      activeTab === "calls" ? submissionTypeFilter : ("all" as const),
    triggerSource:
      activeTab === "calls" ? triggerSourceFilter : ("all" as const),
    range: rangeFilter,
    errorType:
      activeTab === "dismissed_errors" ? errorTypeFilter : ("all" as const),
    severity:
      activeTab === "dismissed_errors" ? severityFilter : ("all" as const),
  };

  const swrKey = CACHE_KEYS.SYSTEM.AI_LOGS(queryParams);

  useSeedSwrCache(swrKey, initialData, isMatchingInitialDefault);

  const { data, error, isLoading, isValidating, mutate } = useSWR(
    swrKey,
    () => aiLogsService.getAiLogs(queryParams),
    {
      fallbackData: isMatchingInitialDefault ? initialData : undefined,
      revalidateOnMount: !isMatchingInitialDefault,
      revalidateIfStale: false,
      revalidateOnFocus: false,
      dedupingInterval: AI_LOGS_SWR_DEDUPE_MS,
    }
  );

  const detailSwrKey = selectedLogId
    ? CACHE_KEYS.SYSTEM.AI_LOG_DETAIL(selectedLogId)
    : null;

  const {
    data: selectedLogDetail,
    isLoading: isDetailLoading,
    error: detailError,
  } = useSWR(
    detailSwrKey,
    () => aiLogsService.getAiLogDetail(selectedLogId!),
    {
      revalidateOnFocus: false,
      dedupingInterval: AI_LOGS_DETAIL_SWR_DEDUPE_MS,
    }
  );

  const payload = data ?? (isMatchingInitialDefault ? initialData : undefined);
  const kpiSummary =
    payload?.kpiSummary ??
    initialData?.kpiSummary ??
    EMPTY_AI_LOGS_PAYLOAD.kpiSummary;

  return {
    calls: payload?.calls ?? [],
    dismissedErrors: payload?.dismissedErrors ?? [],
    dismissStatsByType:
      payload?.dismissStatsByType ??
      initialData?.dismissStatsByType ??
      [],
    kpiSummary,
    totalItems: payload?.pagination.totalItems ?? 0,
    totalPages: payload?.pagination.totalPages ?? 1,
    isTableLoading: isLoading && !payload,
    isRefreshing: isValidating,
    isError: Boolean(error),
    mutate,
    selectedLogDetail: selectedLogDetail ?? null,
    isDetailLoading: isDetailLoading && !selectedLogDetail,
    isDetailError: Boolean(detailError),
  };
}
