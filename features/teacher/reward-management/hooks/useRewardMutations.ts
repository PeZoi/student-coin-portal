"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { KeyedMutator, mutate as globalMutate } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import { TeacherExchangeRequestItem } from "../types";
import { rewardService } from "../services/rewardService";
import {
  ExchangeRequestStatus,
  ExchangeChoiceType,
  getExchangeChoiceTypeLabel,
} from "@/constants/rewards";

export interface UseRewardMutationsProps {
  requests: TeacherExchangeRequestItem[];
  mutate: KeyedMutator<TeacherExchangeRequestItem[]>;
  onCloseRejectModal?: () => void;
  onCloseDetailModal?: () => void;
  selectedRequestId?: string | null;
}

/**
 * Micro-hook chuyên trách: Tương tác API, Patch trực tiếp SWR Cache, Optimistic UI & Toast Notification
 * - Dùng latestRequestsRef + functional updater (fix triệt để lỗi SWR fallbackData click lần đầu `prev === undefined`)
 * - Patch thẳng `processed_at` & `processor_name` từ response RPC -> KHÔNG refetch thừa sau khi duyệt/từ chối
 * - Quản lý `processingIds` theo từng ID để chống double-click cục bộ mà không khóa cả bảng
 */
export function useRewardMutations({
  requests,
  mutate,
  onCloseRejectModal,
  onCloseDetailModal,
  selectedRequestId,
}: UseRewardMutationsProps) {
  const [processingIds, setProcessingIds] = useState<Set<string>>(
    () => new Set()
  );

  // Đồng bộ dữ liệu mới nhất qua useEffect (tuân thủ react-hooks/refs của React 19)
  const latestRequestsRef = useRef<TeacherExchangeRequestItem[]>(requests);
  const selectedRequestIdRef = useRef<string | null | undefined>(
    selectedRequestId
  );

  useEffect(() => {
    latestRequestsRef.current = requests;
  }, [requests]);

  useEffect(() => {
    selectedRequestIdRef.current = selectedRequestId;
  }, [selectedRequestId]);

  const startProcessing = useCallback((ids: string[]) => {
    setProcessingIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.add(id);
      return next;
    });
  }, []);

  const stopProcessing = useCallback((ids: string[]) => {
    setProcessingIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.delete(id);
      return next;
    });
  }, []);

  // Revalidate có chọn lọc các cache liên quan trên cổng Giáo viên (loại bỏ key cổng Học sinh)
  const revalidateRelatedCaches = useCallback(
    (includeCoinBalances: boolean) => {
      const matchers = [
        matchKeyPrefix(CACHE_KEYS.SIDEBAR.TEACHER_BADGES_PREFIX),
        matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
        matchKeyPrefix(CACHE_KEYS.ROSTER.EXCHANGE_REQUESTS_PREFIX),
        ...(includeCoinBalances
          ? [
              matchKeyPrefix(CACHE_KEYS.ROSTER.STUDENTS_PREFIX),
              CACHE_KEYS.STUDENTS.MANAGE_ALL,
              matchKeyPrefix(CACHE_KEYS.STUDENTS.TRANSACTIONS_PREFIX),
            ]
          : []),
      ];
      void invalidateSwrKeys(globalMutate, matchers);
    },
    []
  );

  // 1. Duyệt yêu cầu đổi quà trực tiếp (UX 1-Click, 0 request refetch thừa)
  const handleApproveAndDeliver = useCallback(
    async (req: TeacherExchangeRequestItem) => {
      if (processingIds.has(req.id)) return;

      const snapshot = latestRequestsRef.current;
      try {
        startProcessing([req.id]);

        void mutate(
          (prev) => {
            const base = prev ?? latestRequestsRef.current;
            return base.map((item) =>
              item.id === req.id
                ? {
                    ...item,
                    status: ExchangeRequestStatus.COMPLETED,
                    processed_at: new Date().toISOString(),
                  }
                : item
            );
          },
          { revalidate: false }
        );

        const result = await rewardService.approveReward(req.id);

        void mutate(
          (prev) => {
            const base = prev ?? latestRequestsRef.current;
            return base.map((item) =>
              item.id === req.id
                ? {
                    ...item,
                    status: ExchangeRequestStatus.COMPLETED,
                    processed_at: result.processed_at,
                    processor_name: result.processor_name,
                  }
                : item
            );
          },
          { revalidate: false }
        );

        const choiceLabel = getExchangeChoiceTypeLabel(
          req.choice_type
        ).toLowerCase();
        toast.success(
          `Đã duyệt thành công yêu cầu ${choiceLabel} của học sinh ${req.student_name}!`
        );

        revalidateRelatedCaches(false);
      } catch (err: unknown) {
        void mutate(snapshot, { revalidate: false });
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(`Lỗi duyệt quà: ${error.message}`);
      } finally {
        stopProcessing([req.id]);
      }
    },
    [
      processingIds,
      startProcessing,
      stopProcessing,
      mutate,
      revalidateRelatedCaches,
    ]
  );

  // 2. Từ chối yêu cầu & Hoàn xu / hộp quà (0 request refetch thừa)
  const handleConfirmReject = useCallback(
    async (req: TeacherExchangeRequestItem, reason: string) => {
      if (processingIds.has(req.id)) return;

      const snapshot = latestRequestsRef.current;
      try {
        startProcessing([req.id]);

        void mutate(
          (prev) => {
            const base = prev ?? latestRequestsRef.current;
            return base.map((item) =>
              item.id === req.id
                ? {
                    ...item,
                    status: ExchangeRequestStatus.REJECTED,
                    rejection_reason: reason,
                    processed_at: new Date().toISOString(),
                  }
                : item
            );
          },
          { revalidate: false }
        );

        const result = await rewardService.rejectReward(req.id, reason);

        void mutate(
          (prev) => {
            const base = prev ?? latestRequestsRef.current;
            return base.map((item) =>
              item.id === req.id
                ? {
                    ...item,
                    status: ExchangeRequestStatus.REJECTED,
                    rejection_reason: reason,
                    processed_at: result.processed_at,
                    processor_name: result.processor_name,
                  }
                : item
            );
          },
          { revalidate: false }
        );

        const isSpinGift = req.choice_type === ExchangeChoiceType.SPIN_GIFT;
        toast.info(
          isSpinGift
            ? `Đã từ chối yêu cầu của học sinh ${req.student_name} và hoàn lại 1 lượt mở Hộp quà (Spin).`
            : `Đã từ chối yêu cầu của học sinh ${req.student_name} và hoàn lại ${req.coins_to_exchange.toLocaleString(
                "vi-VN"
              )} xu vào Heo Đất.`
        );

        onCloseRejectModal?.();
        if (selectedRequestIdRef.current === req.id) {
          onCloseDetailModal?.();
        }

        revalidateRelatedCaches(true);
      } catch (err: unknown) {
        void mutate(snapshot, { revalidate: false });
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(`Lỗi từ chối yêu cầu: ${error.message}`);
      } finally {
        stopProcessing([req.id]);
      }
    },
    [
      processingIds,
      startProcessing,
      stopProcessing,
      mutate,
      onCloseRejectModal,
      onCloseDetailModal,
      revalidateRelatedCaches,
    ]
  );

  // 3. Duyệt hàng loạt yêu cầu (Batch Approve, sửa triệt để bug hiển thị 0 yêu cầu)
  const handleBatchApprove = useCallback(
    async (selectedIds: string[], onClearSelection?: () => void) => {
      if (!selectedIds || selectedIds.length === 0) return;

      const idsToProcess = selectedIds.filter((id) => !processingIds.has(id));
      if (idsToProcess.length === 0) return;

      const snapshot = latestRequestsRef.current;
      const optimisticIdSet = new Set(idsToProcess);

      try {
        startProcessing(idsToProcess);

        void mutate(
          (prev) => {
            const base = prev ?? latestRequestsRef.current;
            return base.map((item) =>
              optimisticIdSet.has(item.id)
                ? {
                    ...item,
                    status: ExchangeRequestStatus.COMPLETED,
                    processed_at: new Date().toISOString(),
                  }
                : item
            );
          },
          { revalidate: false }
        );

        const result = await rewardService.batchApproveRewards(idsToProcess);
        const approvedSet = new Set(result.approved_ids);

        // Khôi phục những dòng không được duyệt nếu server bỏ qua & patch chính xác dòng đã duyệt
        void mutate(
          (prev) => {
            const base = prev ?? latestRequestsRef.current;
            const snapshotMap = new Map(snapshot.map((s) => [s.id, s]));
            return base.map((item) => {
              if (approvedSet.has(item.id)) {
                return {
                  ...item,
                  status: ExchangeRequestStatus.COMPLETED,
                  processed_at: result.processed_at,
                  processor_name: result.processor_name,
                };
              }
              if (optimisticIdSet.has(item.id)) {
                return snapshotMap.get(item.id) ?? item;
              }
              return item;
            });
          },
          { revalidate: false }
        );

        toast.success(
          `Đã duyệt thành công ${result.approved_ids.length} yêu cầu đổi quà!`
        );

        onClearSelection?.();
        revalidateRelatedCaches(false);
      } catch (err: unknown) {
        void mutate(snapshot, { revalidate: false });
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(`Lỗi duyệt hàng loạt: ${error.message}`);
      } finally {
        stopProcessing(idsToProcess);
      }
    },
    [
      processingIds,
      startProcessing,
      stopProcessing,
      mutate,
      revalidateRelatedCaches,
    ]
  );

  // 4. Làm mới danh sách đổi thưởng thủ công
  const handleRefresh = useCallback(async () => {
    try {
      await mutate();
      revalidateRelatedCaches(false);
      toast.success("Đã đồng bộ danh sách đổi thưởng mới nhất!");
    } catch {
      toast.error("Không thể làm mới danh sách. Vui lòng thử lại.");
    }
  }, [mutate, revalidateRelatedCaches]);

  const isSubmittingAction = processingIds.size > 0;

  return useMemo(
    () => ({
      processingIds,
      isSubmittingAction,
      handleApproveAndDeliver,
      handleConfirmReject,
      handleBatchApprove,
      handleRefresh,
    }),
    [
      processingIds,
      isSubmittingAction,
      handleApproveAndDeliver,
      handleConfirmReject,
      handleBatchApprove,
      handleRefresh,
    ]
  );
}
