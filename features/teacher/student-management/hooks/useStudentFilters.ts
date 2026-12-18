"use client";

import { useState, useMemo, useCallback, useDeferredValue } from "react";
import {
  StudentItem,
  StudentStatusFilter,
  StudentSortField,
  SortDirection,
} from "@/features/teacher/student-management/types";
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
 * Kiểm tra học sinh có đang bị khóa PIN ở thời điểm hiện tại hay không
 */
export function isStudentPinLocked(
  student: Pick<StudentItem, "locked_until" | "failed_login_attempts">,
  maxFailedAttempts: number,
  nowMs: number = Date.now()
): boolean {
  const isTimeLocked = Boolean(
    student.locked_until && new Date(student.locked_until).getTime() > nowMs
  );
  return isTimeLocked || (student.failed_login_attempts ?? 0) >= maxFailedAttempts;
}

/**
 * Micro-hook chuyên trách: Bộ lọc, Tìm kiếm không dấu, Sắp xếp và Tính toán KPIs Học sinh
 * - Không phụ thuộc `useMinuteTicker` để tránh re-render toàn bộ trang mỗi phút
 * - Đổi trang phân trang KHÔNG làm mất các checkbox học sinh đã tick chọn
 */
export function useStudentFilters({
  studentsList,
  maxFailedAttempts = DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts,
  onFilterChange,
}: UseStudentFiltersProps) {
  const [referenceNowMs, setReferenceNowMs] = useState<number>(() => Date.now());
  const [statusFilter, setStatusFilterState] =
    useState<StudentStatusFilter>("all");
  const [selectedClassId, setSelectedClassIdState] = useState<string>("all");
  const [searchQuery, setSearchQueryState] = useState<string>("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [sortField, setSortField] = useState<StudentSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("none");

  const [currentPage, setCurrentPageState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSizeState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );

  const setStatusFilter = useCallback(
    (filter: StudentStatusFilter) => {
      setReferenceNowMs(Date.now());
      setStatusFilterState((prev) =>
        filter === "deleted" && prev === "deleted" ? "all" : filter
      );
      setCurrentPageState(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setSelectedClassId = useCallback(
    (classId: string) => {
      setReferenceNowMs(Date.now());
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
    },
    []
  );

  // 1. Tính toán KPIs tổng quan trong 1 vòng lặp duy nhất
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
        if (isStudentPinLocked(st, maxFailedAttempts, referenceNowMs)) {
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
  }, [studentsList, maxFailedAttempts, referenceNowMs]);

  // 2. Lọc và Sắp xếp danh sách học sinh
  const filteredStudents = useMemo(() => {
    const q = normalizeText(deferredSearchQuery);
    const qCompact = q.replace(/\s+/g, "");

    const result = studentsList.filter((item) => {
      if (statusFilter === "deleted") {
        if (!item.is_deleted) return false;
      } else {
        if (item.is_deleted) return false;

        if (statusFilter === "active" && !item.is_active) return false;
        if (statusFilter === "inactive" && item.is_active) return false;
        if (
          statusFilter === "locked" &&
          !isStudentPinLocked(item, maxFailedAttempts, referenceNowMs)
        ) {
          return false;
        }
      }

      if (selectedClassId !== "all") {
        if (selectedClassId === "unassigned") {
          if (item.class_id) return false;
        } else if (item.class_id !== selectedClassId) {
          return false;
        }
      }

      if (q) {
        const nameMatch = normalizeText(item.full_name).includes(q);
        const phoneMatch = item.phone_zalo
          .replace(/\s+/g, "")
          .toLowerCase()
          .includes(qCompact);
        const classMatch = normalizeText(item.class_name).includes(q);
        if (!nameMatch && !phoneMatch && !classMatch) return false;
      }

      return true;
    });

    if (!sortField || sortDirection === "none") {
      return result;
    }

    const getStatusPriority = (s: StudentItem): number => {
      if (s.is_deleted) return 4;
      if (!s.is_active) return 3;
      if (isStudentPinLocked(s, maxFailedAttempts, referenceNowMs)) return 2;
      if ((s.failed_login_attempts ?? 0) > 0) return 1;
      return 0;
    };

    return [...result].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "full_name":
          cmp = a.full_name.localeCompare(b.full_name, "vi");
          break;
        case "class_name":
          cmp = a.class_name.localeCompare(b.class_name, "vi");
          break;
        case "redeemed_rewards_count":
          cmp =
            (a.redeemed_rewards_count ?? 0) - (b.redeemed_rewards_count ?? 0);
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
        case "pin_status": {
          const statusDiff = getStatusPriority(a) - getStatusPriority(b);
          cmp =
            statusDiff !== 0
              ? statusDiff
              : (a.failed_login_attempts ?? 0) - (b.failed_login_attempts ?? 0);
          break;
        }
        case "created_at": {
          const timeA = parseDateTime(a.created_at);
          const timeB = parseDateTime(b.created_at);
          cmp = timeA - timeB;
          break;
        }
        case "last_login_at": {
          const timeA = a.last_login_at_iso
            ? Date.parse(a.last_login_at_iso) || 0
            : parseDateTime(a.last_login_at);
          const timeB = b.last_login_at_iso
            ? Date.parse(b.last_login_at_iso) || 0
            : parseDateTime(b.last_login_at);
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
    maxFailedAttempts,
    referenceNowMs,
  ]);

  // 3. Phân trang dữ liệu (chuyển trang vẫn giữ checkbox đang chọn)
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedStudents = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredStudents.slice(startIndex, startIndex + pageSize);
  }, [filteredStudents, safePage, pageSize]);

  const setCurrentPage = useCallback((page: number) => {
    setCurrentPageState(Math.max(1, page));
  }, []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setCurrentPageState(1);
  }, []);

  // 4. Handlers sắp xếp & đặt lại
  const handleSortToggle = useCallback(
    (field: StudentSortField) => {
      setReferenceNowMs(Date.now());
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
    setReferenceNowMs(Date.now());
    setStatusFilterState("all");
    setSelectedClassIdState("all");
    setSearchQueryState("");
    setSortField(null);
    setSortDirection("none");
    setCurrentPageState(1);
    onFilterChange?.();
  }, [onFilterChange]);

  const hasActiveFilter =
    statusFilter !== "all" ||
    selectedClassId !== "all" ||
    searchQuery.trim().length > 0 ||
    sortField !== null;

  return useMemo(
    () => ({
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
      hasActiveFilter,
      filteredStudents,
      paginatedStudents,
      currentPage: safePage,
      setCurrentPage,
      pageSize,
      setPageSize,
      totalPages,
      totalItems: filteredStudents.length,
      totalStudents,
      activeStudents,
      lockedPinStudents,
      inactiveStudents,
      deletedStudents,
      totalCoins,
    }),
    [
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
      hasActiveFilter,
      filteredStudents,
      paginatedStudents,
      safePage,
      setCurrentPage,
      pageSize,
      setPageSize,
      totalPages,
      totalStudents,
      activeStudents,
      lockedPinStudents,
      inactiveStudents,
      deletedStudents,
      totalCoins,
    ]
  );
}

export type UseStudentFiltersReturn = ReturnType<typeof useStudentFilters>;
