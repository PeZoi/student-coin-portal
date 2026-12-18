"use client";

import { useCallback, useMemo } from "react";
import { UserRole } from "@/constants/auth";
import { normalizeText } from "@/lib/utils";
import { useUserStore } from "@/stores/useUserStore";
import { TeacherLeaderboardApiPayload } from "../types";
import { useLeaderboardFilters } from "./useLeaderboardFilters";
import { useLeaderboardMutations } from "./useLeaderboardMutations";
import { useLeaderboardQuery } from "./useLeaderboardQuery";

interface UseTeacherLeaderboardProps {
  initialData?: TeacherLeaderboardApiPayload;
  initialClassId?: string;
  initialUserRole?: string;
}

/**
 * Root Orchestrator Hook: Điều phối 3 Micro-Hooks (Filters + Query + Mutations) cho trang Bảng xếp hạng
 * - Tránh Hydration Flicker nhờ `initialUserRole` từ Server Component
 * - Tìm kiếm tiếng Việt không dấu với `normalizeText` + `useDeferredValue`
 * - Memoize toàn bộ Context Value để chống cascade re-render xuống các component con `React.memo`
 */
export function useTeacherLeaderboard({
  initialData,
  initialClassId,
  initialUserRole,
}: UseTeacherLeaderboardProps = {}) {
  const storeRole = useUserStore((state) => state.student?.role);
  const currentRole = storeRole ?? initialUserRole;
  const canCloseLeaderboard =
    currentRole === UserRole.ADMIN || currentRole === UserRole.SUPER_TEACHER;

  const defaultMonthKey = initialData?.monthKey ?? "";
  const filters = useLeaderboardFilters(defaultMonthKey);

  const query = useLeaderboardQuery({
    initialData,
    initialClassId,
    selectedMonthKey: filters.selectedMonthKey,
  });

  const { setIsCloseModalOpen } = filters;
  const handleCloseModalSuccess = useCallback(() => {
    setIsCloseModalOpen(false);
  }, [setIsCloseModalOpen]);

  const mutations = useLeaderboardMutations({
    activeClassId: query.activeClassId,
    selectedMonthKey: filters.selectedMonthKey,
    payloadMonth: query.payload?.month,
    payloadYear: query.payload?.year,
    revalidateBoard: query.revalidateBoard,
    onCloseModalSuccess: handleCloseModalSuccess,
  });

  const monthOptions = useMemo(
    () =>
      query.availableMonths.map((opt) => ({
        value: opt.monthKey,
        label: opt.label,
      })),
    [query.availableMonths]
  );

  const normalizedSearch = useMemo(
    () => normalizeText(filters.deferredSearchQuery),
    [filters.deferredSearchQuery]
  );

  const filteredTopCoinsBoard = useMemo(() => {
    if (!normalizedSearch) return query.computed.topCoinsBoard;
    return query.computed.topCoinsBoard.filter(
      (item) =>
        normalizeText(item.fullName).includes(normalizedSearch) ||
        normalizeText(item.className).includes(normalizedSearch)
    );
  }, [query.computed.topCoinsBoard, normalizedSearch]);

  const filteredProgressLeadersBoard = useMemo(() => {
    if (!normalizedSearch) return query.computed.progressLeadersBoard;
    return query.computed.progressLeadersBoard.filter(
      (item) =>
        normalizeText(item.fullName).includes(normalizedSearch) ||
        normalizeText(item.className).includes(normalizedSearch)
    );
  }, [query.computed.progressLeadersBoard, normalizedSearch]);

  const filteredProgressRisersBoard = useMemo(() => {
    if (!normalizedSearch) return query.computed.progressRisersBoard;
    return query.computed.progressRisersBoard.filter(
      (item) =>
        normalizeText(item.fullName).includes(normalizedSearch) ||
        normalizeText(item.className).includes(normalizedSearch)
    );
  }, [query.computed.progressRisersBoard, normalizedSearch]);

  const isProgressBoardLocked =
    !query.isBoardLoading &&
    !query.computed.hasPreviousMonthData &&
    filters.activeBoard !== "top_coins";

  return useMemo(
    () => ({
      selectedMonthKey: filters.selectedMonthKey,
      setSelectedMonthKey: filters.setSelectedMonthKey,
      activeBoard: filters.activeBoard,
      setActiveBoard: filters.setActiveBoard,
      searchQuery: filters.searchQuery,
      setSearchQuery: filters.setSearchQuery,
      deferredSearchQuery: filters.deferredSearchQuery,
      isFormulaModalOpen: filters.isFormulaModalOpen,
      setIsFormulaModalOpen: filters.setIsFormulaModalOpen,
      isCloseModalOpen: filters.isCloseModalOpen,
      setIsCloseModalOpen: filters.setIsCloseModalOpen,
      activeClassId: query.activeClassId,
      activeClassName: query.activeClassName,
      payload: query.payload,
      computed: query.computed,
      availableMonths: query.availableMonths,
      currentMonthLabel: query.currentMonthLabel,
      isCurrentMonth: query.isCurrentMonth,
      isClosed: query.isClosed,
      closedAt: query.closedAt,
      isBoardLoading: query.isBoardLoading,
      isRefreshing: query.isRefreshing,
      isError: query.isError,
      handleRefresh: query.handleRefresh,
      revalidateBoard: query.revalidateBoard,
      canCloseLeaderboard,
      isClosingLeaderboard: mutations.isClosingLeaderboard,
      handleCloseLeaderboard: mutations.handleCloseLeaderboard,
      monthOptions,
      filteredTopCoinsBoard,
      filteredProgressLeadersBoard,
      filteredProgressRisersBoard,
      isProgressBoardLocked,
    }),
    [
      filters.selectedMonthKey,
      filters.setSelectedMonthKey,
      filters.activeBoard,
      filters.setActiveBoard,
      filters.searchQuery,
      filters.setSearchQuery,
      filters.deferredSearchQuery,
      filters.isFormulaModalOpen,
      filters.setIsFormulaModalOpen,
      filters.isCloseModalOpen,
      filters.setIsCloseModalOpen,
      query.activeClassId,
      query.activeClassName,
      query.payload,
      query.computed,
      query.availableMonths,
      query.currentMonthLabel,
      query.isCurrentMonth,
      query.isClosed,
      query.closedAt,
      query.isBoardLoading,
      query.isRefreshing,
      query.isError,
      query.handleRefresh,
      query.revalidateBoard,
      canCloseLeaderboard,
      mutations.isClosingLeaderboard,
      mutations.handleCloseLeaderboard,
      monthOptions,
      filteredTopCoinsBoard,
      filteredProgressLeadersBoard,
      filteredProgressRisersBoard,
      isProgressBoardLocked,
    ]
  );
}

export type UseTeacherLeaderboardReturn = ReturnType<
  typeof useTeacherLeaderboard
>;
