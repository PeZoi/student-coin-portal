"use client";

import { useState, useMemo, useCallback, useDeferredValue } from "react";
import {
  TeacherMissionItem,
  MissionStatusFilter,
  MissionViewMode,
  MissionSortField,
  SortDirection,
} from "../types";
import { DEFAULT_MISSION_PAGE_SIZE, MISSION_DEFAULTS } from "../constants";
import {
  isMissionExpired,
  isMissionExpiredOverOneWeek,
  normalizeText,
  parseDateTime,
} from "../utils";

interface UseMissionFiltersParams {
  missionsList: TeacherMissionItem[];
  lateSubmissionGraceDays?: number;
  onFilterChange?: () => void;
}

/**
 * Micro-Hook 2: Chuyên trách Bộ lọc, Tìm kiếm (`useDeferredValue`), Sắp xếp, Phân trang & KPIs
 * - Bỏ state thừa (`typeFilter`, `selectedClassId`)
 * - Tính tiến độ đồng bộ: `(submitted_count + exempt_count) / total_students` (không trừ học sinh miễn khỏi mẫu số)
 * - Dùng `currentSnapshotTime` thuần khiết (không gọi `Date.now()` bên trong `useMemo`)
 */
export function useMissionFilters({
  missionsList,
  lateSubmissionGraceDays = MISSION_DEFAULTS.LATE_SUBMISSION_GRACE_DAYS,
  onFilterChange,
}: UseMissionFiltersParams) {
  const [currentSnapshotTime] = useState(() => Date.now());

  const [statusFilter, setStatusFilterState] =
    useState<MissionStatusFilter>("recent");
  const [searchQuery, setSearchQueryState] = useState<string>("");
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const [viewMode, setViewMode] = useState<MissionViewMode>("table");
  const [sortField, setSortField] = useState<MissionSortField | null>("due_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSizeState] = useState<number>(
    DEFAULT_MISSION_PAGE_SIZE
  );

  const setStatusFilter = useCallback(
    (filter: MissionStatusFilter) => {
      setStatusFilterState(filter);
      setCurrentPage(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setSearchQuery = useCallback(
    (query: string) => {
      setSearchQueryState(query);
      setCurrentPage(1);
      onFilterChange?.();
    },
    [onFilterChange]
  );

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setCurrentPage(1);
  }, []);

  const handleResetFilter = useCallback(() => {
    setStatusFilterState("recent");
    setSearchQueryState("");
    setCurrentPage(1);
    onFilterChange?.();
  }, [onFilterChange]);

  const handleSortToggle = useCallback(
    (field: MissionSortField) => {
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
    },
    [sortField, sortDirection]
  );

  // 1. Tính toán toàn bộ chỉ số KPIs trong 1 vòng lặp duy nhất
  const kpiStats = useMemo(() => {
    let totalMissions = 0;
    let deletedCount = 0;
    let recentCount = 0;
    let archivedCount = 0;
    let recentActiveCount = 0;
    let recentExpiredCount = 0;
    let recentInactiveCount = 0;
    let pendingReviewTotal = 0;
    let totalCoinsAwardedAll = 0;
    let totalAssignedStudentsSum = 0;
    let totalCompletedProgressSum = 0;

    for (const m of missionsList) {
      if (m.is_deleted) {
        deletedCount += 1;
        continue;
      }

      totalMissions += 1;
      const expired = isMissionExpired(m.due_at, currentSnapshotTime);
      const expiredOverGrace = isMissionExpiredOverOneWeek(
        m.due_at,
        lateSubmissionGraceDays,
        currentSnapshotTime
      );

      if (expiredOverGrace) {
        archivedCount += 1;
      } else {
        recentCount += 1;
        if (!m.is_active) {
          recentInactiveCount += 1;
        } else {
          recentActiveCount += 1;
          if (expired) {
            recentExpiredCount += 1;
          }
        }
      }

      pendingReviewTotal += m.pending_review_count || 0;
      totalCoinsAwardedAll += m.total_coins_awarded || 0;

      if (m.is_active && !expiredOverGrace) {
        totalAssignedStudentsSum += m.total_students || 0;
        totalCompletedProgressSum +=
          (m.submitted_count || 0) + (m.exempt_count || 0);
      }
    }

    const averageCompletionPercent =
      totalAssignedStudentsSum > 0
        ? Math.min(
            100,
            Math.round(
              (totalCompletedProgressSum / totalAssignedStudentsSum) * 100
            )
          )
        : 0;

    return {
      totalMissions,
      recentMissionsCount: recentCount,
      archivedMissionsCount: archivedCount,
      activeMissionsCount: recentActiveCount,
      expiredMissionsCount: recentExpiredCount,
      inactiveMissionsCount: recentInactiveCount,
      deletedMissionsCount: deletedCount,
      pendingReviewTotal,
      totalCoinsAwardedAll,
      averageCompletionPercent,
      totalSubmittedSum: totalCompletedProgressSum,
      totalAssignedStudentsSum,
    };
  }, [missionsList, lateSubmissionGraceDays, currentSnapshotTime]);

  // 2. Lọc và Sắp xếp danh sách bài tập
  const filteredMissions = useMemo(() => {
    const normalizedQuery = normalizeText(deferredSearchQuery);

    const filtered = missionsList.filter((item) => {
      if (statusFilter === "deleted") {
        if (!item.is_deleted) return false;
      } else {
        if (item.is_deleted) return false;
        const expiredOverGrace = isMissionExpiredOverOneWeek(
          item.due_at,
          lateSubmissionGraceDays,
          currentSnapshotTime
        );

        if (statusFilter === "recent" && expiredOverGrace) return false;
        if (statusFilter === "archived" && !expiredOverGrace) return false;
      }

      if (normalizedQuery) {
        const matchTitle = normalizeText(item.title).includes(normalizedQuery);
        const matchDesc = normalizeText(item.description).includes(
          normalizedQuery
        );
        const matchCreator = normalizeText(item.creator_name).includes(
          normalizedQuery
        );
        const matchClass = item.assigned_classes.some((c) =>
          normalizeText(c.class_name).includes(normalizedQuery)
        );
        return matchTitle || matchDesc || matchCreator || matchClass;
      }

      return true;
    });

    const factor = sortDirection === "desc" ? -1 : 1;

    return [...filtered].sort((a, b) => {
      if (sortField === "title") {
        return a.title.localeCompare(b.title, "vi") * factor;
      }
      if (sortField === "max_reward_coins") {
        return (a.max_reward_coins - b.max_reward_coins) * factor;
      }
      if (sortField === "submission_rate") {
        const rateA =
          a.total_students > 0
            ? (a.submitted_count + (a.exempt_count ?? 0)) / a.total_students
            : 0;
        const rateB =
          b.total_students > 0
            ? (b.submitted_count + (b.exempt_count ?? 0)) / b.total_students
            : 0;
        return (rateA - rateB) * factor;
      }
      if (sortField === "created_at") {
        return (
          (parseDateTime(a.created_at) - parseDateTime(b.created_at)) * factor
        );
      }

      const aTime = parseDateTime(a.due_at);
      const bTime = parseDateTime(b.due_at);
      const aExpired = aTime < currentSnapshotTime;
      const bExpired = bTime < currentSnapshotTime;

      if (!aExpired && bExpired) return -1;
      if (aExpired && !bExpired) return 1;

      if (!aExpired && !bExpired) {
        return (aTime - bTime) * factor;
      }
      return (bTime - aTime) * factor;
    });
  }, [
    missionsList,
    statusFilter,
    deferredSearchQuery,
    sortField,
    sortDirection,
    currentSnapshotTime,
    lateSubmissionGraceDays,
  ]);

  // 3. Phân trang
  const totalItems = filteredMissions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedMissions = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredMissions.slice(startIndex, startIndex + pageSize);
  }, [filteredMissions, safePage, pageSize]);

  return useMemo(
    () => ({
      currentSnapshotTime,
      ...kpiStats,
      statusFilter,
      setStatusFilter,
      searchQuery,
      setSearchQuery,
      viewMode,
      setViewMode,
      sortField,
      sortDirection,
      handleSortToggle,
      handleResetFilter,
      filteredMissions,
      paginatedMissions,
      currentPage: safePage,
      setCurrentPage,
      pageSize,
      setPageSize,
      totalPages,
      totalItems,
    }),
    [
      currentSnapshotTime,
      kpiStats,
      statusFilter,
      setStatusFilter,
      searchQuery,
      setSearchQuery,
      viewMode,
      sortField,
      sortDirection,
      handleSortToggle,
      handleResetFilter,
      filteredMissions,
      paginatedMissions,
      safePage,
      pageSize,
      setPageSize,
      totalPages,
      totalItems,
    ]
  );
}
