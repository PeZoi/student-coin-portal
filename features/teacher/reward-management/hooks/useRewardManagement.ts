"use client";

import { useState, useCallback, useMemo } from "react";
import useSWR from "swr";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { useSeedSwrCache } from "@/hooks/useSeedSwrCache";
import { TeacherExchangeRequestItem } from "../types";
import { rewardService } from "../services/rewardService";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import { useRewardFilters } from "./useRewardFilters";
import { useRewardModals } from "./useRewardModals";
import { useRewardMutations } from "./useRewardMutations";
import { useRewardSelection } from "./useRewardSelection";

export interface UseRewardManagementProps {
  initialRequests?: TeacherExchangeRequestItem[];
  initialMonth?: number | "all";
  initialYear?: number | "all";
  initialClassId?: string;
}

/**
 * Root Orchestrator Hook: Quản lý toàn bộ tính năng Đổi quà & Trả thưởng Heo Đất
 * - Đóng vai trò "Nhạc trưởng" điều phối 4 Micro-Hooks: Filters, Modals, Mutations, Selection
 * - Bọc useMemo giá trị trả về -> tối ưu TeacherRewardsContext không gây re-render dây chuyền
 * - Tuân thủ Quy tắc 8, 9, 10 & 12 AGENTS.md
 */
export function useRewardManagement({
  initialRequests,
  initialMonth,
  initialYear,
  initialClassId,
}: UseRewardManagementProps = {}) {
  // 1. Cố định mốc thời gian hiện tại (không khởi tạo new Date() mới ở mỗi render)
  const [{ defaultMonth, defaultYear }] = useState(() => {
    const now = new Date();
    return {
      defaultMonth: now.getMonth() + 1,
      defaultYear: now.getFullYear(),
    };
  });

  const resolvedInitialYear = initialYear ?? defaultYear;
  const maxAllowedMonth =
    resolvedInitialYear === "all" || resolvedInitialYear === defaultYear
      ? defaultMonth
      : 12;
  const resolvedInitialMonth: number | "all" =
    initialMonth === "all"
      ? "all"
      : initialMonth !== undefined
        ? Math.min(maxAllowedMonth, Math.max(1, initialMonth))
        : maxAllowedMonth;

  // 2. Lấy lớp học đang chọn từ Header Workspace qua Zustand store
  const selectedWorkspaceClassId = useTeacherWorkspaceStore(
    (state) => state.selectedClassId
  );
  const activeClassId = selectedWorkspaceClassId ?? initialClassId ?? null;
  const showClassName = !activeClassId || activeClassId === "all";

  // 3. State kỳ chốt sổ (Month & Year)
  const [selectedMonth, setSelectedMonthState] =
    useState<number | "all">(resolvedInitialMonth);
  const [selectedYear, setSelectedYearState] =
    useState<number | "all">(resolvedInitialYear);

  // 4. SWR Data Fetching (Tầng 2 - Caching & Revalidation theo lớp và kỳ chốt sổ)
  const isMatchingInitial = Boolean(
    selectedMonth === resolvedInitialMonth &&
      selectedYear === resolvedInitialYear &&
      (!initialClassId || activeClassId === initialClassId)
  );

  const swrKey = CACHE_KEYS.REWARDS.LIST(
    activeClassId,
    selectedMonth,
    selectedYear
  );

  useSeedSwrCache(
    swrKey,
    initialRequests,
    Boolean(isMatchingInitial && initialRequests)
  );

  const {
    data: requests = isMatchingInitial && initialRequests ? initialRequests : [],
    mutate,
    isLoading,
    isValidating,
  } = useSWR<TeacherExchangeRequestItem[]>(
    swrKey,
    () =>
      rewardService.getRewards({
        month: selectedMonth === "all" ? undefined : selectedMonth,
        year: selectedYear === "all" ? undefined : selectedYear,
        class_id:
          activeClassId && activeClassId !== "all" ? activeClassId : undefined,
      }),
    {
      fallbackData: isMatchingInitial ? initialRequests : undefined,
      revalidateOnMount: !(isMatchingInitial && initialRequests),
      revalidateIfStale: false,
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      keepPreviousData: false,
    }
  );

  // 5. Micro-hook: Bộ lọc, Tìm kiếm, Sắp xếp, Phân trang và KPIs
  const filters = useRewardFilters({
    requests,
    selectedMonth,
    selectedYear,
  });

  // 6. Micro-hook: Quản lý đóng/mở & dữ liệu live của các Modals
  const modals = useRewardModals({ requests });

  // 7. Micro-hook: Tương tác API, Patch Local Cache, Optimistic UI & Toast
  const mutations = useRewardMutations({
    requests,
    mutate,
    onCloseRejectModal: modals.handleCloseRejectModal,
    onCloseDetailModal: modals.handleCloseDetail,
    selectedRequestId: modals.selectedRequestId,
  });

  // 8. Micro-hook: Chọn hàng loạt, Duyệt hàng loạt & Xuất Excel (Dynamic Import)
  const selectionActions = useRewardSelection({
    requests,
    paginatedRequests: filters.paginatedRequests,
    sortedRequests: filters.sortedRequests,
    activeClassId,
    selectedMonth,
    selectedYear,
    onBatchApprove: mutations.handleBatchApprove,
    onCloseExportModal: modals.handleCloseExportModal,
  });

  const { resetPage } = filters;
  const { handleClearSelection } = selectionActions.selection;

  // Tự động đưa về trang 1 & bỏ tick checkbox khi chuyển đổi lớp học (Quy tắc 8 AGENTS.md)
  const [prevClassId, setPrevClassId] = useState(activeClassId);
  if (prevClassId !== activeClassId) {
    setPrevClassId(activeClassId);
    resetPage();
    handleClearSelection();
  }

  const setSelectedMonth = useCallback(
    (m: number | "all") => {
      setSelectedMonthState(m);
      resetPage();
      handleClearSelection();
    },
    [resetPage, handleClearSelection]
  );

  const setSelectedYear = useCallback(
    (y: number | "all") => {
      setSelectedYearState(y);
      // Nếu chuyển về năm hiện tại mà tháng đang chọn lớn hơn tháng hiện tại -> tự kẹp về tháng hiện tại
      setSelectedMonthState((prev) => {
        if (y === defaultYear && typeof prev === "number" && prev > defaultMonth) {
          return defaultMonth;
        }
        return prev;
      });
      resetPage();
      handleClearSelection();
    },
    [defaultYear, defaultMonth, resetPage, handleClearSelection]
  );

  return useMemo(
    () => ({
      activeClassId,
      showClassName,
      defaultMonth,
      defaultYear,
      selectedMonth,
      setSelectedMonth,
      selectedYear,
      setSelectedYear,
      isLoading,
      isValidating,
      ...filters,
      ...modals,
      ...mutations,
      ...selectionActions,
    }),
    [
      activeClassId,
      showClassName,
      defaultMonth,
      defaultYear,
      selectedMonth,
      setSelectedMonth,
      selectedYear,
      setSelectedYear,
      isLoading,
      isValidating,
      filters,
      modals,
      mutations,
      selectionActions,
    ]
  );
}
