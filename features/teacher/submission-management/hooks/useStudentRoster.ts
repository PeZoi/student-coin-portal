"use client";

import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { toast } from "sonner";
import { normalizeText } from "@/lib/utils";
import { StudentRosterItem, SubmissionStatusFilter } from "../types";

interface UseStudentRosterParams {
  studentRoster: StudentRosterItem[];
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
}

/**
 * Micro-Hook chuyên trách trạng thái lọc, tìm kiếm mượt (`useDeferredValue`),
 * đếm tab không lặp thừa và đóng/mở các Modal xác nhận hàng loạt trên Student Roster
 */
export function useStudentRoster({
  studentRoster,
  pendingCount,
  approvedCount,
  rejectedCount,
}: UseStudentRosterParams) {
  const [statusFilter, setStatusFilter] =
    useState<SubmissionStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [isBatchAiModalOpen, setIsBatchAiModalOpen] = useState(false);

  const counts = useMemo(() => {
    const unsubmitted = Math.max(
      0,
      studentRoster.length - pendingCount - approvedCount - rejectedCount
    );
    return {
      all: studentRoster.length,
      pending: pendingCount,
      approved: approvedCount,
      rejected: rejectedCount,
      unsubmitted,
    };
  }, [studentRoster.length, pendingCount, approvedCount, rejectedCount]);

  const filteredRoster = useMemo(() => {
    const query = normalizeText(deferredSearchQuery);
    return studentRoster.filter((s) => {
      if (statusFilter !== "all" && s.approval_status !== statusFilter) {
        return false;
      }
      if (query) {
        const matchName = normalizeText(s.student_name).includes(query);
        const matchPhone = (s.student_phone ?? "").includes(query);
        if (!matchName && !matchPhone) return false;
      }
      return true;
    });
  }, [studentRoster, statusFilter, deferredSearchQuery]);

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setStatusFilter("all");
  }, []);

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

  return {
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    counts,
    filteredRoster,
    isBatchModalOpen,
    setIsBatchModalOpen,
    isBatchAiModalOpen,
    setIsBatchAiModalOpen,
    handleResetFilters,
    handleCopyParentPhone,
  };
}
