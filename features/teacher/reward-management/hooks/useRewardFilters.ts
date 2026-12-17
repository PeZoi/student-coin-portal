"use client";

import { useState, useMemo, useCallback, useDeferredValue } from "react";
import {
  TeacherExchangeRequestItem,
  ExchangeFilterStatus,
  ExchangeFilterChoiceType,
  ExchangeViewMode,
  ExchangeSortField,
  SortOrder,
} from "../types";
import {
  ExchangeRequestStatus,
  EXCHANGE_STATUS_SORT_WEIGHT,
} from "@/constants/rewards";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";

export interface UseRewardFiltersProps {
  requests: TeacherExchangeRequestItem[];
  selectedMonth: number | "all";
  selectedYear: number | "all";
}

/**
 * Micro-hook chuyên trách: Bộ lọc, Tìm kiếm, Sắp xếp, Phân trang và Tính toán KPIs đổi quà
 * - Dùng useDeferredValue cho ô tìm kiếm giúp gõ mượt 60fps ngay cả khi danh sách lớn
 * - Gom 6 vòng lặp KPI thành 1 vòng lặp duy nhất (O(n))
 * - Tuân thủ Quy tắc 12 AGENTS.md (Kiến trúc Micro-Hooks)
 */
export function useRewardFilters({
  requests,
  selectedMonth,
  selectedYear,
}: UseRewardFiltersProps) {
  const [searchQuery, setSearchQueryState] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [statusFilter, setStatusFilterState] =
    useState<ExchangeFilterStatus>("all");
  const [choiceTypeFilter, setChoiceTypeFilterState] =
    useState<ExchangeFilterChoiceType>("all");
  const [viewMode, setViewMode] = useState<ExchangeViewMode>("table");

  const [sortField, setSortField] = useState<ExchangeSortField | undefined>(
    undefined
  );
  const [sortOrder, setSortOrder] = useState<SortOrder>("none");

  const [currentPage, setCurrentPageState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSizeState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );

  const resetPage = useCallback(() => {
    setCurrentPageState(1);
  }, []);

  const setSearchQuery = useCallback((q: string) => {
    setSearchQueryState(q);
    setCurrentPageState(1);
  }, []);

  const setStatusFilter = useCallback((s: ExchangeFilterStatus) => {
    setStatusFilterState(s);
    setCurrentPageState(1);
  }, []);

  const setChoiceTypeFilter = useCallback((c: ExchangeFilterChoiceType) => {
    setChoiceTypeFilterState(c);
    setCurrentPageState(1);
  }, []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setCurrentPageState(1);
  }, []);

  // 1. Tính danh sách trong kỳ & toàn bộ KPIs trong 1 vòng lặp duy nhất
  const { periodRequests, counts, totalCoinsExchanged, totalVndAmount } =
    useMemo(() => {
      const inPeriod: TeacherExchangeRequestItem[] = [];
      let pending = 0;
      let completed = 0;
      let rejected = 0;
      let coinsSum = 0;
      let vndSum = 0;

      for (const r of requests) {
        if (selectedMonth !== "all" && r.month !== selectedMonth) continue;
        if (selectedYear !== "all" && r.year !== selectedYear) continue;

        inPeriod.push(r);

        if (r.status === ExchangeRequestStatus.PENDING) {
          pending += 1;
        } else if (r.status === ExchangeRequestStatus.COMPLETED) {
          completed += 1;
        } else if (r.status === ExchangeRequestStatus.REJECTED) {
          rejected += 1;
          continue;
        }

        // Chỉ cộng tổng giá trị quy đổi đối với đơn hợp lệ (Chờ duyệt + Đã duyệt)
        coinsSum += r.coins_to_exchange || 0;
        vndSum += r.amount_vnd || 0;
      }

      return {
        periodRequests: inPeriod,
        counts: {
          all: inPeriod.length,
          pending,
          completed,
          rejected,
        },
        totalCoinsExchanged: coinsSum,
        totalVndAmount: vndSum,
      };
    }, [requests, selectedMonth, selectedYear]);

  // 2. Lọc theo trạng thái, hình thức và tìm kiếm (tên học sinh, SĐT, lớp, ghi chú)
  const filteredRequests = useMemo(() => {
    const query = deferredSearchQuery.trim().toLowerCase();

    return periodRequests.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (choiceTypeFilter !== "all" && r.choice_type !== choiceTypeFilter) {
        return false;
      }

      if (query) {
        const studentMatch = r.student_name.toLowerCase().includes(query);
        const noteMatch = r.shopee_note?.toLowerCase().includes(query) ?? false;
        const phoneMatch = r.phone_zalo?.toLowerCase().includes(query) ?? false;
        const classMatch = r.class_name?.toLowerCase().includes(query) ?? false;
        if (!studentMatch && !noteMatch && !phoneMatch && !classMatch) {
          return false;
        }
      }

      return true;
    });
  }, [periodRequests, statusFilter, choiceTypeFilter, deferredSearchQuery]);

  // 3. Sắp xếp danh sách (so sánh ISO string cho created_at nhanh hơn tạo Date mỗi lần)
  const sortedRequests = useMemo(() => {
    if (!sortField || sortOrder === "none") return filteredRequests;

    return [...filteredRequests].sort((a, b) => {
      let comparison = 0;
      if (sortField === "student_name") {
        comparison = a.student_name.localeCompare(b.student_name, "vi");
      } else if (sortField === "amount_vnd") {
        comparison = a.amount_vnd - b.amount_vnd;
      } else if (sortField === "choice_type") {
        comparison = a.choice_type.localeCompare(b.choice_type);
      } else if (sortField === "status") {
        comparison =
          (EXCHANGE_STATUS_SORT_WEIGHT[a.status] ?? 99) -
          (EXCHANGE_STATUS_SORT_WEIGHT[b.status] ?? 99);
      } else if (sortField === "created_at") {
        comparison = a.created_at.localeCompare(b.created_at);
      }

      return sortOrder === "asc" ? comparison : -comparison;
    });
  }, [filteredRequests, sortField, sortOrder]);

  // 4. Phân trang an toàn (tự kẹp không vượt quá totalPages khi bộ lọc thu hẹp kết quả)
  const totalPages = Math.max(1, Math.ceil(sortedRequests.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedRequests = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return sortedRequests.slice(start, start + pageSize);
  }, [sortedRequests, safeCurrentPage, pageSize]);

  const handleSortToggle = useCallback(
    (field: ExchangeSortField) => {
      if (sortField !== field) {
        setSortField(field);
        setSortOrder("asc");
      } else if (sortOrder === "asc") {
        setSortOrder("desc");
      } else {
        setSortField(undefined);
        setSortOrder("none");
      }
      setCurrentPageState(1);
    },
    [sortField, sortOrder]
  );

  return useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      statusFilter,
      setStatusFilter,
      choiceTypeFilter,
      setChoiceTypeFilter,
      viewMode,
      setViewMode,
      sortField,
      sortOrder,
      handleSortToggle,
      currentPage: safeCurrentPage,
      setCurrentPage: setCurrentPageState,
      pageSize,
      setPageSize,
      totalPages,
      totalItems: sortedRequests.length,
      sortedRequests,
      paginatedRequests,
      counts,
      totalCoinsExchanged,
      totalVndAmount,
      resetPage,
    }),
    [
      searchQuery,
      setSearchQuery,
      statusFilter,
      setStatusFilter,
      choiceTypeFilter,
      setChoiceTypeFilter,
      viewMode,
      sortField,
      sortOrder,
      handleSortToggle,
      safeCurrentPage,
      pageSize,
      setPageSize,
      totalPages,
      sortedRequests,
      paginatedRequests,
      counts,
      totalCoinsExchanged,
      totalVndAmount,
      resetPage,
    ]
  );
}
