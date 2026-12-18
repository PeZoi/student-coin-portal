"use client";

import { useState, useMemo, useCallback, useDeferredValue } from "react";
import {
  SortOrder,
  StudentRosterSortField,
  StudentRosterStatusFilter,
  TeacherRosterStudent,
} from "../types";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants";
import { normalizeText } from "@/lib/utils";

interface UseStudentRosterFiltersProps {
  students: TeacherRosterStudent[];
  onFilterChange?: () => void;
}

/**
 * Micro-Hook 1: Quản lý Tìm kiếm (hỗ trợ tiếng Việt không dấu + useDeferredValue),
 * Lọc trạng thái, Sắp xếp cột, Phân trang an toàn và Thống kê KPIs trong 1 vòng lặp
 */
export function useStudentRosterFilters({
  students,
  onFilterChange,
}: UseStudentRosterFiltersProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [statusFilter, setStatusFilter] =
    useState<StudentRosterStatusFilter>("all");
  const [sortField, setSortField] =
    useState<StudentRosterSortField>("current_coins");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const [currentPage, setCurrentPage] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSize] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );

  // 1. Thống kê KPI & số đếm bộ lọc trong 1 vòng lặp duy nhất (O(n))
  const kpiData = useMemo(() => {
    let totalCoins = 0;
    let totalEarnedCoins = 0;
    let activePinCount = 0;
    let lockedPinCount = 0;
    let totalMissionsAll = 0;
    let handledMissionsAll = 0;

    for (const s of students) {
      totalCoins += s.current_coins;
      totalEarnedCoins += s.total_earned_coins;

      if (s.pin_status === "locked" || s.pin_status === "failed_attempts") {
        lockedPinCount += 1;
      } else {
        activePinCount += 1;
      }

      totalMissionsAll += s.total_missions_count;
      handledMissionsAll +=
        s.completed_missions_count +
        (s.pending_missions_count ?? 0) +
        (s.exempt_missions_count ?? 0);
    }

    const completionRate =
      totalMissionsAll > 0
        ? Math.round((handledMissionsAll / totalMissionsAll) * 1000) / 10
        : 0;

    return {
      totalStudents: students.length,
      totalCoins,
      totalEarnedCoins,
      activePinCount,
      lockedPinCount,
      completionRate,
    };
  }, [students]);

  // 2. Lọc & Sắp xếp danh sách học sinh (hỗ trợ tìm kiếm tiếng Việt không dấu)
  const filteredStudents = useMemo(() => {
    const normalizedQuery = normalizeText(deferredSearchQuery);

    const result = students.filter((s) => {
      if (statusFilter === "active" && s.pin_status !== "ok") {
        return false;
      }
      if (
        statusFilter === "locked" &&
        s.pin_status !== "locked" &&
        s.pin_status !== "failed_attempts"
      ) {
        return false;
      }

      if (normalizedQuery) {
        const nameMatch = normalizeText(s.full_name).includes(normalizedQuery);
        const phoneMatch = s.phone_zalo?.includes(deferredSearchQuery.trim()) ?? false;
        if (!nameMatch && !phoneMatch) return false;
      }

      return true;
    });

    if (sortOrder !== "none") {
      result.sort((a, b) => {
        let diff = 0;
        if (sortField === "full_name") {
          diff = a.full_name.localeCompare(b.full_name, "vi");
        } else if (sortField === "current_coins") {
          diff = a.current_coins - b.current_coins;
        } else if (sortField === "redeemed_rewards_count") {
          diff = a.redeemed_rewards_count - b.redeemed_rewards_count;
        } else if (sortField === "monthly_leaderboard") {
          const coinsA = a.monthly_leaderboard?.monthlyEarnedCoins ?? -1;
          const coinsB = b.monthly_leaderboard?.monthlyEarnedCoins ?? -1;
          diff = coinsA - coinsB;
        } else if (sortField === "completed_missions_count") {
          const handledA =
            a.completed_missions_count +
            (a.pending_missions_count ?? 0) +
            (a.exempt_missions_count ?? 0);
          const handledB =
            b.completed_missions_count +
            (b.pending_missions_count ?? 0) +
            (b.exempt_missions_count ?? 0);
          diff = handledA - handledB;
        }
        return sortOrder === "asc" ? diff : -diff;
      });
    }

    return result;
  }, [students, deferredSearchQuery, statusFilter, sortField, sortOrder]);

  // 3. Phân trang an toàn (tự kẹp không vượt quá totalPages)
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedStudents = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, safeCurrentPage, pageSize]);

  const handleSortToggle = useCallback((field: StudentRosterSortField) => {
    setSortField((prevField) => {
      if (prevField !== field) {
        setSortOrder("asc");
        return field;
      }
      setSortOrder((prevOrder) =>
        prevOrder === "asc" ? "desc" : prevOrder === "desc" ? "none" : "asc"
      );
      return prevField;
    });
  }, []);

  const handleSearchQueryChange = useCallback(
    (q: string) => {
      setSearchQuery(q);
      setCurrentPage(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const handleStatusFilterChange = useCallback(
    (f: StudentRosterStatusFilter) => {
      setStatusFilter(f);
      setCurrentPage(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setStatusFilter("all");
    setSortField("current_coins");
    setSortOrder("desc");
    setCurrentPage(1);
    onFilterChange?.();
  }, [onFilterChange]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || statusFilter !== "all";

  return useMemo(
    () => ({
      searchQuery,
      setSearchQuery: handleSearchQueryChange,
      statusFilter,
      setStatusFilter: handleStatusFilterChange,
      sortField,
      sortOrder,
      currentPage: safeCurrentPage,
      setCurrentPage,
      pageSize,
      setPageSize: handlePageSizeChange,
      totalPages,
      kpiData,
      filteredStudents,
      paginatedStudents,
      handleSortToggle,
      handleResetFilters,
      hasActiveFilters,
    }),
    [
      searchQuery,
      handleSearchQueryChange,
      statusFilter,
      handleStatusFilterChange,
      sortField,
      sortOrder,
      safeCurrentPage,
      pageSize,
      handlePageSizeChange,
      totalPages,
      kpiData,
      filteredStudents,
      paginatedStudents,
      handleSortToggle,
      handleResetFilters,
      hasActiveFilters,
    ]
  );
}
