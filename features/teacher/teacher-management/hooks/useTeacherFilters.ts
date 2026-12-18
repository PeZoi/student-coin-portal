"use client";

import { useState, useMemo, useCallback, useDeferredValue } from "react";
import {
  TeacherStaffItem,
  TeacherStatusFilter,
  TeacherRoleFilter,
  TeacherAssignmentFilter,
  TeacherSortField,
  SortDirection,
} from "@/features/teacher/teacher-management/types";
import { normalizeText } from "@/lib/utils";
import { parseDate, parseDateTime } from "@/lib/date";
import { isAccountLocked } from "@/lib/auth/lockout";
import {
  DEFAULT_AUTH_SECURITY_CONFIG,
  TABLE_PAGINATION_DEFAULTS,
} from "@/constants/system";
import { TEACHERS_DEFAULT_PAGE_SIZE } from "../constants";

interface UseTeacherFiltersProps {
  teachersList: TeacherStaffItem[];
  maxFailedAttempts?: number;
  onFilterChange?: () => void;
}

/**
 * Micro-hook chuyên trách: Bộ lọc trạng thái, vai trò, phân công lớp, tìm kiếm, sắp xếp và KPIs
 * - Dùng `referenceNowMs` khởi tạo 1 lần và làm mới trong event handler (tránh lỗi react-hooks/purity)
 * - Đổi trang phân trang KHÔNG làm mất các checkbox đang chọn
 */
export function useTeacherFilters({
  teachersList,
  maxFailedAttempts = DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts,
  onFilterChange,
}: UseTeacherFiltersProps) {
  const [referenceNowMs, setReferenceNowMs] = useState<number>(() =>
    Date.now()
  );
  const [statusFilter, setStatusFilterState] =
    useState<TeacherStatusFilter>("all");
  const [roleFilter, setRoleFilterState] = useState<TeacherRoleFilter>("all");
  const [assignmentFilter, setAssignmentFilterState] =
    useState<TeacherAssignmentFilter>("all");
  const [searchQuery, setSearchQueryState] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [sortField, setSortField] = useState<TeacherSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("none");

  const [currentPage, setCurrentPageState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSizeState] = useState<number>(
    TEACHERS_DEFAULT_PAGE_SIZE
  );

  const setStatusFilter = useCallback(
    (filter: TeacherStatusFilter) => {
      setReferenceNowMs(Date.now());
      setStatusFilterState((prev) =>
        filter === "deleted" && prev === "deleted" ? "all" : filter
      );
      setCurrentPageState(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setRoleFilter = useCallback(
    (filter: TeacherRoleFilter) => {
      setRoleFilterState(filter);
      setCurrentPageState(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setAssignmentFilter = useCallback(
    (filter: TeacherAssignmentFilter) => {
      setAssignmentFilterState(filter);
      setCurrentPageState(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryState(query);
    setCurrentPageState(1);
  }, []);

  // 1. Tính KPIs trong 1 vòng lặp duy nhất
  const {
    totalTeachers,
    activeTeachers,
    inactiveTeachers,
    lockedLoginTeachers,
    deletedTeachers,
    assignedTeachersCount,
    unassignedTeachersCount,
  } = useMemo(() => {
    let total = 0;
    let active = 0;
    let inactive = 0;
    let locked = 0;
    let deleted = 0;
    let assignedCount = 0;

    for (const item of teachersList) {
      if (item.is_deleted) {
        deleted += 1;
      } else {
        total += 1;
        if (item.is_active) active += 1;
        else inactive += 1;
        if (isAccountLocked(item, maxFailedAttempts, referenceNowMs)) {
          locked += 1;
        }
        if (item.assigned_classes.length > 0) {
          assignedCount += 1;
        }
      }
    }

    return {
      totalTeachers: total,
      activeTeachers: active,
      inactiveTeachers: inactive,
      lockedLoginTeachers: locked,
      deletedTeachers: deleted,
      assignedTeachersCount: assignedCount,
      unassignedTeachersCount: total - assignedCount,
    };
  }, [teachersList, maxFailedAttempts, referenceNowMs]);

  const handleSortToggle = useCallback(
    (field: TeacherSortField) => {
      setReferenceNowMs(Date.now());
      if (sortField !== field) {
        setSortField(field);
        setSortDirection("asc");
      } else if (sortDirection === "asc") {
        setSortDirection("desc");
      } else if (sortDirection === "desc") {
        setSortDirection("none");
        setSortField(null);
      } else {
        setSortDirection("asc");
      }
      setCurrentPageState(1);
    },
    [sortField, sortDirection]
  );

  // 2. Lọc & Sắp xếp danh sách giáo viên
  const filteredTeachers = useMemo(() => {
    const q = normalizeText(deferredSearchQuery);
    const qCompact = q.replace(/\s+/g, "");

    const list = teachersList.filter((item) => {
      if (statusFilter === "deleted") {
        if (!item.is_deleted) return false;
      } else {
        if (item.is_deleted) return false;
        if (statusFilter === "active" && !item.is_active) return false;
        if (statusFilter === "inactive" && item.is_active) return false;
        if (
          statusFilter === "locked" &&
          !isAccountLocked(item, maxFailedAttempts, referenceNowMs)
        ) {
          return false;
        }
      }

      if (roleFilter !== "all" && item.role !== roleFilter) {
        return false;
      }

      if (assignmentFilter !== "all" && statusFilter !== "deleted") {
        const hasClass = item.assigned_classes.length > 0;
        if (assignmentFilter === "assigned" && !hasClass) return false;
        if (assignmentFilter === "unassigned" && hasClass) return false;
      }

      if (q) {
        const matchName = normalizeText(item.full_name).includes(q);
        const matchUsername = normalizeText(item.username).includes(q);
        const matchPhone = item.phone_zalo
          ? item.phone_zalo.replace(/\s+/g, "").toLowerCase().includes(qCompact)
          : false;
        const matchEmail = item.email
          ? normalizeText(item.email).includes(q)
          : false;
        const matchClass = item.assigned_classes.some((cls) =>
          normalizeText(cls).includes(q)
        );
        if (
          !matchName &&
          !matchUsername &&
          !matchPhone &&
          !matchEmail &&
          !matchClass
        ) {
          return false;
        }
      }

      return true;
    });

    if (!sortField || sortDirection === "none") {
      return [...list].sort((a, b) => {
        if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
        return 0;
      });
    }

    return [...list].sort((a, b) => {
      if (a.is_active !== b.is_active) {
        return a.is_active ? -1 : 1;
      }

      let result = 0;
      if (sortField === "full_name") {
        result = a.full_name.localeCompare(b.full_name, "vi");
      } else if (sortField === "assigned_classes") {
        result = a.assigned_classes.length - b.assigned_classes.length;
      } else if (sortField === "last_login_at") {
        const timeA = a.last_login_at_iso
          ? Date.parse(a.last_login_at_iso) || -1
          : parseDateTime(a.last_login_at);
        const timeB = b.last_login_at_iso
          ? Date.parse(b.last_login_at_iso) || -1
          : parseDateTime(b.last_login_at);
        if (timeA === -1 && timeB === -1) result = 0;
        else if (timeA === -1) return 1;
        else if (timeB === -1) return -1;
        else result = timeA - timeB;
      } else if (sortField === "created_at") {
        const timeA = a.created_at_iso
          ? Date.parse(a.created_at_iso) || -1
          : parseDate(a.created_at);
        const timeB = b.created_at_iso
          ? Date.parse(b.created_at_iso) || -1
          : parseDate(b.created_at);
        if (timeA === -1 && timeB === -1) result = 0;
        else if (timeA === -1) return 1;
        else if (timeB === -1) return -1;
        else result = timeA - timeB;
      }

      return sortDirection === "desc" ? -result : result;
    });
  }, [
    teachersList,
    statusFilter,
    roleFilter,
    assignmentFilter,
    deferredSearchQuery,
    sortField,
    sortDirection,
    maxFailedAttempts,
    referenceNowMs,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTeachers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedTeachers = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredTeachers.slice(startIndex, startIndex + pageSize);
  }, [filteredTeachers, safePage, pageSize]);

  const setCurrentPage = useCallback((page: number) => {
    setCurrentPageState(Math.max(1, page));
  }, []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setCurrentPageState(1);
  }, []);

  const handleResetFilter = useCallback(() => {
    setReferenceNowMs(Date.now());
    setStatusFilterState("all");
    setRoleFilterState("all");
    setAssignmentFilterState("all");
    setSearchQueryState("");
    setSortField(null);
    setSortDirection("none");
    setCurrentPageState(1);
    onFilterChange?.();
  }, [onFilterChange]);

  const hasActiveFilter =
    statusFilter !== "all" ||
    roleFilter !== "all" ||
    assignmentFilter !== "all" ||
    searchQuery.trim().length > 0 ||
    sortField !== null;

  return useMemo(
    () => ({
      statusFilter,
      setStatusFilter,
      roleFilter,
      setRoleFilter,
      assignmentFilter,
      setAssignmentFilter,
      searchQuery,
      setSearchQuery,
      sortField,
      sortDirection,
      handleSortToggle,
      hasActiveFilter,
      totalTeachers,
      activeTeachers,
      inactiveTeachers,
      lockedLoginTeachers,
      deletedTeachers,
      assignedTeachersCount,
      unassignedTeachersCount,
      filteredTeachers,
      paginatedTeachers,
      currentPage: safePage,
      setCurrentPage,
      pageSize,
      setPageSize,
      totalPages,
      totalItems: filteredTeachers.length,
      handleResetFilter,
    }),
    [
      statusFilter,
      setStatusFilter,
      roleFilter,
      setRoleFilter,
      assignmentFilter,
      setAssignmentFilter,
      searchQuery,
      setSearchQuery,
      sortField,
      sortDirection,
      handleSortToggle,
      hasActiveFilter,
      totalTeachers,
      activeTeachers,
      inactiveTeachers,
      lockedLoginTeachers,
      deletedTeachers,
      assignedTeachersCount,
      unassignedTeachersCount,
      filteredTeachers,
      paginatedTeachers,
      safePage,
      setCurrentPage,
      pageSize,
      setPageSize,
      totalPages,
      handleResetFilter,
    ]
  );
}
