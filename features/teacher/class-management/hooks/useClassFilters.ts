"use client";

import { useState, useMemo, useCallback, useDeferredValue } from "react";
import {
  TeacherClassItem,
  StatusFilter,
  AssignmentFilter,
  SortField,
  SortDirection,
} from "@/features/teacher/class-management/types";
import { normalizeText } from "@/lib/utils";
import { parseDate } from "@/lib/date";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import { CLASSES_DEFAULT_PAGE_SIZE } from "../constants";

interface UseClassFiltersProps {
  classesList: TeacherClassItem[];
  onFilterChange?: () => void;
}

/**
 * Micro-hook chuyên trách: Bộ lọc trạng thái, lọc phân công GV, Tìm kiếm, Sắp xếp và Tính toán KPIs
 * - Dùng `teacher_ids` để đếm tổng số giáo viên (tránh sai số khi 2 giáo viên trùng tên)
 * - Ưu tiên `created_at_iso` khi sort theo ngày tạo để chính xác đến từng giây
 * - Đổi trang phân trang KHÔNG làm mất các checkbox đang chọn
 */
export function useClassFilters({
  classesList,
  onFilterChange,
}: UseClassFiltersProps) {
  const [statusFilter, setStatusFilterState] = useState<StatusFilter>("all");
  const [assignmentFilter, setAssignmentFilterState] =
    useState<AssignmentFilter>("all");
  const [searchQuery, setSearchQueryState] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("none");

  const [currentPage, setCurrentPageState] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [pageSize, setPageSizeState] = useState<number>(
    CLASSES_DEFAULT_PAGE_SIZE
  );

  const setStatusFilter = useCallback(
    (filter: StatusFilter) => {
      setStatusFilterState((prev) =>
        filter === "deleted" && prev === "deleted" ? "all" : filter
      );
      setCurrentPageState(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setAssignmentFilter = useCallback(
    (filter: AssignmentFilter) => {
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

  // Tính toán KPI phái sinh trong 1 vòng lặp duy nhất
  const {
    totalClasses,
    activeClasses,
    inactiveClasses,
    deletedClasses,
    unassignedClasses,
    totalStudents,
    totalTeachers,
  } = useMemo(() => {
    let total = 0;
    let active = 0;
    let inactive = 0;
    let deleted = 0;
    let unassigned = 0;
    let students = 0;
    const teacherIdSet = new Set<string>();

    for (const c of classesList) {
      if (c.is_deleted) {
        deleted += 1;
      } else {
        total += 1;
        if (c.is_active) active += 1;
        else inactive += 1;
        students += c.student_count;
        const ids = c.teacher_ids ?? [];
        if (ids.length === 0 && c.teachers.length === 0) {
          unassigned += 1;
        }
        if (ids.length > 0) {
          for (const tId of ids) {
            teacherIdSet.add(tId);
          }
        } else {
          for (const tName of c.teachers) {
            teacherIdSet.add(tName);
          }
        }
      }
    }

    return {
      totalClasses: total,
      activeClasses: active,
      inactiveClasses: inactive,
      deletedClasses: deleted,
      unassignedClasses: unassigned,
      totalStudents: students,
      totalTeachers: teacherIdSet.size,
    };
  }, [classesList]);

  const handleSortToggle = useCallback(
    (field: SortField) => {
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

  // Lọc và sắp xếp danh sách lớp học
  const filteredClasses = useMemo(() => {
    const normalizedQuery = normalizeText(deferredSearchQuery);

    const list = classesList.filter((c) => {
      if (statusFilter === "deleted") {
        if (!c.is_deleted) return false;
      } else {
        if (c.is_deleted) return false;
        if (statusFilter === "active" && !c.is_active) return false;
        if (statusFilter === "inactive" && c.is_active) return false;
      }

      if (assignmentFilter !== "all" && statusFilter !== "deleted") {
        const hasTeacher =
          (c.teacher_ids?.length ?? 0) > 0 || c.teachers.length > 0;
        if (assignmentFilter === "assigned" && !hasTeacher) return false;
        if (assignmentFilter === "unassigned" && hasTeacher) return false;
      }

      if (normalizedQuery) {
        const matchClassName = normalizeText(c.class_name).includes(
          normalizedQuery
        );
        const matchTeacher = c.teachers.some((t) =>
          normalizeText(t).includes(normalizedQuery)
        );
        if (!matchClassName && !matchTeacher) return false;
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
      if (sortField === "class_name") {
        result = a.class_name.localeCompare(b.class_name, "vi", {
          numeric: true,
        });
      } else if (sortField === "student_count") {
        result = a.student_count - b.student_count;
      } else if (sortField === "total_coins") {
        result = (a.total_coins ?? 0) - (b.total_coins ?? 0);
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
    classesList,
    statusFilter,
    assignmentFilter,
    deferredSearchQuery,
    sortField,
    sortDirection,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredClasses.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedClasses = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredClasses.slice(startIndex, startIndex + pageSize);
  }, [filteredClasses, safePage, pageSize]);

  const setCurrentPage = useCallback((page: number) => {
    setCurrentPageState(Math.max(1, page));
  }, []);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setCurrentPageState(1);
  }, []);

  const handleResetFilter = useCallback(() => {
    setStatusFilterState("all");
    setAssignmentFilterState("all");
    setSearchQueryState("");
    setSortField(null);
    setSortDirection("none");
    setCurrentPageState(1);
    onFilterChange?.();
  }, [onFilterChange]);

  const hasActiveFilter =
    statusFilter !== "all" ||
    assignmentFilter !== "all" ||
    searchQuery.trim().length > 0 ||
    sortField !== null;

  return useMemo(
    () => ({
      statusFilter,
      setStatusFilter,
      assignmentFilter,
      setAssignmentFilter,
      searchQuery,
      setSearchQuery,
      sortField,
      sortDirection,
      handleSortToggle,
      hasActiveFilter,
      totalClasses,
      activeClasses,
      inactiveClasses,
      deletedClasses,
      unassignedClasses,
      totalStudents,
      totalTeachers,
      filteredClasses,
      paginatedClasses,
      currentPage: safePage,
      setCurrentPage,
      pageSize,
      setPageSize,
      totalPages,
      totalItems: filteredClasses.length,
      handleResetFilter,
    }),
    [
      statusFilter,
      setStatusFilter,
      assignmentFilter,
      setAssignmentFilter,
      searchQuery,
      setSearchQuery,
      sortField,
      sortDirection,
      handleSortToggle,
      hasActiveFilter,
      totalClasses,
      activeClasses,
      inactiveClasses,
      deletedClasses,
      unassignedClasses,
      totalStudents,
      totalTeachers,
      filteredClasses,
      paginatedClasses,
      safePage,
      setCurrentPage,
      pageSize,
      setPageSize,
      totalPages,
      handleResetFilter,
    ]
  );
}
