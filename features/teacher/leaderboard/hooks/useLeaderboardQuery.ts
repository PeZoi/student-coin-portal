"use client";

import { useCallback, useMemo } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { useSeedSwrCache } from "@/hooks/useSeedSwrCache";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import { EMPTY_COMPUTED_LEADERBOARD, parseMonthKey } from "../constants";
import { leaderboardService } from "../services/leaderboardService";
import {
  LeaderboardMonthOption,
  TeacherLeaderboardApiPayload,
} from "../types";

const EMPTY_MONTH_OPTIONS: LeaderboardMonthOption[] = [];

interface UseLeaderboardQueryProps {
  initialData?: TeacherLeaderboardApiPayload;
  initialClassId?: string;
  selectedMonthKey: string;
}

/**
 * Micro-Hook 2: Data Fetching 2 tầng (Server Component + SWR Cache)
 * - Tự động lắng nghe `selectedClassId` trên Header Workspace và fetch lại ngay khi đổi lớp
 * - Tự động suy diễn `activeClassName` thực tế để hiển thị trong Modal Chốt sổ và Sao chép vinh danh
 * - Tin tưởng 100% `initialData` khi khớp SSR (0 duplicate fetch)
 */
export function useLeaderboardQuery({
  initialData,
  initialClassId,
  selectedMonthKey,
}: UseLeaderboardQueryProps) {
  const selectedWorkspaceClassId = useTeacherWorkspaceStore(
    (state) => state.selectedClassId
  );
  const workspaceClasses = useTeacherWorkspaceStore((state) => state.classes);

  const activeClassId =
    selectedWorkspaceClassId ?? initialClassId ?? initialData?.classId ?? "all";

  const isMatchingInitial = Boolean(
    initialData &&
      activeClassId === (initialClassId ?? initialData.classId) &&
      selectedMonthKey === initialData.monthKey
  );

  const parsedMonth = parseMonthKey(selectedMonthKey);
  const swrKey = CACHE_KEYS.LEADERBOARD.MONTHLY(
    selectedMonthKey,
    activeClassId
  );

  useSeedSwrCache(swrKey, initialData, isMatchingInitial);

  const { data, error, isLoading, isValidating, mutate } = useSWR(
    swrKey,
    () =>
      leaderboardService.getLeaderboard({
        classId: activeClassId,
        month: parsedMonth?.month,
        year: parsedMonth?.year,
      }),
    {
      fallbackData: isMatchingInitial ? initialData : undefined,
      revalidateOnMount: !isMatchingInitial,
      revalidateIfStale: false,
      revalidateOnFocus: false,
      dedupingInterval: 20000,
    }
  );

  const payload = data ?? (isMatchingInitial ? initialData : undefined);
  const computed = payload?.computed ?? EMPTY_COMPUTED_LEADERBOARD;
  const availableMonths =
    payload?.availableMonths ??
    initialData?.availableMonths ??
    EMPTY_MONTH_OPTIONS;
  const currentMonthLabel =
    payload?.monthLabel ?? initialData?.monthLabel ?? "";
  const isClosed = Boolean(payload?.isClosed);
  const closedAt = payload?.closedAt ?? null;

  const currentMonthKey = availableMonths[0]?.monthKey ?? "";
  const isCurrentMonth =
    Boolean(currentMonthKey) && selectedMonthKey === currentMonthKey;

  const activeClassName = useMemo(() => {
    if (!activeClassId || activeClassId === "all") {
      return "Toàn bộ các lớp đang hoạt động";
    }
    const matched = workspaceClasses.find((c) => c.id === activeClassId);
    if (matched?.class_name) {
      return matched.class_name;
    }
    const firstStudentClass = computed.topCoinsBoard[0]?.className;
    return firstStudentClass || "Lớp đang chọn";
  }, [activeClassId, workspaceClasses, computed.topCoinsBoard]);

  const revalidateBoard = useCallback(async () => {
    await mutate();
  }, [mutate]);

  const handleRefresh = useCallback(async () => {
    try {
      await mutate();
      toast.success("Đã làm mới bảng xếp hạng!");
    } catch {
      toast.error("Không thể làm mới bảng xếp hạng. Vui lòng thử lại.");
    }
  }, [mutate]);

  return {
    activeClassId,
    activeClassName,
    payload,
    computed,
    availableMonths,
    currentMonthLabel,
    isCurrentMonth,
    isClosed,
    closedAt,
    isBoardLoading: isLoading && !payload,
    isRefreshing: isValidating,
    isError: Boolean(error),
    handleRefresh,
    revalidateBoard,
  };
}
