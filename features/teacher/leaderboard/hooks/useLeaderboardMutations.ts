"use client";

import { useCallback, useState } from "react";
import { useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import { parseMonthKey } from "../constants";
import { leaderboardService } from "../services/leaderboardService";

interface UseLeaderboardMutationsProps {
  activeClassId: string;
  selectedMonthKey: string;
  payloadMonth?: number;
  payloadYear?: number;
  revalidateBoard: () => Promise<void>;
  onCloseModalSuccess: () => void;
}

/**
 * Micro-Hook 3: Quản lý thao tác Chốt sổ & Trao thưởng bảng xếp hạng
 * - Tự động đồng bộ cache liên trang (Leaderboard, Roster, Students, Dashboard) sau khi chốt sổ
 */
export function useLeaderboardMutations({
  activeClassId,
  selectedMonthKey,
  payloadMonth,
  payloadYear,
  revalidateBoard,
  onCloseModalSuccess,
}: UseLeaderboardMutationsProps) {
  const { mutate: globalMutate } = useSWRConfig();
  const [isClosingLeaderboard, setIsClosingLeaderboard] = useState(false);

  const handleCloseLeaderboard = useCallback(async () => {
    const parsedMonth = parseMonthKey(selectedMonthKey);
    const month = parsedMonth?.month ?? payloadMonth;
    const year = parsedMonth?.year ?? payloadYear;

    if (!month || !year) {
      toast.error("Không xác định được kỳ tháng cần chốt sổ.");
      return;
    }

    setIsClosingLeaderboard(true);
    try {
      const { message } = await leaderboardService.closeLeaderboard({
        classId: activeClassId || "all",
        month,
        year,
      });
      toast.success(message);
      onCloseModalSuccess();

      await revalidateBoard();

      // Đồng bộ lại các cache liên quan (số dư xu học sinh, sổ lớp, dashboard, BXH các lớp khác)
      void invalidateSwrKeys(globalMutate, [
        CACHE_KEYS.LEADERBOARD.CONFIG,
        matchKeyPrefix(CACHE_KEYS.LEADERBOARD.MONTHLY_PREFIX),
        matchKeyPrefix(CACHE_KEYS.LEADERBOARD.STUDENT_PREFIX),
        matchKeyPrefix(CACHE_KEYS.ROSTER.STUDENTS_PREFIX),
        CACHE_KEYS.STUDENTS.MANAGE_ALL,
        matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
      ]);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể chốt sổ bảng xếp hạng.");
    } finally {
      setIsClosingLeaderboard(false);
    }
  }, [
    selectedMonthKey,
    payloadMonth,
    payloadYear,
    activeClassId,
    onCloseModalSuccess,
    revalidateBoard,
    globalMutate,
  ]);

  return {
    isClosingLeaderboard,
    handleCloseLeaderboard,
  };
}
