"use client";

import { useMemo } from "react";
import { TeacherDashboardPayload } from "../types";
import { useDashboardData } from "./dashboard/useDashboardData";
import { useDashboardMutations } from "./dashboard/useDashboardMutations";

export interface UseTeacherDashboardProps {
  initialData?: TeacherDashboardPayload;
  initialClassId?: string;
  initialHasError?: boolean;
}

/**
 * Root Orchestrator Hook cho trang Tổng quan Giáo viên (Teacher Dashboard)
 * - Đóng vai trò "Nhạc trưởng" điều phối 2 Micro-Hooks chia sẻ qua Context:
 *   + useDashboardData: SSR Hydration + SWR Cache tự động cập nhật khi đổi lớp trên Header
 *   + useDashboardMutations: Duyệt/từ chối quà thật qua API + Optimistic UI + Revalidate Sidebar
 * - Micro-Hook thứ 3 (`useDashboardRewardModal`) được cô lập tại `PendingRewardsWidget`
 *   để mở/đóng popup không gây re-render lên 5 widget còn lại trên Dashboard.
 * - Tuân thủ Quy tắc 9, Quy tắc 10 & Quy tắc 12 AGENTS.md (< 50 dòng).
 */
export function useTeacherDashboard({
  initialData,
  initialClassId,
  initialHasError = false,
}: UseTeacherDashboardProps = {}) {
  const dataState = useDashboardData({
    initialData,
    initialClassId,
    initialHasError,
  });

  const mutationState = useDashboardMutations({
    mutate: dataState.mutate,
  });

  return useMemo(
    () => ({
      ...dataState,
      ...mutationState,
    }),
    [dataState, mutationState]
  );
}
