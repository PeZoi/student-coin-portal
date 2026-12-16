"use client";

import { useState, useMemo, useCallback, useDeferredValue } from "react";
import {
  StudentItem,
  StudentStatusFilter,
  StudentSortField,
  SortDirection,
} from "@/features/teacher/student-management/types";
import { calculateLockRemainingText } from "@/features/teacher/student-management/components/StudentBadges";
import { useMinuteTicker } from "./useMinuteTicker";
import { normalizeText } from "@/lib/utils";
import { parseDateTime } from "@/lib/date";
import {
  DEFAULT_AUTH_SECURITY_CONFIG,
  TABLE_PAGINATION_DEFAULTS,
} from "@/constants/system";

interface UseStudentFiltersProps {
  studentsList: StudentItem[];
  maxFailedAttempts?: number;
  onFilterChange?: () => void;
}

/**
 * Micro-hook chuyên trách: Bộ lọc, Tìm kiếm, Sắp xếp và Tính toán KPIs Học sinh
 */
export function useStudentFilters({
  studentsList,
  maxFailedAttempts = DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts,
  onFilterChange,
}: UseStudentFiltersProps) {
  const [statusFilter, setStatusFilterState] =
    useState<StudentStatusFilter>("all");
  const [selectedClassId, setSelectedClassIdState] = useState<string>("all");
  const [searchQuery, setSearchQueryState] = useState<string>("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [sortField, setSortField] = useState<StudentSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("none");

  // State phân trang (Pagination)
  const [currentPage, setCurrentPageState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSizeState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );

  // Đổi bộ lọc và tự động xóa checkbox chọn hàng loạt & reset về trang 1
  const setStatusFilter = useCallback(
    (filter: StudentStatusFilter) => {
      setStatusFilterState(filter);
      setCurrentPageState(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setSelectedClassId = useCallback(
    (classId: string) => {
      setSelectedClassIdState(classId);
      setCurrentPageState(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setSearchQuery = useCallback(
    (query: string) => {
      setSearchQueryState(query);
      setCurrentPageState(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  // Minute ticker store: Tự động cập nhật nhãn đếm ngược khóa PIN mỗi phút
  const currentMinute = useMinuteTicker();

  // 1. Tính toán KPIs tổng quan
  const {
    totalStudents,
    activeStudents,
    lockedPinStudents,
    inactiveStudents,
    deletedStudents,
    totalCoins,
  } = useMemo(() => {
    let total = 0;
    let active = 0;
    let locked = 0;
    let inactive = 0;
    let deleted = 0;
    let coins = 0;

    for (const st of studentsList) {
      if (st.is_deleted) {
        deleted++;
      } else {
        total++;
        if (st.is_active) {
          active++;
        } else {
          inactive++;
        }
        const isLocked =
          Boolean(st.locked_until) ||
          (st.failed_login_attempts ?? 0) >= maxFailedAttempts;
        if (isLocked) {
          locked++;
        }
        coins += st.current_coins;
      }
    }

    return {
      totalStudents: total,
      activeStudents: active,
      lockedPinStudents: locked,
      inactiveStudents: inactive,
      deletedStudents: deleted,
      totalCoins: coins,
    };
  }, [studentsList, maxFailedAttempts]);

  // 2. Lọc và Sắp xếp danh sách học sinh
  const filteredStudents = useMemo(() => {
    const q = normalizeText(deferredSearchQuery);

    const result = studentsList.filter((item) => {
      // a. Lọc theo trạng thái
      if (statusFilter === "deleted") {
        if (!item.is_deleted) return false;
      } else {
        if (item.is_deleted) return false;

        if (statusFilter === "active" && !item.is_active) return false;
        if (statusFilter === "inactive" && item.is_active) return false;
        if (statusFilter === "locked") {
          const isLocked =
            Boolean(item.locked_until) ||
            (item.failed_login_attempts ?? 0) >= maxFailedAttempts;
          if (!isLocked) return false;
        }
      }

      // b. Lọc theo lớp học
      if (selectedClassId !== "all") {
        if (selectedClassId === "unassigned") {
          if (item.class_id) return false;
        } else if (item.class_id !== selectedClassId) {
          return false;
        }
      }

      // c. Tìm kiếm từ khóa (hỗ trợ tiếng Việt không dấu)
      if (q) {
        const nameMatch = normalizeText(item.full_name).includes(q);
        const phoneMatch = normalizeText(item.phone_zalo).includes(q);
        const classMatch = normalizeText(item.class_name).includes(q);
        if (!nameMatch && !phoneMatch && !classMatch) return false;
      }

      return true;
    });

    // d. Cập nhật nhãn đếm ngược khóa PIN thời gian thực
    const listWithRemaining = result.map((item) => {
      const dynamicRemaining = calculateLockRemainingText(
        item.locked_until,
        currentMinute
      );
      return {
        ...item,
        lock_remaining_text: dynamicRemaining,
      };
    });

    // e. Sắp xếp
    if (!sortField || sortDirection === "none") {
      return listWithRemaining;
    }

    return [...listWithRemaining].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "full_name":
          cmp = a.full_name.localeCompare(b.full_name, "vi");
          break;
        case "class_name":
          cmp = a.class_name.localeCompare(b.class_name, "vi");
          break;
        case "redeemed_rewards_count":
          cmp = (a.redeemed_rewards_count ?? 0) - (b.redeemed_rewards_count ?? 0);
          break;
        case "current_coins":
          cmp = a.current_coins - b.current_coins;
          break;
        case "monthly_leaderboard": {
          const coinsA = a.monthly_leaderboard?.monthlyEarnedCoins ?? -1;
          const coinsB = b.monthly_leaderboard?.monthlyEarnedCoins ?? -1;
          cmp = coinsA - coinsB;
          break;
        }
        case "pin_status":
          cmp = (a.failed_login_attempts ?? 0) - (b.failed_login_attempts ?? 0);
          break;
        case "created_at": {
          const timeA = parseDateTime(a.created_at);
          const timeB = parseDateTime(b.created_at);
          cmp = timeA - timeB;
          break;
        }
        case "last_login_at": {
          const timeA = parseDateTime(a.last_login_at);
          const timeB = parseDateTime(b.last_login_at);
          cmp = timeA - timeB;
          break;
        }
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });
  }, [
    studentsList,
    statusFilter,
    selectedClassId,
    deferredSearchQuery,
    sortField,
    sortDirection,
    currentMinute,
    maxFailedAttempts,
  ]);

  // 3. Phân trang dữ liệu
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedStudents = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredStudents.slice(startIndex, startIndex + pageSize);
  }, [filteredStudents, safePage, pageSize]);

  const setCurrentPage = useCallback(
    (page: number) => {
      setCurrentPageState(Math.max(1, page));
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setPageSize = useCallback(
    (size: number) => {
      setPageSizeState(size);
      setCurrentPageState(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  // 4. Handlers
  const handleSortToggle = useCallback(
    (field: StudentSortField) => {
      if (sortField !== field) {
        setSortField(field);
        setSortDirection("asc");
      } else if (sortDirection === "asc") {
        setSortDirection("desc");
      } else if (sortDirection === "desc") {
        setSortField(null);
        setSortDirection("none");
      } else {
        setSortDirection("asc");
      }
      setCurrentPageState(1);
    },
    [sortField, sortDirection]
  );

  const handleResetFilter = useCallback(() => {
    setStatusFilterState("all");
    setSelectedClassIdState("all");
    setSearchQueryState("");
    setSortField(null);
    setSortDirection("none");
    setCurrentPageState(1);
    onFilterChange?.();
  }, [onFilterChange]);

  return {
    statusFilter,
    setStatusFilter,
    selectedClassId,
    setSelectedClassId,
    searchQuery,
    setSearchQuery,
    sortField,
    sortDirection,
    handleSortToggle,
    handleResetFilter,
    filteredStudents,

    // Phân trang
    paginatedStudents,
    currentPage: safePage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems: filteredStudents.length,

    // KPIs
    totalStudents,
    activeStudents,
    lockedPinStudents,
    inactiveStudents,
    deletedStudents,
    totalCoins,
  };
}

export type UseStudentFiltersReturn = ReturnType<typeof useStudentFilters>;
