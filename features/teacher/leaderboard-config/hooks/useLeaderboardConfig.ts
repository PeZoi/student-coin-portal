"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR, { mutate as globalMutate } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import { getCurrentVietnamMonthYear } from "@/lib/date";
import {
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

export function useLeaderboardConfig(initialData?: LeaderboardConfigPayload) {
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

  const [formState, setFormState] = useState<LeaderboardConfigFormState>(
    () => serverPayload.config
  );
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = useMemo(
    () => JSON.stringify(formState) !== JSON.stringify(serverPayload.config),
    [formState, serverPayload.config]
  );

  const updateField = useCallback(
    <K extends keyof LeaderboardConfigFormState>(
      field: K,
      value: LeaderboardConfigFormState[K]
    ) => {
      setFormState((prev) => ({
        ...prev,
        [field]: value,
      }));
    },
    []
  );

  const updateBoardCoin = useCallback(
    (
      boardKey: LeaderboardBoardKey,
      rankField: keyof BoardRewardTierForm,
      coins: number
    ) => {
      const safeCoins = Number.isFinite(coins) ? Math.max(0, Math.trunc(coins)) : 0;
      setFormState((prev) => ({
        ...prev,
        boards: {
          ...prev.boards,
          [boardKey]: {
            ...prev.boards[boardKey],
            [rankField]: safeCoins,
          },
        },
      }));
    },
    []
  );

  const applyTopCoinsToAllBoards = useCallback(() => {
    setFormState((prev) => {
      const source = prev.boards.top_coins;
      return {
        ...prev,
        boards: {
          top_coins: { ...source },
          progress_leaders: { ...source },
          progress_risers: { ...source },
        },
      };
    });
    toast.success("Đã áp dụng mức thưởng Bảng 1 cho cả 3 bảng xếp hạng.");
  }, []);

  const handleReset = useCallback(() => {
    setFormState(serverPayload.config);
    toast.info("Đã khôi phục về cấu hình đã lưu.");
  }, [serverPayload.config]);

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
      setFormState(updated.config);
      // Làm mới cache cấu hình chung & bảng xếp hạng để các màn hình khác cập nhật ngay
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
  }, [formState, mutate]);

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

  const nextCutoffPreview = useMemo(() => {
    const { month, year } = getCurrentVietnamMonthYear();
    return formatLeaderboardCutoffTime(month, year, formState);
  }, [formState]);

  return {
    formState,
    updatedAt: serverPayload.updatedAt,
    isCurrentMonthClosed: Boolean(serverPayload.isCurrentMonthClosed),
    currentMonthLabel: serverPayload.currentMonthLabel ?? "",
    nextEffectiveMonthLabel: serverPayload.nextEffectiveMonthLabel ?? "",
    isDirty,
    isSaving,
    boardSubtotals,
    nextCutoffPreview,
    updateField,
    updateBoardCoin,
    applyTopCoinsToAllBoards,
    handleReset,
    handleSave,
  };
}
