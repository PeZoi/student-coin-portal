"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import {
  DEFAULT_LEADERBOARD_CONFIG,
  DEFAULT_LEADERBOARD_CONFIG_PAYLOAD,
  formatLeaderboardCutoffTime,
} from "../constants";
import { leaderboardConfigSchema } from "../schemas/leaderboardConfigSchema";
import { leaderboardConfigService } from "../services/leaderboardConfigService";
import {
  BoardRewardTierForm,
  LeaderboardBoardKey,
  LeaderboardConfigFormState,
  LeaderboardConfigPayload,
} from "../types";

const MAX_BOARD_REWARD_COINS = 100_000;

function isBoardTierEqual(a: BoardRewardTierForm, b: BoardRewardTierForm): boolean {
  return (
    a.top1Coins === b.top1Coins &&
    a.top2Coins === b.top2Coins &&
    a.top3Coins === b.top3Coins
  );
}

function isLeaderboardConfigEqual(
  a: LeaderboardConfigFormState,
  b: LeaderboardConfigFormState
): boolean {
  return (
    a.cutoffDayMode === b.cutoffDayMode &&
    a.cutoffDay === b.cutoffDay &&
    a.cutoffTime === b.cutoffTime &&
    a.autoCloseEnabled === b.autoCloseEnabled &&
    isBoardTierEqual(a.boards.top_coins, b.boards.top_coins) &&
    isBoardTierEqual(a.boards.progress_leaders, b.boards.progress_leaders) &&
    isBoardTierEqual(a.boards.progress_risers, b.boards.progress_risers)
  );
}

function isTierOrderInvalid(tier: BoardRewardTierForm): boolean {
  return tier.top1Coins < tier.top2Coins || tier.top2Coins < tier.top3Coins;
}

export function useLeaderboardConfig(initialData?: LeaderboardConfigPayload) {
  const { mutate: globalMutate } = useSWRConfig();

  const { data, mutate } = useSWR<LeaderboardConfigPayload>(
    CACHE_KEYS.LEADERBOARD.CONFIG,
    () => leaderboardConfigService.getConfig(),
    {
      fallbackData: initialData ?? DEFAULT_LEADERBOARD_CONFIG_PAYLOAD,
      revalidateOnMount: initialData ? false : true,
      revalidateIfStale: !initialData,
      revalidateOnFocus: false,
    }
  );

  const serverPayload = data ?? initialData ?? DEFAULT_LEADERBOARD_CONFIG_PAYLOAD;

  // Dùng draftConfig ?? serverPayload.config để luôn đồng bộ khi SWR revalidate (không cần useEffect)
  const [draftConfig, setDraftConfig] =
    useState<LeaderboardConfigFormState | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const formState = draftConfig ?? serverPayload.config;

  const isDirty = useMemo(
    () => !isLeaderboardConfigEqual(formState, serverPayload.config),
    [formState, serverPayload.config]
  );

  const hasInvalidBoardOrder = useMemo(
    () =>
      isTierOrderInvalid(formState.boards.top_coins) ||
      isTierOrderInvalid(formState.boards.progress_leaders) ||
      isTierOrderInvalid(formState.boards.progress_risers),
    [formState.boards]
  );

  // Cảnh báo khi đóng tab nếu còn thay đổi chưa lưu
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const updateField = useCallback(
    <K extends keyof LeaderboardConfigFormState>(
      field: K,
      value: LeaderboardConfigFormState[K]
    ) => {
      setDraftConfig((prev) => ({
        ...(prev ?? serverPayload.config),
        [field]: value,
      }));
    },
    [serverPayload.config]
  );

  const updateBoardCoin = useCallback(
    (
      boardKey: LeaderboardBoardKey,
      rankField: keyof BoardRewardTierForm,
      coins: number
    ) => {
      const safeCoins = Number.isFinite(coins)
        ? Math.min(MAX_BOARD_REWARD_COINS, Math.max(0, Math.trunc(coins)))
        : 0;
      setDraftConfig((prev) => {
        const base = prev ?? serverPayload.config;
        return {
          ...base,
          boards: {
            ...base.boards,
            [boardKey]: {
              ...base.boards[boardKey],
              [rankField]: safeCoins,
            },
          },
        };
      });
    },
    [serverPayload.config]
  );

  const applyTopCoinsToAllBoards = useCallback(() => {
    setDraftConfig((prev) => {
      const base = prev ?? serverPayload.config;
      const source = base.boards.top_coins;
      return {
        ...base,
        boards: {
          top_coins: { ...source },
          progress_leaders: { ...source },
          progress_risers: { ...source },
        },
      };
    });
    toast.success("Đã áp dụng mức thưởng Bảng 1 cho cả 3 bảng xếp hạng.");
  }, [serverPayload.config]);

  const handleReset = useCallback(() => {
    setDraftConfig(null);
    toast.info("Đã khôi phục về cấu hình đã lưu.");
  }, []);

  const handleRestoreDefaults = useCallback(() => {
    setDraftConfig({
      ...DEFAULT_LEADERBOARD_CONFIG,
      boards: {
        top_coins: { ...DEFAULT_LEADERBOARD_CONFIG.boards.top_coins },
        progress_leaders: {
          ...DEFAULT_LEADERBOARD_CONFIG.boards.progress_leaders,
        },
        progress_risers: {
          ...DEFAULT_LEADERBOARD_CONFIG.boards.progress_risers,
        },
      },
    });
    toast.info("Đã nạp cấu hình mặc định. Nhấn \"Lưu cấu hình\" để áp dụng.");
  }, []);

  const handleSave = useCallback(async () => {
    const parsed = leaderboardConfigSchema.safeParse(formState);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      toast.error(
        firstIssue?.message || "Vui lòng kiểm tra lại thông tin cấu hình."
      );
      return;
    }

    setIsSaving(true);
    try {
      const updated = await leaderboardConfigService.updateConfig(parsed.data);
      await mutate(updated, { revalidate: false });
      setDraftConfig(null);
      void invalidateSwrKeys(globalMutate, [
        CACHE_KEYS.SYSTEM.CONFIG,
        matchKeyPrefix(CACHE_KEYS.LEADERBOARD.MONTHLY_PREFIX),
        matchKeyPrefix(CACHE_KEYS.LEADERBOARD.STUDENT_PREFIX),
      ]);
      toast.success("Đã lưu cấu hình Bảng xếp hạng thành công!");
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể lưu cấu hình bảng xếp hạng.");
    } finally {
      setIsSaving(false);
    }
  }, [formState, mutate, globalMutate]);

  const boardSubtotals = useMemo(() => {
    const sumTier = (tier: BoardRewardTierForm) =>
      tier.top1Coins + tier.top2Coins + tier.top3Coins;
    const top_coins = sumTier(formState.boards.top_coins);
    const progress_leaders = sumTier(formState.boards.progress_leaders);
    const progress_risers = sumTier(formState.boards.progress_risers);
    return {
      top_coins,
      progress_leaders,
      progress_risers,
      totalPerClass: top_coins + progress_leaders + progress_risers,
    };
  }, [formState.boards]);

  const isCurrentMonthClosed = Boolean(serverPayload.isCurrentMonthClosed);

  const nextCutoffPreview = useMemo(() => {
    const month = isCurrentMonthClosed
      ? (serverPayload.nextMonth ?? serverPayload.currentMonth ?? 1)
      : (serverPayload.currentMonth ?? 1);
    const year = isCurrentMonthClosed
      ? (serverPayload.nextYear ?? serverPayload.currentYear ?? 2026)
      : (serverPayload.currentYear ?? 2026);
    return formatLeaderboardCutoffTime(month, year, formState);
  }, [
    isCurrentMonthClosed,
    serverPayload.nextMonth,
    serverPayload.nextYear,
    serverPayload.currentMonth,
    serverPayload.currentYear,
    formState,
  ]);

  // Kiểm tra mốc giờ chốt sổ đã đi qua trong tháng hiện tại chưa (dùng thời gian server GMT+7)
  const isCutoffPassedInCurrentMonth = useMemo(() => {
    if (isCurrentMonthClosed || !formState.autoCloseEnabled) return false;
    const { currentYear, currentMonth, currentDay, currentHour, currentMinute } =
      serverPayload;
    if (
      !currentYear ||
      !currentMonth ||
      !currentDay ||
      currentHour === undefined ||
      currentMinute === undefined
    ) {
      return false;
    }

    const lastDay = new Date(currentYear, currentMonth, 0).getDate();
    const targetDay =
      formState.cutoffDayMode === "fixed_day"
        ? Math.min(Math.max(1, formState.cutoffDay), lastDay)
        : lastDay;

    const [hStr, mStr] = formState.cutoffTime.split(":");
    const targetHour = Number(hStr) || 23;
    const targetMinute = Number(mStr) || 59;

    if (currentDay > targetDay) return true;
    if (currentDay < targetDay) return false;
    if (currentHour > targetHour) return true;
    if (currentHour < targetHour) return false;
    return currentMinute >= targetMinute;
  }, [isCurrentMonthClosed, formState, serverPayload]);

  return {
    formState,
    updatedAt: serverPayload.updatedAt,
    isCurrentMonthClosed,
    isPartiallyClosed: Boolean(serverPayload.isPartiallyClosed),
    closedClassesCount: serverPayload.closedClassesCount ?? 0,
    totalActiveClassesCount: serverPayload.totalActiveClassesCount ?? 0,
    currentMonthLabel: serverPayload.currentMonthLabel ?? "",
    nextEffectiveMonthLabel: serverPayload.nextEffectiveMonthLabel ?? "",
    isCutoffPassedInCurrentMonth,
    hasInvalidBoardOrder,
    isDirty,
    isSaving,
    boardSubtotals,
    nextCutoffPreview,
    updateField,
    updateBoardCoin,
    applyTopCoinsToAllBoards,
    handleReset,
    handleRestoreDefaults,
    handleSave,
  };
}
