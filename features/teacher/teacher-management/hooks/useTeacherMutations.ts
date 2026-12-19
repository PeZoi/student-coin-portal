"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { KeyedMutator, useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys } from "@/lib/cache/swrCache";
import {
  TeacherStaffItem,
  TeacherFormValues,
  TeacherBatchAction,
} from "@/features/teacher/teacher-management/types";
import { teacherStaffService } from "@/features/teacher/teacher-management/services/teacherStaffService";
import { UseTeacherModalsReturn } from "./useTeacherModals";

interface UseTeacherMutationsProps {
  teachersList: TeacherStaffItem[];
  mutate: KeyedMutator<TeacherStaffItem[]>;
  selectedIds: string[];
  setSelectedIds: React.Dispatch<React.SetStateAction<string[]>>;
  modals: UseTeacherModalsReturn;
}

/**
 * Micro-hook chuyên trách: Tương tác API Nhân sự Giáo viên, Cập nhật SWR Cache & Optimistic UI
 * - Dùng `ref` + functional updater để bảo toàn tham chiếu callback ổn định
 * - Sửa triệt để bug `handleRefresh` (luôn revalidate = true)
 * - Reset `failed_login_attempts: 0`, `locked_until: null`, `lock_remaining_text: null` khi mở khóa / đổi mật khẩu / khôi phục
 */
export function useTeacherMutations({
  teachersList,
  mutate: mutatePrimary,
  selectedIds,
  setSelectedIds,
  modals,
}: UseTeacherMutationsProps) {
  const { mutate: globalMutate } = useSWRConfig();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [batchActionLoading, setBatchActionLoading] =
    useState<TeacherBatchAction | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);

  const latestTeachersRef = useRef(teachersList);
  const latestSelectedIdsRef = useRef(selectedIds);
  const latestModalsRef = useRef(modals);

  useEffect(() => {
    latestTeachersRef.current = teachersList;
    latestSelectedIdsRef.current = selectedIds;
    latestModalsRef.current = modals;
  }, [teachersList, selectedIds, modals]);

  const syncRelatedCaches = useCallback(() => {
    void invalidateSwrKeys(globalMutate, [
      CACHE_KEYS.CLASSES.ALL,
      CACHE_KEYS.TEACHERS.AVAILABLE,
    ]);
  }, [globalMutate]);

  // 1. Tạo mới hoặc cập nhật thông tin giáo viên
  const handleTeacherFormSubmit = useCallback(
    async (data: TeacherFormValues): Promise<boolean> => {
      const editingTeacher = latestModalsRef.current.editingTeacher;
      try {
        setIsSubmitting(true);
        if (editingTeacher) {
          const updated = await teacherStaffService.updateTeacher(
            editingTeacher.id,
            {
              full_name: data.full_name,
              phone_zalo: data.phone_zalo,
              email: data.email,
              ...(data.role ? { role: data.role } : {}),
            }
          );

          await mutatePrimary(
            (prev) =>
              (prev ?? latestTeachersRef.current).map((t) =>
                t.id === editingTeacher.id
                  ? {
                      ...t,
                      full_name: updated.full_name,
                      phone_zalo: updated.phone_zalo,
                      email: updated.email,
                      role: updated.role,
                      is_active: updated.is_active,
                    }
                  : t
              ),
            false
          );
          toast.success("Cập nhật thông tin giáo viên thành công!");
        } else {
          const created = await teacherStaffService.createTeacher(data);
          await mutatePrimary(
            (prev) => [created, ...(prev ?? latestTeachersRef.current)],
            { revalidate: true }
          );
          toast.success(
            `Tạo tài khoản giáo viên "${created.full_name}" thành công!`
          );
        }

        syncRelatedCaches();
        latestModalsRef.current.handleCloseTeacherForm();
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

  // 2. Cập nhật phân công lớp phụ trách
  const handleAssignClassesSubmit = useCallback(
    async (teacherId: string, classIds: string[]): Promise<boolean> => {
      try {
        setIsSubmitting(true);
        const res = await teacherStaffService.assignClasses(
          teacherId,
          classIds
        );
        await mutatePrimary(
          (prev) =>
            (prev ?? latestTeachersRef.current).map((t) =>
              t.id === teacherId
                ? {
                    ...t,
                    assigned_classes: res.assigned_classes,
                    assigned_class_ids: res.assigned_class_ids,
                    assigned_class_items: res.assigned_class_items,
                  }
                : t
            ),
          false
        );
        syncRelatedCaches();
        toast.success("Cập nhật phân công lớp phụ trách thành công!");
        latestModalsRef.current.handleCloseAssignModal();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể cập nhật phân công lớp học.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [mutatePrimary, syncRelatedCaches]
  );

  // 3. Đặt lại mật khẩu và mở khóa tức thì
  const handleResetPasswordSubmit = useCallback(
    async (teacherId: string, newPassword: string): Promise<boolean> => {
      try {
        setIsSubmitting(true);
        await teacherStaffService.resetPassword(teacherId, newPassword);
        await mutatePrimary(
          (prev) =>
            (prev ?? latestTeachersRef.current).map((t) =>
              t.id === teacherId
                ? {
                    ...t,
                    failed_login_attempts: 0,
                    locked_until: null,
                    lock_remaining_text: null,
                  }
                : t
            ),
          false
        );
        toast.success(
          "Đặt lại mật khẩu và mở khóa tài khoản giáo viên thành công!"
        );
        latestModalsRef.current.handleCloseResetPassword();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể đặt lại mật khẩu.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [mutatePrimary]
  );

  // 4. Mở khóa đăng nhập nhanh (1 click)
  const handleUnlockTeacher = useCallback(
    async (item: TeacherStaffItem) => {
      try {
        setUnlockingId(item.id);
        await teacherStaffService.unlockTeacher(item.id);
        await mutatePrimary(
          (prev) =>
            (prev ?? latestTeachersRef.current).map((t) =>
              t.id === item.id
                ? {
                    ...t,
                    failed_login_attempts: 0,
                    locked_until: null,
                    lock_remaining_text: null,
                  }
                : t
            ),
          false
        );
        toast.success(`Đã mở khóa đăng nhập cho "${item.full_name}"!`);
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể mở khóa đăng nhập.");
      } finally {
        setUnlockingId(null);
      }
    },
    [mutatePrimary]
  );

  // 5. Bật / tắt trạng thái tài khoản (Optimistic UI)
  const handleToggleTeacherStatus = useCallback(
    async (item: TeacherStaffItem) => {
      const nextStatus = !item.is_active;
      const snapshot = latestTeachersRef.current;

      try {
        await mutatePrimary(
          (prev) =>
            (prev ?? latestTeachersRef.current).map((t) =>
              t.id === item.id
                ? {
                    ...t,
                    is_active: nextStatus,
                    ...(nextStatus
                      ? {
                          failed_login_attempts: 0,
                          locked_until: null,
                          lock_remaining_text: null,
                        }
                      : {}),
                  }
                : t
            ),
          false
        );
        await teacherStaffService.updateTeacher(item.id, {
          is_active: nextStatus,
        });
        syncRelatedCaches();
        toast.success(
          nextStatus
            ? `Đã mở khóa kích hoạt tài khoản "${item.full_name}"!`
            : `Đã tạm khóa tài khoản "${item.full_name}"!`
        );
      } catch (err: unknown) {
        await mutatePrimary(snapshot, false);
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể cập nhật trạng thái tài khoản.");
      }
    },
    [mutatePrimary, syncRelatedCaches]
  );

  // 6. Xóa mềm tài khoản (Chuyển thùng rác)
  const handleConfirmDelete = useCallback(async (): Promise<boolean> => {
    const target = latestModalsRef.current.deletingTeacher;
    if (!target) return false;

    try {
      setIsSubmitting(true);
      await teacherStaffService.deleteTeacher(target.id, false);
      await mutatePrimary(
        (prev) =>
          (prev ?? latestTeachersRef.current).map((t) =>
            t.id === target.id
              ? { ...t, is_deleted: true, is_active: false }
              : t
          ),
        false
      );
      setSelectedIds((prev) => prev.filter((id) => id !== target.id));
      syncRelatedCaches();
      toast.success(`Đã chuyển tài khoản "${target.full_name}" vào thùng rác!`);
      latestModalsRef.current.handleCloseDeleteModal();
      return true;
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể xóa tài khoản giáo viên.");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [mutatePrimary, setSelectedIds, syncRelatedCaches]);

  // 7. Khôi phục đơn lẻ
  const handleRestoreTeacher = useCallback(
    async (item: TeacherStaffItem) => {
      try {
        setRestoringId(item.id);
        await teacherStaffService.restoreTeacher(item.id);
        await mutatePrimary(
          (prev) =>
            (prev ?? latestTeachersRef.current).map((t) =>
              t.id === item.id
                ? {
                    ...t,
                    is_deleted: false,
                    is_active: true,
                    failed_login_attempts: 0,
                    locked_until: null,
                    lock_remaining_text: null,
                  }
                : t
            ),
          false
        );
        setSelectedIds((prev) => prev.filter((id) => id !== item.id));
        syncRelatedCaches();
        toast.success(`Đã khôi phục tài khoản "${item.full_name}" thành công!`);
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể khôi phục tài khoản.");
      } finally {
        setRestoringId(null);
      }
    },
    [mutatePrimary, setSelectedIds, syncRelatedCaches]
  );

  // 8. Xóa vĩnh viễn đơn lẻ (Admin)
  const handleConfirmPermanentDelete =
    useCallback(async (): Promise<boolean> => {
      const target = latestModalsRef.current.permanentTargetTeacher;
      if (!target) return false;

      try {
        setIsSubmitting(true);
        await teacherStaffService.deleteTeacher(target.id, true);
        await mutatePrimary(
          (prev) =>
            (prev ?? latestTeachersRef.current).filter(
              (t) => t.id !== target.id
            ),
          false
        );
        setSelectedIds((prev) => prev.filter((id) => id !== target.id));
        syncRelatedCaches();
        toast.success(
          `Đã xóa vĩnh viễn tài khoản "${target.full_name}" khỏi hệ thống!`
        );
        latestModalsRef.current.handleClosePermanentModal();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể xóa vĩnh viễn tài khoản.");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    }, [mutatePrimary, setSelectedIds, syncRelatedCaches]);

  // 9. Thao tác hàng loạt thống nhất (Set O(1) + hiển thị đúng res.count)
  const runBatchAction = useCallback(
    async (action: TeacherBatchAction): Promise<boolean> => {
      const ids = latestSelectedIdsRef.current;
      if (ids.length === 0) return false;
      const idSet = new Set(ids);

      try {
        setBatchActionLoading(action);
        if (action === "delete_permanent") {
          setIsSubmitting(true);
        }

        const res = await teacherStaffService.batchAction(ids, action);
        const affectedCount = res.count;

        await mutatePrimary((prev) => {
          const currentList = prev ?? latestTeachersRef.current;
          if (action === "delete_permanent") {
            return currentList.filter((t) => !idSet.has(t.id));
          }
          if (action === "restore") {
            return currentList.map((t) =>
              idSet.has(t.id)
                ? {
                    ...t,
                    is_deleted: false,
                    is_active: true,
                    failed_login_attempts: 0,
                    locked_until: null,
                    lock_remaining_text: null,
                  }
                : t
            );
          }
          if (action === "delete_soft") {
            return currentList.map((t) =>
              idSet.has(t.id)
                ? { ...t, is_deleted: true, is_active: false }
                : t
            );
          }
          if (action === "unlock_login") {
            return currentList.map((t) =>
              idSet.has(t.id)
                ? {
                    ...t,
                    failed_login_attempts: 0,
                    locked_until: null,
                    lock_remaining_text: null,
                  }
                : t
            );
          }
          if (action === "activate") {
            return currentList.map((t) =>
              idSet.has(t.id)
                ? {
                    ...t,
                    is_active: true,
                    failed_login_attempts: 0,
                    locked_until: null,
                    lock_remaining_text: null,
                  }
                : t
            );
          }
          return currentList.map((t) =>
            idSet.has(t.id) ? { ...t, is_active: false } : t
          );
        }, false);

        setSelectedIds([]);
        syncRelatedCaches();

        if (action === "delete_permanent") {
          latestModalsRef.current.handleCloseBatchPermanentModal();
        } else if (action === "deactivate" || action === "delete_soft") {
          latestModalsRef.current.setConfirmBatchAction(null);
        }

        const toastMap: Record<TeacherBatchAction, string> = {
          activate: `Đã kích hoạt lại ${affectedCount} tài khoản giáo viên!`,
          deactivate: `Đã tạm khóa ${affectedCount} tài khoản giáo viên!`,
          unlock_login: `Đã mở khóa đăng nhập cho ${affectedCount} tài khoản giáo viên!`,
          delete_soft: `Đã chuyển ${affectedCount} tài khoản giáo viên vào thùng rác!`,
          restore: `Đã khôi phục thành công ${affectedCount} tài khoản giáo viên!`,
          delete_permanent: `Đã xóa vĩnh viễn ${affectedCount} tài khoản giáo viên khỏi hệ thống!`,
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
  const handleBatchUnlockLogin = useCallback(
    () => runBatchAction("unlock_login"),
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

  // 10. Làm mới danh sách (Sửa triệt để bug gọi mutate(undefined, false) không refetch!)
  const handleRefresh = useCallback(async () => {
    try {
      await mutatePrimary(undefined, { revalidate: true });
      toast.success("Đã làm mới danh sách giáo viên!");
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể làm mới dữ liệu.");
    }
  }, [mutatePrimary]);

  return useMemo(
    () => ({
      isSubmitting,
      batchActionLoading,
      restoringId,
      unlockingId,
      handleTeacherFormSubmit,
      handleAssignClassesSubmit,
      handleResetPasswordSubmit,
      handleUnlockTeacher,
      handleToggleTeacherStatus,
      handleConfirmDelete,
      handleRestoreTeacher,
      handleConfirmPermanentDelete,
      handleBatchActivate,
      handleBatchDeactivate,
      handleBatchUnlockLogin,
      handleBatchSoftDelete,
      handleBatchRestore,
      handleConfirmBatchPermanentDelete,
      handleRefresh,
    }),
    [
      isSubmitting,
      batchActionLoading,
      restoringId,
      unlockingId,
      handleTeacherFormSubmit,
      handleAssignClassesSubmit,
      handleResetPasswordSubmit,
      handleUnlockTeacher,
      handleToggleTeacherStatus,
      handleConfirmDelete,
      handleRestoreTeacher,
      handleConfirmPermanentDelete,
      handleBatchActivate,
      handleBatchDeactivate,
      handleBatchUnlockLogin,
      handleBatchSoftDelete,
      handleBatchRestore,
      handleConfirmBatchPermanentDelete,
      handleRefresh,
    ]
  );
}
