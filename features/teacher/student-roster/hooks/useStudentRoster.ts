"use client";

import { useMemo } from "react";
import useSWR from "swr";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import { useTableSelection } from "@/hooks/useTableSelection";
import { useSeedSwrCache } from "@/hooks/useSeedSwrCache";
import { CACHE_KEYS, DEFAULT_AUTH_SECURITY_CONFIG, UserRole } from "@/constants";
import { AuthSecurityConfig } from "@/types/systemConfig";
import { TeacherRosterStudent } from "../types";
import { studentRosterService } from "../services/studentRosterService";
import { useStudentRosterFilters } from "./useStudentRosterFilters";
import { useStudentRosterModals } from "./useStudentRosterModals";
import { useStudentRosterMutations } from "./useStudentRosterMutations";

const EMPTY_STUDENTS: TeacherRosterStudent[] = [];

interface UseStudentRosterProps {
  initialStudents?: TeacherRosterStudent[];
  initialClasses?: Array<{
    id: string;
    class_name: string;
    student_count: number;
    is_active: boolean;
  }>;
  initialClassId?: string;
  userRole?: string;
  authSecurity?: AuthSecurityConfig;
}

/**
 * Root Orchestrator Hook: Quản lý toàn bộ tính năng Danh sách học sinh theo lớp
 * - Bọc useMemo giá trị trả về -> tối ưu StudentRosterContext không gây re-render dây chuyền
 * - Không gọi API thừa khi lớp rỗng đã SSR xong hoặc chưa được phân lớp
 */
export function useStudentRoster({
  initialStudents = EMPTY_STUDENTS,
  initialClasses = [],
  initialClassId,
  userRole,
  authSecurity = DEFAULT_AUTH_SECURITY_CONFIG,
}: UseStudentRosterProps = {}) {
  const maxFailedAttempts =
    authSecurity.max_failed_attempts ??
    DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts;

  const selectedWorkspaceClassId = useTeacherWorkspaceStore(
    (state) => state.selectedClassId
  );
  const activeClassId = selectedWorkspaceClassId ?? initialClassId ?? null;

  const workspaceClasses = useTeacherWorkspaceStore((state) => state.classes);
  const availableClasses =
    workspaceClasses.length > 0 ? workspaceClasses : initialClasses;
  const isHighPrivilege =
    userRole === UserRole.ADMIN || userRole === UserRole.SUPER_TEACHER;
  const isTeacherWithNoClasses = !isHighPrivilege && availableClasses.length === 0;

  const isMatchingInitialClass = Boolean(
    activeClassId && initialClassId && activeClassId === initialClassId
  );

  // Chỉ truyền key SWR khi đã có activeClassId (tránh gọi /api/teacher/roster rỗng)
  const swrKey = activeClassId ? CACHE_KEYS.ROSTER.STUDENTS(activeClassId) : null;

  useSeedSwrCache(swrKey, initialStudents, isMatchingInitialClass);

  const {
    data: students = isMatchingInitialClass ? initialStudents : EMPTY_STUDENTS,
    mutate,
    isLoading,
  } = useSWR<TeacherRosterStudent[]>(
    swrKey,
    () => studentRosterService.getRosterStudents(activeClassId ?? undefined),
    {
      fallbackData: isMatchingInitialClass ? initialStudents : undefined,
      revalidateOnMount: !isMatchingInitialClass,
      revalidateIfStale: false,
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      keepPreviousData: true,
    }
  );

  const selection = useTableSelection<string>();

  const filters = useStudentRosterFilters({
    students,
    onFilterChange: selection.handleClearSelection,
  });

  const modals = useStudentRosterModals({ students });

  const currentClassName =
    availableClasses.find((c) => c.id === activeClassId)?.class_name ||
    students[0]?.class_name ||
    "Lớp học";

  const mutations = useStudentRosterMutations({
    students,
    filteredStudents: filters.filteredStudents,
    selectedIds: selection.selectedIds,
    mutate,
    onCloseAwardModal: modals.handleCloseAwardModal,
    onCloseResetPinModal: modals.handleCloseResetPinModal,
    onCloseExportModal: modals.handleCloseExportModal,
    onClearSelection: selection.handleClearSelection,
    currentClassName,
  });

  return useMemo(
    () => ({
      activeClassId,
      initialClassId,
      currentClassName,
      isTeacherWithNoClasses,
      maxFailedAttempts,
      students,
      isLoading,
      mutate,
      ...filters,
      ...selection,
      ...modals,
      ...mutations,
    }),
    [
      activeClassId,
      initialClassId,
      currentClassName,
      isTeacherWithNoClasses,
      maxFailedAttempts,
      students,
      isLoading,
      mutate,
      filters,
      selection,
      modals,
      mutations,
    ]
  );
}
