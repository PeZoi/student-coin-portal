"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { AiLogsPagePayload } from "../types";
import { useAiLogsFilters } from "./useAiLogsFilters";
import { useAiLogsQuery } from "./useAiLogsQuery";

/**
 * Root Orchestrator Hook: Điều phối toàn bộ trang Nhật ký AI Chấm bài
 */
export function useAiLogs(initialData?: AiLogsPagePayload) {
  const filters = useAiLogsFilters();

  const query = useAiLogsQuery({
    initialData,
    activeTab: filters.activeTab,
    page: filters.currentPage,
    pageSize: filters.pageSize,
    debouncedSearch: filters.debouncedSearch,
    statusFilter: filters.statusFilter,
    submissionTypeFilter: filters.submissionTypeFilter,
    triggerSourceFilter: filters.triggerSourceFilter,
    rangeFilter: filters.rangeFilter,
    errorTypeFilter: filters.errorTypeFilter,
    severityFilter: filters.severityFilter,
    selectedLogId: filters.selectedLogId,
  });

  const handleRefresh = useCallback(async () => {
    try {
      await query.mutate();
      toast.success("Đã cập nhật dữ liệu Nhật ký AI mới nhất!");
    } catch {
      toast.error("Không thể làm mới dữ liệu lúc này.");
    }
  }, [query]);

  return {
    ...filters,
    ...query,
    handleRefresh,
  };
}
