"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { KeyedMutator, useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import {
  ClassBatchAction,
  TeacherClassItem,
} from "@/features/teacher/class-management/types";
import { teacherClassService } from "@/features/teacher/class-management/services/classService";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import { UseClassModalsReturn } from "./useClassModals";

export type BatchActionType = ClassBatchAction;

interface UseClassMutationsProps {
  classesList: TeacherClassItem[];
  mutate: KeyedMutator<TeacherClassItem[]>;
  selectedIds: string[];
  setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
  modals: UseClassModalsReturn;
}

/**
 * Micro-hook chuyên trách: Tương tác API, Cập nhật Cache và Đồng bộ Workspace Store
 * - Dùng `ref` + functional updater để giữ tham chiếu callback ổn định (không phá React.memo)
 * - Gộp toàn bộ 5 thao tác batch vào 1 helper chung `runBatchAction` dùng `Set` O(1)
 * - Đồng bộ `useTeacherWorkspaceStore.getState().fetchMyClasses()` để Header cập nhật tức thì
 */
export function useClassMutations({
  classesList,
  mutate: mutatePrimary,
  selectedIds,
  setSelectedIds,
  modals,
}: UseClassMutationsProps) {
  const { mutate: globalMutate } = useSWRConfig();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [batchActionLoading, setBatchActionLoading] =
    useState<BatchActionType | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const latestClassesRef = useRef(classesList);
  const latestSelectedIdsRef = useRef(selectedIds);
  const latestModalsRef = useRef(modals);

  useEffect(() => {
    latestClassesRef.current = classesList;
    latestSelectedIdsRef.current = selectedIds;
    latestModalsRef.current = modals;
  }, [classesList, selectedIds, modals]);

  const syncRelatedCaches = useCallback(
    (shouldRefreshWorkspace = true) => {
      void invalidateSwrKeys(globalMutate, [
        CACHE_KEYS.CLASSES.ACTIVE,
        CACHE_KEYS.TEACHERS.MANAGE_ALL,
        CACHE_KEYS.TEACHERS.AVAILABLE,
        CACHE_KEYS.TEACHERS.AVAILABLE_CLASSES,
        matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
        matchKeyPrefix(CACHE_KEYS.ROSTER.STUDENTS_PREFIX),
        CACHE_KEYS.STUDENTS.MANAGE_ALL,
      ]);

      if (shouldRefreshWorkspace) {
        void useTeacherWorkspaceStore.getState().fetchMyClasses();
      }
    },
    [globalMutate]
  );

  // 1. Tạo mới hoặc cập nhật lớp học
  const handleClassFormSubmit = useCallback(
    async (data: {
      class_name: string;
      is_active: boolean;
    }): Promise<boolean> => {
      const editingClass = latestModalsRef.current.editingClass;
      try {
        setIsSubmitting(true);
        if (editingClass) {
          const updated = await teacherClassService.updateClass(
            editingClass.id,
            data
          );
          await mutatePrimary(
            (prev) =>
              (prev ?? latestClassesRef.current).map((c) =>
                c.id === editingClass.id
                  ? {
                      ...c,
                      class_name: updated.class_name,
                      is_active: updated.is_active,
                    }
                  : c
              ),
            false
          );
          toast.success("Cập nhật thông tin lớp học thành công!");
        } else {
          const newClass = await teacherClassService.createClass(data);
          await mutatePrimary(
            (prev) => [newClass, ...(prev ?? latestClassesRef.current)],
            false
          );
          toast.success("Tạo lớp học mới thành công!");
        }
        syncRelatedCaches(true);
        latestModalsRef.current.handleCloseClassForm();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Thao tác không thành công.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [mutatePrimary, syncRelatedCaches]
  );

  // 2. Cập nhật phân công giáo viên
  const handleAssignTeacherSubmit = useCallback(
    async (classId: string, assignedTeacherIds: string[]): Promise<boolean> => {
      try {
        setIsSubmitting(true);
        const res = await teacherClassService.assignTeachers(
          classId,
          assignedTeacherIds
        );
        await mutatePrimary(
          (prev) =>
            (prev ?? latestClassesRef.current).map((c) =>
              c.id === classId
                ? { ...c, teachers: res.teachers, teacher_ids: res.teacher_ids }
                : c
            ),
          false
        );
        syncRelatedCaches(false);
        toast.success("Phân công giáo viên thành công!");
        latestModalsRef.current.handleCloseAssignModal();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể phân công giáo viên.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [mutatePrimary, syncRelatedCaches]
  );

  // 3. Bật/tắt trạng thái kích hoạt lớp học (Optimistic UI)
  const handleToggleClassStatus = useCallback(
    async (item: TeacherClassItem) => {
      const nextStatus = !item.is_active;
      const snapshot = latestClassesRef.current;

      try {
        await mutatePrimary(
          (prev) =>
            (prev ?? latestClassesRef.current).map((c) =>
              c.id === item.id ? { ...c, is_active: nextStatus } : c
            ),
          false
        );
        await teacherClassService.updateClass(item.id, {
          is_active: nextStatus,
        });
        syncRelatedCaches(true);
        toast.success(
          nextStatus
            ? "Đã hiện lại lớp học!"
            : "Đã chuyển lớp học sang trạng thái tạm ẩn!"
        );
      } catch (err: unknown) {
        await mutatePrimary(snapshot, false);
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể cập nhật trạng thái lớp học.");
      }
    },
    [mutatePrimary, syncRelatedCaches]
  );

  // 4. Xóa mềm lớp học (Chuyển vào thùng rác)
  const handleConfirmDelete = useCallback(async (): Promise<boolean> => {
    const deletingClass = latestModalsRef.current.deletingClass;
    if (!deletingClass) return false;

    try {
      setIsSubmitting(true);
      await teacherClassService.deleteClass(deletingClass.id, false);
      await mutatePrimary(
        (prev) =>
          (prev ?? latestClassesRef.current).map((c) =>
            c.id === deletingClass.id
              ? { ...c, is_deleted: true, is_active: false }
              : c
          ),
        false
      );
      setSelectedIds((prev) => prev.filter((id) => id !== deletingClass.id));
      syncRelatedCaches(true);
      toast.success(
        `Đã chuyển lớp "${deletingClass.class_name}" vào thùng rác!`
      );
      latestModalsRef.current.handleCloseDeleteModal();
      return true;
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể xóa lớp học.");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [mutatePrimary, setSelectedIds, syncRelatedCaches]);

  // 5. Khôi phục lớp học đơn lẻ từ thùng rác
  const handleRestoreClass = useCallback(
    async (item: TeacherClassItem) => {
      try {
        setRestoringId(item.id);
        await teacherClassService.restoreClass(item.id);
        await mutatePrimary(
          (prev) =>
            (prev ?? latestClassesRef.current).map((c) =>
              c.id === item.id
                ? { ...c, is_deleted: false, is_active: true }
                : c
            ),
          false
        );
        setSelectedIds((prev) => prev.filter((id) => id !== item.id));
        syncRelatedCaches(true);
        toast.success(
          `Đã khôi phục lớp "${item.class_name}" thành công!`
        );
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể khôi phục lớp học.");
      } finally {
        setRestoringId(null);
      }
    },
    [mutatePrimary, setSelectedIds, syncRelatedCaches]
  );

  // 6. Xóa vĩnh viễn đơn lẻ (Admin từ tab Đã xóa)
  const handleConfirmPermanentDelete =
    useCallback(async (): Promise<boolean> => {
      const target = latestModalsRef.current.permanentTargetClass;
      if (!target) return false;

      try {
        setIsSubmitting(true);
        await teacherClassService.deleteClass(target.id, true);
        await mutatePrimary(
          (prev) =>
            (prev ?? latestClassesRef.current).filter(
              (c) => c.id !== target.id
            ),
          false
        );
        setSelectedIds((prev) => prev.filter((id) => id !== target.id));
        syncRelatedCaches(true);
        toast.success(
          `Đã xóa vĩnh viễn lớp "${target.class_name}" khỏi hệ thống!`
        );
        latestModalsRef.current.handleClosePermanentModal();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể xóa vĩnh viễn lớp học.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    }, [mutatePrimary, setSelectedIds, syncRelatedCaches]);

  // 7. Helper thống nhất toàn bộ 5 thao tác hàng loạt (Set O(1) + hiển thị đúng res.count)
  const runBatchAction = useCallback(
    async (action: ClassBatchAction): Promise<boolean> => {
      const ids = latestSelectedIdsRef.current;
      if (ids.length === 0) return false;
      const idSet = new Set(ids);

      try {
        setBatchActionLoading(action);
        if (action === "delete_permanent") {
          setIsSubmitting(true);
        }

        const res = await teacherClassService.batchAction(ids, action);
        const affectedCount = res.count;

        await mutatePrimary((prev) => {
          const currentList = prev ?? latestClassesRef.current;
          if (action === "delete_permanent") {
            return currentList.filter((c) => !idSet.has(c.id));
          }
          if (action === "restore") {
            return currentList.map((c) =>
              idSet.has(c.id)
                ? { ...c, is_deleted: false, is_active: true }
                : c
            );
          }
          if (action === "delete_soft") {
            return currentList.map((c) =>
              idSet.has(c.id)
                ? { ...c, is_deleted: true, is_active: false }
                : c
            );
          }
          const nextActive = action === "activate";
          return currentList.map((c) =>
            idSet.has(c.id) ? { ...c, is_active: nextActive } : c
          );
        }, false);

        setSelectedIds([]);
        syncRelatedCaches(true);

        if (action === "delete_permanent") {
          latestModalsRef.current.handleCloseBatchPermanentModal();
        } else if (action === "deactivate" || action === "delete_soft") {
          latestModalsRef.current.setConfirmBatchAction(null);
        }

        const toastMap: Record<ClassBatchAction, string> = {
          activate: `Đã kích hoạt hiển thị lại ${affectedCount} lớp học!`,
          deactivate: `Đã tạm ẩn ${affectedCount} lớp học!`,
          delete_soft: `Đã chuyển ${affectedCount} lớp học vào thùng rác!`,
          restore: `Đã khôi phục thành công ${affectedCount} lớp học!`,
          delete_permanent: `Đã xóa vĩnh viễn ${affectedCount} lớp học khỏi hệ thống!`,
        };
        toast.success(toastMap[action]);
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể thực hiện thao tác hàng loạt.");
        return false;
      } finally {
        setBatchActionLoading(null);
        if (action === "delete_permanent") {
          setIsSubmitting(false);
        }
      }
    },
    [mutatePrimary, setSelectedIds, syncRelatedCaches]
  );

  const handleBatchActivate = useCallback(
    () => runBatchAction("activate"),
    [runBatchAction]
  );
  const handleBatchDeactivate = useCallback(
    () => runBatchAction("deactivate"),
    [runBatchAction]
  );
  const handleBatchSoftDelete = useCallback(
    () => runBatchAction("delete_soft"),
    [runBatchAction]
  );
  const handleBatchRestore = useCallback(
    () => runBatchAction("restore"),
    [runBatchAction]
  );
  const handleConfirmBatchPermanentDelete = useCallback(
    () => runBatchAction("delete_permanent"),
    [runBatchAction]
  );

  return useMemo(
    () => ({
      isSubmitting,
      batchActionLoading,
      restoringId,
      handleClassFormSubmit,
      handleAssignTeacherSubmit,
      handleToggleClassStatus,
      handleConfirmDelete,
      handleRestoreClass,
      handleConfirmPermanentDelete,
      handleBatchActivate,
      handleBatchDeactivate,
      handleBatchSoftDelete,
      handleBatchRestore,
      handleConfirmBatchPermanentDelete,
    }),
    [
      isSubmitting,
      batchActionLoading,
      restoringId,
      handleClassFormSubmit,
      handleAssignTeacherSubmit,
      handleToggleClassStatus,
      handleConfirmDelete,
      handleRestoreClass,
      handleConfirmPermanentDelete,
      handleBatchActivate,
      handleBatchDeactivate,
      handleBatchSoftDelete,
      handleBatchRestore,
      handleConfirmBatchPermanentDelete,
    ]
  );
}
