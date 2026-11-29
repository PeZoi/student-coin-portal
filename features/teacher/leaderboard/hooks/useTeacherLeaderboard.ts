"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { UserRole } from "@/constants/auth";
import { useUserStore } from "@/stores/useUserStore";
import { parseMonthKey } from "../constants";
import { leaderboardService } from "../services/leaderboardService";
import { TeacherLeaderboardApiPayload } from "../types";
import { useLeaderboardFilters } from "./useLeaderboardFilters";
import { useLeaderboardQuery } from "./useLeaderboardQuery";

interface UseTeacherLeaderboardProps {
  initialData?: TeacherLeaderboardApiPayload;
  initialClassId?: string;
}

/**
 * Root Orchestrator Hook: Điều phối 2 Micro-Hooks (Filters + Query) cho trang Bảng xếp hạng
 * - Tự động cập nhật dữ liệu khi giáo viên đổi lớp trên Header Workspace hoặc đổi tháng
 * - Quản lý luồng Chốt sổ & Trao thưởng xu cho Admin / Super Teacher
 */
export function useTeacherLeaderboard({
  initialData,
  initialClassId,
}: UseTeacherLeaderboardProps = {}) {
  const currentRole = useUserStore((state) => state.student?.role);
  const canCloseLeaderboard =
    currentRole === UserRole.ADMIN || currentRole === UserRole.SUPER_TEACHER;

  const defaultMonthKey = initialData?.monthKey ?? "";
  const filters = useLeaderboardFilters(defaultMonthKey);

  const query = useLeaderboardQuery({
    initialData,
    initialClassId,
    selectedMonthKey: filters.selectedMonthKey,
  });

  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [isClosingLeaderboard, setIsClosingLeaderboard] = useState(false);

  const handleCloseLeaderboard = useCallback(async () => {
    const parsedMonth = parseMonthKey(filters.selectedMonthKey);
    const month = parsedMonth?.month ?? query.payload?.month;
    const year = parsedMonth?.year ?? query.payload?.year;

    if (!month || !year) {
      toast.error("Không xác định được kỳ tháng cần chốt sổ.");
      return;
    }

    setIsClosingLeaderboard(true);
    try {
      const { message } = await leaderboardService.closeLeaderboard({
        classId: query.activeClassId || "all",
        month,
        year,
      });
      toast.success(message);
      setIsCloseModalOpen(false);
      await query.revalidateBoard();
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể chốt sổ bảng xếp hạng.");
    } finally {
      setIsClosingLeaderboard(false);
    }
  }, [filters.selectedMonthKey, query]);

  const monthOptions = useMemo(
    () =>
      query.availableMonths.map((opt) => ({
        value: opt.monthKey,
        label: opt.label,
      })),
    [query.availableMonths]
  );

  const normalizedSearch = filters.searchQuery.trim().toLowerCase();

  const filteredTopCoinsBoard = useMemo(() => {
    if (!normalizedSearch) return query.computed.topCoinsBoard;
    return query.computed.topCoinsBoard.filter((item) =>
      item.fullName.toLowerCase().includes(normalizedSearch)
    );
  }, [query.computed.topCoinsBoard, normalizedSearch]);

  const filteredProgressLeadersBoard = useMemo(() => {
    if (!normalizedSearch) return query.computed.progressLeadersBoard;
    return query.computed.progressLeadersBoard.filter((item) =>
      item.fullName.toLowerCase().includes(normalizedSearch)
    );
  }, [query.computed.progressLeadersBoard, normalizedSearch]);

  const filteredProgressRisersBoard = useMemo(() => {
    if (!normalizedSearch) return query.computed.progressRisersBoard;
    return query.computed.progressRisersBoard.filter((item) =>
      item.fullName.toLowerCase().includes(normalizedSearch)
    );
  }, [query.computed.progressRisersBoard, normalizedSearch]);

  const isProgressBoardLocked =
    !query.isBoardLoading &&
    !query.computed.hasPreviousMonthData &&
    filters.activeBoard !== "top_coins";

  return {
    ...filters,
    ...query,
    canCloseLeaderboard,
    isCloseModalOpen,
    setIsCloseModalOpen,
    isClosingLeaderboard,
    handleCloseLeaderboard,
    monthOptions,
    filteredTopCoinsBoard,
    filteredProgressLeadersBoard,
    filteredProgressRisersBoard,
    isProgressBoardLocked,
  };
}

export type UseTeacherLeaderboardReturn = ReturnType<
  typeof useTeacherLeaderboard
>;
