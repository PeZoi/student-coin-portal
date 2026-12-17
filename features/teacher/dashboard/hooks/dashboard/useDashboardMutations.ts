"use client";

import { useState, useCallback, useMemo } from "react";
import { KeyedMutator, mutate as globalMutate } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import {
  ExchangeChoiceType,
  ExchangeChoiceTypeValue,
  getExchangeChoiceTypeLabel,
} from "@/constants/rewards";
import { rewardService } from "@/features/teacher/reward-management/services/rewardService";
import { DEFAULT_DASHBOARD_REJECT_REASON } from "../../constants";
import { TeacherDashboardPayload } from "../../types";

export interface DashboardRewardActionTarget {
  id: string;
  student_name: string;
  choice_type: ExchangeChoiceTypeValue;
  coins_to_exchange: number;
}

export interface UseDashboardMutationsParams {
  mutate: KeyedMutator<TeacherDashboardPayload>;
}

function removePendingRewardOptimistically(
  prev: TeacherDashboardPayload | undefined,
  rewardId: string
): TeacherDashboardPayload | undefined {
  if (!prev) return prev;
  return {
    ...prev,
    kpis: {
      ...prev.kpis,
      pending_rewards_count: Math.max(0, prev.kpis.pending_rewards_count - 1),
    },
    pendingRewards: prev.pendingRewards.filter((r) => r.id !== rewardId),
  };
}

/**
 * Micro-Hook 2: Chuyên trách tương tác API (Duyệt/Từ chối quà), Optimistic UI & Đồng bộ Cache
 * - Sử dụng functional updater của SWR (không phụ thuộc `dashboard` trong dependency array)
 * - Không giữ state Modal trong Context chung để tránh re-render 5 widget khác
 */
export function useDashboardMutations({ mutate }: UseDashboardMutationsParams) {
  const [isProcessingReward, setIsProcessingReward] = useState(false);

  const revalidateRelatedCaches = useCallback(() => {
    void invalidateSwrKeys(globalMutate, [
      matchKeyPrefix(CACHE_KEYS.SIDEBAR.TEACHER_BADGES_PREFIX),
      matchKeyPrefix(CACHE_KEYS.REWARDS.LIST_PREFIX),
      matchKeyPrefix(CACHE_KEYS.ROSTER.STUDENTS_PREFIX),
      CACHE_KEYS.STUDENTS.MANAGE_ALL,
      matchKeyPrefix(CACHE_KEYS.ROSTER.EXCHANGE_REQUESTS_PREFIX),
      matchKeyPrefix(CACHE_KEYS.STUDENTS.TRANSACTIONS_PREFIX),
      CACHE_KEYS.WHEEL.STUDENT_DATA,
    ]);
  }, []);

  const executeRewardMutation = useCallback(
    async (
      target: DashboardRewardActionTarget,
      apiCall: () => Promise<unknown>,
      onSuccessToast: () => void,
      errorPrefix: string
    ): Promise<boolean> => {
      if (isProcessingReward) return false;

      try {
        setIsProcessingReward(true);

        // Optimistic UI: xóa khỏi danh sách chờ duyệt và giảm KPI tức thì
        void mutate(
          (prev) => removePendingRewardOptimistically(prev, target.id),
          { revalidate: false }
        );

        await apiCall();
        onSuccessToast();

        await mutate();
        revalidateRelatedCaches();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(`${errorPrefix}: ${error.message}`);
        await mutate();
        return false;
      } finally {
        setIsProcessingReward(false);
      }
    },
    [isProcessingReward, mutate, revalidateRelatedCaches]
  );

  const handleHandoverReward = useCallback(
    (target: DashboardRewardActionTarget) => {
      const choiceLabel = getExchangeChoiceTypeLabel(
        target.choice_type
      ).toLowerCase();

      return executeRewardMutation(
        target,
        () => rewardService.approveReward(target.id),
        () =>
          toast.success(
            `Đã duyệt yêu cầu ${choiceLabel} của học sinh ${target.student_name}!`
          ),
        "Lỗi duyệt quà"
      );
    },
    [executeRewardMutation]
  );

  const handleRejectReward = useCallback(
    (
      target: DashboardRewardActionTarget,
      reason = DEFAULT_DASHBOARD_REJECT_REASON
    ) => {
      const isSpinGift = target.choice_type === ExchangeChoiceType.SPIN_GIFT;

      return executeRewardMutation(
        target,
        () => rewardService.rejectReward(target.id, reason),
        () =>
          toast.info(
            isSpinGift
              ? `Đã từ chối yêu cầu của ${target.student_name} và hoàn lại 1 Hộp quà (Spin).`
              : `Đã từ chối yêu cầu của ${target.student_name} và hoàn lại ${target.coins_to_exchange.toLocaleString("vi-VN")} xu vào Heo Đất.`
          ),
        "Lỗi từ chối yêu cầu"
      );
    },
    [executeRewardMutation]
  );

  const handleCopyParentPhone = useCallback(
    async (studentName: string, phone: string) => {
      try {
        await navigator.clipboard.writeText(phone);
        toast.success(`Đã sao chép SĐT phụ huynh em ${studentName}: ${phone}`);
      } catch {
        toast.error(
          `Không thể sao chép tự động. SĐT phụ huynh em ${studentName}: ${phone}`
        );
      }
    },
    []
  );

  return useMemo(
    () => ({
      isProcessingReward,
      handleHandoverReward,
      handleRejectReward,
      handleCopyParentPhone,
    }),
    [
      isProcessingReward,
      handleHandoverReward,
      handleRejectReward,
      handleCopyParentPhone,
    ]
  );
}
