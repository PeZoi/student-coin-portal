"use client";

import { useCallback, useMemo, useState } from "react";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import { normalizeText } from "@/lib/utils";
import { ReportRecipientRule, ReportRuleStatusFilter } from "../types";

/**
 * Micro-Hook 2: Lọc theo trạng thái, lớp học, từ khóa tìm kiếm và phân trang chuẩn TABLE_PAGINATION_DEFAULTS
 */
export function useReportConfigFilters(rules: ReportRecipientRule[]) {
  const [statusFilter, setStatusFilterState] =
    useState<ReportRuleStatusFilter>("all");
  const [selectedClassFilter, setSelectedClassFilterState] =
    useState<string>("all");
  const [searchQuery, setSearchQueryState] = useState("");
  const [currentPage, setCurrentPage] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSizeState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );

  const setStatusFilter = useCallback((next: ReportRuleStatusFilter) => {
    setStatusFilterState(next);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const setSelectedClassFilter = useCallback((classId: string) => {
    setSelectedClassFilterState(classId);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryState(query);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const handleResetFilters = useCallback(() => {
    setStatusFilterState("all");
    setSelectedClassFilterState("all");
    setSearchQueryState("");
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const filteredRules = useMemo(() => {
    const q = normalizeText(searchQuery);

    return rules.filter((rule) => {
      if (statusFilter === "enabled" && !rule.enabled) return false;
      if (statusFilter === "disabled" && rule.enabled) return false;

      if (
        selectedClassFilter !== "all" &&
        !rule.classIds.includes(selectedClassFilter)
      ) {
        return false;
      }

      if (q) {
        const hay = normalizeText(
          `${rule.recipientName} ${rule.email} ${rule.note}`
        );
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [rules, searchQuery, selectedClassFilter, statusFilter]);

  const totalItems = filteredRules.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRules = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRules.slice(start, start + pageSize);
  }, [filteredRules, safePage, pageSize]);

  return {
    statusFilter,
    setStatusFilter,
    selectedClassFilter,
    setSelectedClassFilter,
    searchQuery,
    setSearchQuery,
    currentPage: safePage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    filteredRules,
    paginatedRules,
    handleResetFilters,
  };
}
