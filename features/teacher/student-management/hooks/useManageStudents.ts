"use client";

import { useCallback, useMemo } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { useTableSelection } from "@/hooks/useTableSelection";
import { useUserStore } from "@/stores/useUserStore";
import { UserRole } from "@/constants/auth";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { DEFAULT_AUTH_SECURITY_CONFIG } from "@/constants/system";
import { AuthSecurityConfig } from "@/types/systemConfig";
import { StudentItem } from "@/features/teacher/student-management/types";
import { AvailableClassItem } from "@/features/teacher/teacher-management/types";
import { teacherStudentService } from "@/features/teacher/student-management/services/studentService";
import { teacherStaffService } from "@/features/teacher/teacher-management/services/teacherStaffService";
import { useStudentFilters } from "./useStudentFilters";
import { useStudentModals } from "./useStudentModals";
import { useStudentMutations } from "./useStudentMutations";

const EMPTY_STUDENTS: StudentItem[] = [];
const EMPTY_CLASSES: AvailableClassItem[] = [];

/**
 * Root Orchestrator Hook: Điều phối Micro-Hooks cho trang Quản lý học sinh toàn trường
 * - Prefetch 2 tầng cả `initialStudents` lẫn `initialClasses` (0ms độ trễ client)
 * - Memoize toàn bộ giá trị trả về để Context không gây cascade re-render xuống các component `React.memo`
 */
export function useManageStudents(
  initialStudents?: StudentItem[],
  initialClasses?: AvailableClassItem[],
  userRole?: string,
  authSecurity: AuthSecurityConfig = DEFAULT_AUTH_SECURITY_CONFIG
) {
  const storeRole = useUserStore((state) => state.student?.role);
  const currentRole = userRole || storeRole || UserRole.TEACHER;
  const isAdmin = currentRole === UserRole.ADMIN;
  const canSoftDelete =
    currentRole === UserRole.SUPER_TEACHER || currentRole === UserRole.ADMIN;
  const maxFailedAttempts =
    authSecurity.max_failed_attempts ??
    DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts;

  // 1. Quản lý danh sách học sinh qua SWR
  const {
    data: studentsData,
    isLoading,
    isValidating: isRefreshing,
    error,
    mutate,
  } = useSWR(
    CACHE_KEYS.STUDENTS.MANAGE_ALL,
    () => teacherStudentService.getManageStudents(),
    {
      fallbackData: initialStudents,
      revalidateOnMount: initialStudents ? false : true,
      revalidateIfStale: !initialStudents,
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    }
  );

  // 2. Lấy danh sách lớp học (tin tưởng SSR `initialClasses` nếu đã prefetch)
  const { data: classesData } = useSWR<AvailableClassItem[]>(
    CACHE_KEYS.TEACHERS.AVAILABLE_CLASSES,
    () => teacherStaffService.getAvailableClasses(),
    {
      fallbackData: initialClasses,
      revalidateOnMount: initialClasses ? false : true,
      revalidateIfStale: !initialClasses,
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    }
  );

  const studentsList = studentsData ?? EMPTY_STUDENTS;
  const availableClasses = classesData ?? EMPTY_CLASSES;

  // 3. Hook chọn checkbox hàng loạt (Batch Selection)
  const selection = useTableSelection<string>();

  // 4. Micro-hook: Bộ lọc, Tìm kiếm, Sắp xếp và KPIs
  const filters = useStudentFilters({
    studentsList,
    maxFailedAttempts,
    onFilterChange: selection.handleClearSelection,
  });

  const selectedClassLabel = useMemo(() => {
    if (filters.selectedClassId === "all") return "Toàn bộ lớp học";
    if (filters.selectedClassId === "unassigned") return "Chưa phân lớp";
    return (
      availableClasses.find((c) => c.id === filters.selectedClassId)
        ?.class_name || "Lớp học"
    );
  }, [availableClasses, filters.selectedClassId]);

  // 5. Micro-hook: Quản lý đóng/mở các Modals theo ID
  const modals = useStudentModals({
    isAdmin,
    canSoftDelete,
    studentsList,
  });

  // 6. Micro-hook: Tương tác API & Cập nhật SWR Cache
  const mutations = useStudentMutations({
    isAdmin,
    canSoftDelete,
    maxFailedAttempts,
    studentsList,
    filteredStudents: filters.filteredStudents,
    selectedIds: selection.selectedIds,
    selectedClassLabel,
    mutate,
    handleClearSelection: selection.handleClearSelection,
    modals,
  });

  const handleRefresh = useCallback(async () => {
    try {
      await mutate();
      toast.success("Đã làm mới danh sách học sinh!");
    } catch {
      toast.error("Không thể làm mới danh sách học sinh.");
    }
  }, [mutate]);

  return useMemo(
    () => ({
      isAdmin,
      canSoftDelete,
      maxFailedAttempts,
      userRole: currentRole,
      studentsList,
      availableClasses,
      selectedClassLabel,
      isLoading,
      isRefreshing,
      isError: Boolean(error),
      handleRefresh,

      ...filters,
      ...selection,
      ...modals,
      ...mutations,
    }),
    [
      isAdmin,
      canSoftDelete,
      maxFailedAttempts,
      currentRole,
      studentsList,
      availableClasses,
      selectedClassLabel,
      isLoading,
      isRefreshing,
      error,
      handleRefresh,
      filters,
      selection,
      modals,
      mutations,
    ]
  );
}

export type UseManageStudentsReturn = ReturnType<typeof useManageStudents>;
