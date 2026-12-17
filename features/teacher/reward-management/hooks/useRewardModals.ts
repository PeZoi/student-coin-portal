"use client";

import { useState, useCallback, useMemo } from "react";
import {
  ExchangeExportSource,
  TeacherExchangeRequestItem,
} from "../types";

export interface UseRewardModalsProps {
  requests: TeacherExchangeRequestItem[];
}

/**
 * Micro-hook chuyên trách: Quản lý trạng thái mở/đóng và dữ liệu live của các Modals Đổi thưởng
 * - Modal Chi tiết (Detail), Modal Từ chối (Reject) & Modal Cấu hình Xuất Excel (Export)
 * - Tuân thủ Quy tắc 12 AGENTS.md (Kiến trúc Micro-Hooks)
 */
export function useRewardModals({ requests }: UseRewardModalsProps) {
  // 1. Modal Chi tiết yêu cầu
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null
  );
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const selectedRequest = useMemo(() => {
    if (!selectedRequestId) return null;
    return requests.find((r) => r.id === selectedRequestId) ?? null;
  }, [requests, selectedRequestId]);

  const handleOpenDetail = useCallback((req: TeacherExchangeRequestItem) => {
    setSelectedRequestId(req.id);
    setIsDetailModalOpen(true);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setIsDetailModalOpen(false);
    setSelectedRequestId(null);
  }, []);

  // 2. Modal Từ chối yêu cầu
  const [rejectModalRequestId, setRejectModalRequestId] = useState<
    string | null
  >(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);

  const rejectModalRequest = useMemo(() => {
    if (!rejectModalRequestId) return null;
    return requests.find((r) => r.id === rejectModalRequestId) ?? null;
  }, [requests, rejectModalRequestId]);

  const handleOpenRejectModal = useCallback(
    (req: TeacherExchangeRequestItem) => {
      setRejectModalRequestId(req.id);
      setIsRejectModalOpen(true);
    },
    []
  );

  const handleCloseRejectModal = useCallback(() => {
    setIsRejectModalOpen(false);
    setRejectModalRequestId(null);
  }, []);

  // 3. Modal Cấu hình Xuất Excel (chọn phạm vi trạng thái & đổi tên file)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportSource, setExportSource] =
    useState<ExchangeExportSource>("table");
  const [exportModalKey, setExportModalKey] = useState(0);

  const handleOpenExportModal = useCallback(
    (source: ExchangeExportSource = "table") => {
      setExportSource(source);
      setExportModalKey((k) => k + 1);
      setIsExportModalOpen(true);
    },
    []
  );

  const handleCloseExportModal = useCallback(() => {
    setIsExportModalOpen(false);
  }, []);

  return useMemo(
    () => ({
      selectedRequestId,
      selectedRequest,
      isDetailModalOpen,
      handleOpenDetail,
      handleCloseDetail,
      rejectModalRequest,
      isRejectModalOpen,
      handleOpenRejectModal,
      handleCloseRejectModal,
      isExportModalOpen,
      exportSource,
      exportModalKey,
      handleOpenExportModal,
      handleCloseExportModal,
    }),
    [
      selectedRequestId,
      selectedRequest,
      isDetailModalOpen,
      handleOpenDetail,
      handleCloseDetail,
      rejectModalRequest,
      isRejectModalOpen,
      handleOpenRejectModal,
      handleCloseRejectModal,
      isExportModalOpen,
      exportSource,
      exportModalKey,
      handleOpenExportModal,
      handleCloseExportModal,
    ]
  );
}
