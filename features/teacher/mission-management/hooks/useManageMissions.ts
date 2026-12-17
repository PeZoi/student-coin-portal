"use client";

import { useMemo } from "react";
import { useUserStore } from "@/stores/useUserStore";
import { UserRole } from "@/constants/auth";
import { useTableSelection } from "@/hooks/useTableSelection";
import { MISSION_DEFAULTS } from "../constants";
import { TeacherMissionItem, MissionAvailableClass } from "../types";
import { useMissionsData } from "./useMissionsData";
import { useMissionFilters } from "./useMissionFilters";
import { useMissionModals } from "./useMissionModals";
import { useMissionMutations } from "./useMissionMutations";

/**
 * Root Orchestrator Hook: Quản lý toàn bộ tính năng Giao bài tập (< 90 dòng)
 * - Gộp gọn 4 Micro-Hooks chuyên trách: Data, Filters, Modals, Mutations + Selection
 * - Memoize 100% object trả về để giữ Context ổn định, chống re-render dây chuyền (Quy tắc 10 & 12)
 */
export function useManageMissions(
  initialMissions?: TeacherMissionItem[],
  initialClasses?: MissionAvailableClass[],
  userRole?: string,
  initialClassId?: string,
  lateSubmissionGraceDays: number = MISSION_DEFAULTS.LATE_SUBMISSION_GRACE_DAYS,
  initialHasError: boolean = false
) {
  const userStoreRole = useUserStore((state) => state.student?.role);
  const currentRole = userRole || userStoreRole || UserRole.TEACHER;
  const isAdmin = currentRole === UserRole.ADMIN;

  // 1. Micro-Hook Data Fetching 2 tầng (SSR + SWR + keepPreviousData)
  const data = useMissionsData({
    initialMissions,
    initialClasses,
    initialClassId,
    initialHasError,
  });

  // 2. Chọn checkbox hàng loạt (Batch Selection)
  const selection = useTableSelection<string>();

  // 3. Micro-Hook Bộ lọc, Tìm kiếm, Sắp xếp, Phân trang & KPIs
  const filters = useMissionFilters({
    missionsList: data.missionsList,
    lateSubmissionGraceDays,
    onFilterChange: selection.handleClearSelection,
  });

  // 4. Micro-Hook Quản lý Modals (Tạo / Sửa / Nhân bản / Xóa / Tiến độ)
  const modals = useMissionModals(selection.selectedIds.length);

  // 5. Micro-Hook API Mutations & Local Cache Patch 0ms
  const mutations = useMissionMutations({
    swrKey: data.swrKey,
    isAdmin,
    mutateMissions: data.mutateMissions,
    selectedIds: selection.selectedIds,
    handleClearSelection: selection.handleClearSelection,
    modals,
  });

  return useMemo(
    () => ({
      isAdmin,
      userRole: currentRole,
      lateSubmissionGraceDays,
      ...data,
      ...filters,
      ...selection,
      ...modals,
      ...mutations,
    }),
    [
      isAdmin,
      currentRole,
      lateSubmissionGraceDays,
      data,
      filters,
      selection,
      modals,
      mutations,
    ]
  );
}
