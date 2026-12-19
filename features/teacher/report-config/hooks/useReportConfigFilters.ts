"use client";

import { useCallback, useMemo, useState } from "react";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import { normalizeText } from "@/lib/utils";
import { ReportContentSection, ReportRecipientRule } from "../types";

export type ReportStatusFilter = "all" | "enabled" | "disabled";
export type ReportSectionFilter = "all" | ReportContentSection;

/**
 * Micro-Hook 2: Quản lý tìm kiếm, lọc và phân trang danh sách cấu hình báo cáo
 */
export function useReportConfigFilters(rules: ReportRecipientRule[]) {
  const [searchQuery, setSearchQueryState] = useState("");
  const [sectionFilter, setSectionFilterState] =
    useState<ReportSectionFilter>("all");
  const [statusFilter, setStatusFilterState] =
    useState<ReportStatusFilter>("all");

  const [currentPage, setCurrentPage] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSizeState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );

  const setSearchQuery = useCallback((q: string) => {
    setSearchQueryState(q);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const setSectionFilter = useCallback((section: ReportSectionFilter) => {
    setSectionFilterState(section);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const setStatusFilter = useCallback((status: ReportStatusFilter) => {
    setStatusFilterState(status);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQueryState("");
    setSectionFilterState("all");
    setStatusFilterState("all");
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    sectionFilter !== "all" ||
    statusFilter !== "all";

  const filteredRules = useMemo(() => {
    const q = normalizeText(searchQuery);
    return rules.filter((rule) => {
      if (sectionFilter !== "all" && rule.section !== sectionFilter) {
        return false;
      }
      if (statusFilter === "enabled" && !rule.enabled) {
        return false;
      }
      if (statusFilter === "disabled" && rule.enabled) {
        return false;
      }
      if (!q) return true;
      if (normalizeText(rule.reportName).includes(q)) return true;
      return rule.emails.some((em) => em.toLowerCase().includes(q));
    });
  }, [rules, searchQuery, sectionFilter, statusFilter]);

  const totalItems = filteredRules.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRules = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRules.slice(start, start + pageSize);
  }, [filteredRules, safePage, pageSize]);

  return useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      sectionFilter,
      setSectionFilter,
      statusFilter,
      setStatusFilter,
      hasActiveFilters,
      resetFilters,
      currentPage: safePage,
      setCurrentPage,
      pageSize,
      setPageSize,
      totalItems,
      totalPages,
      paginatedRules,
    }),
    [
      searchQuery,
      setSearchQuery,
      sectionFilter,
      setSectionFilter,
      statusFilter,
      setStatusFilter,
      hasActiveFilters,
      resetFilters,
      safePage,
      pageSize,
      setPageSize,
      totalItems,
      totalPages,
      paginatedRules,
    ]
  );
}
