"use client";

import { useCallback, useMemo, useState } from "react";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import {
  CronJobOrgJobStatus,
  CronJobOrgSummary,
} from "@/lib/cron/cronJobOrgClient";
import { normalizeText } from "@/lib/utils";
import { CronJobStatusFilter } from "../types";

/**
 * Micro-Hook 2: Lọc, tìm kiếm và phân trang danh sách Cronjob
 */
export function useCronJobsFilters(jobs: CronJobOrgSummary[]) {
  const [searchQuery, setSearchQueryState] = useState("");
  const [statusFilter, setStatusFilterState] =
    useState<CronJobStatusFilter>("all");
  const [currentPage, setCurrentPage] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSizeState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );

  const setSearchQuery = useCallback((val: string) => {
    setSearchQueryState(val);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const setStatusFilter = useCallback((val: CronJobStatusFilter) => {
    setStatusFilterState(val);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQueryState("");
    setStatusFilterState("all");
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const filteredJobs = useMemo(() => {
    const q = normalizeText(searchQuery);

    return jobs.filter((job) => {
      if (statusFilter === "enabled" && !job.enabled) return false;
      if (statusFilter === "disabled" && job.enabled) return false;
      if (
        statusFilter === "failing" &&
        (job.lastStatus === CronJobOrgJobStatus.UNKNOWN ||
          job.lastStatus === CronJobOrgJobStatus.OK)
      ) {
        return false;
      }

      if (q) {
        const hay = normalizeText(`${job.title} ${job.url} ${job.jobId}`);
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [jobs, searchQuery, statusFilter]);

  const totalItems = filteredJobs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedJobs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredJobs.slice(start, start + pageSize);
  }, [filteredJobs, safePage, pageSize]);

  return {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    currentPage: safePage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    filteredJobs,
    paginatedJobs,
    handleResetFilters,
  };
}
