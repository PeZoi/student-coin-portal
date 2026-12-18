"use client";

import { useCallback, useMemo } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { TeacherClassItem } from "@/features/teacher/class-management/types";
import { teacherClassService } from "@/features/teacher/class-management/services/classService";
import { useUserStore } from "@/stores/useUserStore";
import { UserRole } from "@/constants/auth";
import { CACHE_KEYS } from "@/constants";
import { useTableSelection } from "@/hooks/useTableSelection";
import { useClassFilters } from "./useClassFilters";
import { useClassModals } from "./useClassModals";
import { useClassMutations } from "./useClassMutations";

/**
 * Root Orchestrator Hook: Quản lý toàn bộ tính năng Lớp học
 * - Memoize giá trị Context để hạn chế re-render lan rộng
 * - Dùng Zustand selector cho `role` thay vì subscribe toàn bộ store
 */
export function useTeacherClasses(
  initialClasses?: TeacherClassItem[],
  userRole?: string
) {
  const storeRole = useUserStore((s) => s.student?.role);
  const currentRole = userRole || storeRole || UserRole.TEACHER;
  const isAdmin = currentRole === UserRole.ADMIN;
  const canSoftDelete =
    currentRole === UserRole.SUPER_TEACHER || currentRole === UserRole.ADMIN;

  // 1. SWR danh sách lớp học (2-tier SSR + SWR)
  const {
    data: classesList = initialClasses ?? [],
    isLoading,
    isValidating: isRefreshing,
    error,
    mutate,
  } = useSWR(CACHE_KEYS.CLASSES.ALL, () => teacherClassService.getClasses(), {
    fallbackData: initialClasses,
    revalidateOnMount: initialClasses ? false : true,
    revalidateIfStale: !initialClasses,
    revalidateOnFocus: false,
    dedupingInterval: 30000,
  });

  // 2. Batch Selection (Set O(1))
  const selection = useTableSelection<string>();

  // 3. Micro-hook: Bộ lọc, Tìm kiếm, Sắp xếp và KPIs
  const filters = useClassFilters({
    classesList,
    onFilterChange: selection.handleClearSelection,
  });

  // 4. Micro-hook: Modals (lưu ID, derive qua Map)
  const modals = useClassModals(classesList, selection.selectedIds.length);

  // 5. Lazy-load danh sách giáo viên chỉ khi mở modal phân công
  const {
    data: availableTeachers = [],
    isLoading: isLoadingTeachers,
    mutate: mutateTeachers,
  } = useSWR(
    modals.isAssignModalOpen ? CACHE_KEYS.TEACHERS.AVAILABLE : null,
    () => teacherClassService.getAvailableTeachers(),
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    }
  );

  // 6. Micro-hook: Mutations & đồng bộ Cache + Workspace
  const mutations = useClassMutations({
    classesList,
    mutate,
    selectedIds: selection.selectedIds,
    setSelectedIds: selection.setSelectedIds,
    modals,
  });

  // 7. Làm mới dữ liệu lớp học
  const handleRefresh = useCallback(async () => {
    try {
      await mutate();
      if (modals.isAssignModalOpen) {
        await mutateTeachers();
      }
      toast.success("Đã làm mới danh sách lớp học!");
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể làm mới danh sách.");
    }
  }, [mutate, mutateTeachers, modals.isAssignModalOpen]);

  const isError = Boolean(error);

  return useMemo(
    () => ({
      isAdmin,
      canSoftDelete,
      classesList,
      availableTeachers,
      isLoading,
      isRefreshing,
      isError,
      isLoadingTeachers,
      handleRefresh,
      ...filters,
      ...selection,
      ...modals,
      ...mutations,
    }),
    [
      isAdmin,
      canSoftDelete,
      classesList,
      availableTeachers,
      isLoading,
      isRefreshing,
      isError,
      isLoadingTeachers,
      handleRefresh,
      filters,
      selection,
      modals,
      mutations,
    ]
  );
}
