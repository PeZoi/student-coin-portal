"use client";

import { useMemo, useCallback, useState } from "react";
import { toast } from "sonner";
import { useTableSelection } from "@/hooks/useTableSelection";
import { ExchangeRequestStatus } from "@/constants/rewards";
import {
  ExchangeExportStatus,
  ExchangeExportSource,
  TeacherExchangeRequestItem,
} from "../types";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";

export interface UseRewardSelectionProps {
  requests: TeacherExchangeRequestItem[];
  paginatedRequests: TeacherExchangeRequestItem[];
  sortedRequests: TeacherExchangeRequestItem[];
  activeClassId: string | null;
  selectedMonth: number | "all";
  selectedYear: number | "all";
  onBatchApprove: (
    selectedIds: string[],
    onClearSelection?: () => void
  ) => Promise<void>;
  onCloseExportModal?: () => void;
}

export interface ConfirmExportExcelParams {
  statuses: ExchangeExportStatus[];
  isAllSelected: boolean;
  source: ExchangeExportSource;
  customFileName?: string;
}

/**
 * Micro-hook chuyên trách: Quản lý chọn dòng (Table Row Selection), Duyệt hàng loạt và Xuất Excel
 * - Dynamic import `rewardExcelService` để cắt ~600KB xlsx-js-style khỏi initial bundle
 * - Hỗ trợ xuất theo dữ liệu đang lọc trong bảng hoặc các dòng đã chọn, kèm tùy biến chế độ & tên file
 */
export function useRewardSelection({
  requests,
  paginatedRequests,
  sortedRequests,
  activeClassId,
  selectedMonth,
  selectedYear,
  onBatchApprove,
  onCloseExportModal,
}: UseRewardSelectionProps) {
  const selection = useTableSelection<string>();
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const allVisibleIds = useMemo(
    () => paginatedRequests.map((r) => r.id),
    [paginatedRequests]
  );

  // Gom selectedRequests, selectedPendingIds, selectedCompletedIds & selectedTotalVnd trong 1 vòng lặp
  const {
    selectedRequests,
    selectedPendingIds,
    selectedCompletedIds,
    selectedTotalVnd,
  } = useMemo(() => {
    if (selection.selectedIds.length === 0) {
      return {
        selectedRequests: [] as TeacherExchangeRequestItem[],
        selectedPendingIds: [] as string[],
        selectedCompletedIds: [] as string[],
        selectedTotalVnd: 0,
      };
    }

    const selectedSet = new Set(selection.selectedIds);
    const matchedRows: TeacherExchangeRequestItem[] = [];
    const pendingIds: string[] = [];
    const completedIds: string[] = [];
    let totalVnd = 0;

    for (const r of requests) {
      if (!selectedSet.has(r.id)) continue;
      matchedRows.push(r);
      totalVnd += r.amount_vnd || 0;
      if (r.status === ExchangeRequestStatus.PENDING) {
        pendingIds.push(r.id);
      } else if (r.status === ExchangeRequestStatus.COMPLETED) {
        completedIds.push(r.id);
      }
    }

    return {
      selectedRequests: matchedRows,
      selectedPendingIds: pendingIds,
      selectedCompletedIds: completedIds,
      selectedTotalVnd: totalVnd,
    };
  }, [requests, selection.selectedIds]);

  const handleBatchApproveSelected = useCallback(async () => {
    if (selectedPendingIds.length === 0) {
      toast.info(
        "Các yêu cầu bạn chọn đều đã được duyệt hoặc từ chối trước đó."
      );
      return;
    }
    await onBatchApprove(selectedPendingIds, selection.handleClearSelection);
  }, [selectedPendingIds, selection.handleClearSelection, onBatchApprove]);

  // Dynamic import thư viện Excel nặng (~600KB) chỉ khi giáo viên xác nhận xuất file
  const handleConfirmExportExcel = useCallback(
    async ({
      statuses,
      isAllSelected,
      source,
      customFileName,
    }: ConfirmExportExcelParams) => {
      const sourceList =
        source === "selected" ? selectedRequests : sortedRequests;

      if (sourceList.length === 0) {
        toast.info("Không có dữ liệu phù hợp trong bảng để xuất Excel.");
        return;
      }

      try {
        setIsExportingExcel(true);
        const currentClass = useTeacherWorkspaceStore
          .getState()
          .classes.find((c) => c.id === activeClassId);

        const { rewardExcelService } = await import(
          "../services/rewardExcelService"
        );

        const { exportedCount, fileName } =
          rewardExcelService.exportRewardsToExcel(sourceList, {
            className: currentClass?.class_name,
            month: selectedMonth,
            year: selectedYear,
            statuses,
            isAllSelected,
            customFileName,
          });

        onCloseExportModal?.();
        toast.success(
          `Đã xuất ${exportedCount} yêu cầu đổi quà sang file "${fileName}"!`
        );
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(`Lỗi xuất Excel: ${error.message}`);
      } finally {
        setIsExportingExcel(false);
      }
    },
    [
      selectedRequests,
      sortedRequests,
      activeClassId,
      selectedMonth,
      selectedYear,
      onCloseExportModal,
    ]
  );

  return useMemo(
    () => ({
      selection,
      allVisibleIds,
      selectedRequests,
      selectedPendingIds,
      selectedCompletedIds,
      selectedTotalVnd,
      isExportingExcel,
      handleBatchApproveSelected,
      handleConfirmExportExcel,
    }),
    [
      selection,
      allVisibleIds,
      selectedRequests,
      selectedPendingIds,
      selectedCompletedIds,
      selectedTotalVnd,
      isExportingExcel,
      handleBatchApproveSelected,
      handleConfirmExportExcel,
    ]
  );
}
