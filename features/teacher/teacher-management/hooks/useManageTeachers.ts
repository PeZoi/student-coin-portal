"use client";

import { useMemo } from "react";
import useSWR from "swr";
import {
  TeacherStaffItem,
  AvailableClassItem,
} from "@/features/teacher/teacher-management/types";
import { teacherStaffService } from "@/features/teacher/teacher-management/services/teacherStaffService";
import { useUserStore } from "@/stores/useUserStore";
import { UserRole } from "@/constants/auth";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { DEFAULT_AUTH_SECURITY_CONFIG } from "@/constants/system";
import type { AuthSecurityConfig } from "@/types/systemConfig";
import { useTableSelection } from "@/hooks/useTableSelection";
import { useTeacherFilters } from "./useTeacherFilters";
import { useTeacherModals } from "./useTeacherModals";
import { useTeacherMutations } from "./useTeacherMutations";

interface UseManageTeachersParams {
  initialTeachers?: TeacherStaffItem[];
  initialClasses?: AvailableClassItem[];
  userRole?: string;
  currentUserId?: string;
  authSecurity?: AuthSecurityConfig;
}

/**
 * Root Orchestrator Hook: Quản lý toàn bộ tính năng Nhân sự Giáo viên
 * - Nhận SSR prefetch `initialTeachers`, `initialClasses`, `authSecurity` (0ms độ trễ)
 * - Memoize giá trị Context để hạn chế re-render
 */
export function useManageTeachers({
  initialTeachers,
  initialClasses,
  userRole,
  currentUserId,
  authSecurity,
}: UseManageTeachersParams) {
  const storeRole = useUserStore((s) => s.student?.role);
  const storeUserId = useUserStore((s) => s.student?.id);
  const currentRole = userRole || storeRole || UserRole.TEACHER;
  const effectiveUserId = currentUserId || storeUserId || "";
  const isAdmin = currentRole === UserRole.ADMIN;
  const canSoftDelete =
    currentRole === UserRole.SUPER_TEACHER || currentRole === UserRole.ADMIN;
  const maxFailedAttempts =
    authSecurity?.max_failed_attempts ??
    DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts;

  // 1. SWR danh sách giáo viên
  const {
    data: teachersList = initialTeachers ?? [],
    isLoading,
    isValidating: isRefreshing,
    error,
    mutate,
  } = useSWR(
    CACHE_KEYS.TEACHERS.MANAGE_ALL,
    () => teacherStaffService.getManageTeachers(),
    {
      fallbackData: initialTeachers,
      revalidateOnMount: initialTeachers ? false : true,
      revalidateIfStale: !initialTeachers,
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    }
  );

  // 2. Batch Selection (Set O(1))
  const selection = useTableSelection<string>();

  // 3. Micro-hook: Filters & KPIs
  const filters = useTeacherFilters({
    teachersList,
    maxFailedAttempts,
    onFilterChange: selection.handleClearSelection,
  });

  // 4. Micro-hook: Modals
  const modals = useTeacherModals(teachersList);

  // 5. SWR danh sách lớp khả dụng (dùng SSR fallbackData nếu có -> không spinner!)
  const { data: availableClasses = initialClasses ?? [], isLoading: isLoadingClasses } =
    useSWR<AvailableClassItem[]>(
      modals.isAssignModalOpen || initialClasses
        ? CACHE_KEYS.TEACHERS.AVAILABLE_CLASSES
        : null,
      () => teacherStaffService.getAvailableClasses(),
      {
        fallbackData: initialClasses,
        revalidateOnMount: initialClasses ? false : true,
        revalidateIfStale: !initialClasses,
        revalidateOnFocus: false,
        dedupingInterval: 60000,
      }
    );

  // 6. Micro-hook: Mutations
  const mutations = useTeacherMutations({
    teachersList,
    mutate,
    selectedIds: selection.selectedIds,
    setSelectedIds: selection.setSelectedIds,
    modals,
  });

  const isError = Boolean(error);

  return useMemo(
    () => ({
      isAdmin,
      canSoftDelete,
      userRole: currentRole,
      currentUserId: effectiveUserId,
      maxFailedAttempts,
      teachersList,
      availableClasses,
      isLoading,
      isRefreshing,
      isError,
      isLoadingClasses,
      ...filters,
      ...selection,
      ...modals,
      ...mutations,
    }),
    [
      isAdmin,
      canSoftDelete,
      currentRole,
      effectiveUserId,
      maxFailedAttempts,
      teachersList,
      availableClasses,
      isLoading,
      isRefreshing,
      isError,
      isLoadingClasses,
      filters,
      selection,
      modals,
      mutations,
    ]
  );
}
