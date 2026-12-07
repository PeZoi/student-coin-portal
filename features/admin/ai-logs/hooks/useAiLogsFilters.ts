"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import {
  AI_LOGS_DEFAULT_RANGE,
  AI_LOGS_DEFAULT_TAB,
  AI_LOGS_SEARCH_DEBOUNCE_MS,
} from "../constants";
import {
  AiLogErrorTypeFilter,
  AiLogSeverityFilter,
  AiLogsRangeFilter,
  AiLogsTab,
  AiLogStatusFilter,
  AiLogSubmissionTypeFilter,
  AiLogTriggerSourceFilter,
} from "../types";

/**
 * Micro-Hook 1: Quản lý Tab, Bộ lọc, Tìm kiếm (debounce 300ms), Phân trang & Modal chi tiết
 */
export function useAiLogsFilters() {
  const [activeTab, setActiveTab] = useState<AiLogsTab>(AI_LOGS_DEFAULT_TAB);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AiLogStatusFilter>("all");
  const [submissionTypeFilter, setSubmissionTypeFilter] =
    useState<AiLogSubmissionTypeFilter>("all");
  const [triggerSourceFilter, setTriggerSourceFilter] =
    useState<AiLogTriggerSourceFilter>("all");
  const [rangeFilter, setRangeFilter] = useState<AiLogsRangeFilter>(
    AI_LOGS_DEFAULT_RANGE
  );
  const [errorTypeFilter, setErrorTypeFilter] =
    useState<AiLogErrorTypeFilter>("all");
  const [severityFilter, setSeverityFilter] =
    useState<AiLogSeverityFilter>("all");
  const [currentPage, setCurrentPage] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSize] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const handleChangeTab = useCallback((tab: AiLogsTab) => {
    setActiveTab(tab);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(value.trim());
      setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
    }, AI_LOGS_SEARCH_DEBOUNCE_MS);
  }, []);

  const handleStatusFilterChange = useCallback((val: AiLogStatusFilter) => {
    setStatusFilter(val);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const handleSubmissionTypeFilterChange = useCallback(
    (val: AiLogSubmissionTypeFilter) => {
      setSubmissionTypeFilter(val);
      setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
    },
    []
  );

  const handleTriggerSourceFilterChange = useCallback(
    (val: AiLogTriggerSourceFilter) => {
      setTriggerSourceFilter(val);
      setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
    },
    []
  );

  const handleRangeFilterChange = useCallback((val: AiLogsRangeFilter) => {
    setRangeFilter(val);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const handleErrorTypeFilterChange = useCallback(
    (val: AiLogErrorTypeFilter) => {
      setErrorTypeFilter(val);
      setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
    },
    []
  );

  const handleSeverityFilterChange = useCallback((val: AiLogSeverityFilter) => {
    setSeverityFilter(val);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const handlePageSizeChange = useCallback((nextSize: number) => {
    setPageSize(nextSize);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const handleResetFilters = useCallback(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    setSearchQuery("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setSubmissionTypeFilter("all");
    setTriggerSourceFilter("all");
    setRangeFilter(AI_LOGS_DEFAULT_RANGE);
    setErrorTypeFilter("all");
    setSeverityFilter("all");
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const hasActiveFilter = useMemo(() => {
    if (
      searchQuery.trim().length > 0 ||
      rangeFilter !== AI_LOGS_DEFAULT_RANGE
    ) {
      return true;
    }
    if (activeTab === AI_LOGS_DEFAULT_TAB) {
      return (
        statusFilter !== "all" ||
        submissionTypeFilter !== "all" ||
        triggerSourceFilter !== "all"
      );
    }
    return errorTypeFilter !== "all" || severityFilter !== "all";
  }, [
    activeTab,
    errorTypeFilter,
    rangeFilter,
    searchQuery,
    severityFilter,
    statusFilter,
    submissionTypeFilter,
    triggerSourceFilter,
  ]);

  return {
    activeTab,
    handleChangeTab,
    searchQuery,
    debouncedSearch,
    handleSearchChange,
    statusFilter,
    handleStatusFilterChange,
    submissionTypeFilter,
    handleSubmissionTypeFilterChange,
    triggerSourceFilter,
    handleTriggerSourceFilterChange,
    rangeFilter,
    handleRangeFilterChange,
    errorTypeFilter,
    handleErrorTypeFilterChange,
    severityFilter,
    handleSeverityFilterChange,
    currentPage,
    setCurrentPage,
    pageSize,
    handlePageSizeChange,
    selectedLogId,
    setSelectedLogId,
    hasActiveFilter,
    handleResetFilters,
  };
}
