"use client";

import { useCallback, useMemo, useState } from "react";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import { ReportRecipientRule } from "../types";

/**
 * Micro-Hook 2: Quản lý phân trang danh sách cấu hình báo cáo theo TABLE_PAGINATION_DEFAULTS
 */
export function useReportConfigFilters(rules: ReportRecipientRule[]) {
  const [currentPage, setCurrentPage] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSizeState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setCurrentPage(TABLE_PAGINATION_DEFAULTS.PAGE);
  }, []);

  const totalItems = rules.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRules = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return rules.slice(start, start + pageSize);
  }, [rules, safePage, pageSize]);

  return {
    currentPage: safePage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedRules,
  };
}
