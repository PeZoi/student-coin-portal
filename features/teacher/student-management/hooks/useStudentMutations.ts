"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { KeyedMutator, useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS, CoinTxType } from "@/constants";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import {
  StudentItem,
  StudentFormValues,
  AdjustCoinsValues,
  StudentBatchAction,
} from "@/features/teacher/student-management/types";
import { teacherStudentService } from "@/features/teacher/student-management/services/studentService";
import { studentRosterService } from "@/features/teacher/student-roster/services/studentRosterService";
import { DEFAULT_CLASS_LABEL } from "../constants";
import {
  ManageStudentsExportProgress,
  ManageStudentsExcelScope,
} from "../services/manageStudentsExcelService";
import { UseStudentModalsReturn } from "./useStudentModals";

interface UseStudentMutationsProps {
  isAdmin: boolean;
  canSoftDelete: boolean;
  maxFailedAttempts: number;
  studentsList: StudentItem[];
  filteredStudents: StudentItem[];
  selectedIds: string[];
  selectedClassLabel: string;
  mutate: KeyedMutator<StudentItem[]>;
  handleClearSelection: () => void;
  modals: UseStudentModalsReturn;
}

export interface ConfirmManageExportParams {
  scope: ManageStudentsExcelScope;
  splitByClass: boolean;
  customFileName?: string;
}

/**
 * Micro-hook chuyên trách: Tương tác API, Cập nhật SWR Cache & Quản lý tiến trình Xuất Excel
 * - Dùng `latestStudentsRef` & `latestSelectedIdsRef` để ổn định tham chiếu toàn bộ callbacks
 * - Tái sử dụng `studentRosterService.batchAdjustCoins` & gộp toàn bộ batch action vào 1 HTTP call
 * - Tự động đồng bộ cache liên trang (bao gồm `AVAILABLE_CLASSES` để cập nhật sĩ số lớp)
 */
export function useStudentMutations({
  isAdmin,
  canSoftDelete,
  maxFailedAttempts,
  studentsList,
  filteredStudents,
  selectedIds,
  selectedClassLabel,
  mutate: mutatePrimary,
  handleClearSelection,
  modals,
}: UseStudentMutationsProps) {
  const { mutate: globalMutate } = useSWRConfig();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [batchActionLoading, setBatchActionLoading] =
    useState<StudentBatchAction | null>(null);
  const [exportProgress, setExportProgress] =
    useState<ManageStudentsExportProgress | null>(null);

  const latestStudentsRef = useRef(studentsList);
  const latestFilteredRef = useRef(filteredStudents);
  const latestSelectedIdsRef = useRef(selectedIds);
  const selectedClassLabelRef = useRef(selectedClassLabel);

  useEffect(() => {
    latestStudentsRef.current = studentsList;
  }, [studentsList]);

  useEffect(() => {
    latestFilteredRef.current = filteredStudents;
  }, [filteredStudents]);

  useEffect(() => {
    latestSelectedIdsRef.current = selectedIds;
  }, [selectedIds]);

  useEffect(() => {
    selectedClassLabelRef.current = selectedClassLabel;
  }, [selectedClassLabel]);

  const {
    editingStudent,
    deletingStudent,
    permanentTargetStudent,
    setFormKey,
    handleCloseStudentForm,
    handleCloseChangeClass,
    handleCloseBatchChangeClass,
    handleCloseResetPin,
    handleCloseAdjustCoins,
    handleCloseDeleteModal,
    handleClosePermanentModal,
    handleCloseBatchPermanentModal,
    handleCloseExportModal,
    setConfirmBatchAction,
  } = modals;

  const syncRelatedCaches = useCallback(() => {
    void invalidateSwrKeys(globalMutate, [
      matchKeyPrefix(CACHE_KEYS.ROSTER.STUDENTS_PREFIX),
      CACHE_KEYS.CLASSES.ALL,
      CACHE_KEYS.TEACHERS.AVAILABLE_CLASSES,
      matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
      matchKeyPrefix(CACHE_KEYS.LEADERBOARD.MONTHLY_PREFIX),
      matchKeyPrefix(CACHE_KEYS.LEADERBOARD.STUDENT_PREFIX),
      matchKeyPrefix(CACHE_KEYS.STUDENTS.TRANSACTIONS_PREFIX),
      CACHE_KEYS.PETS.STUDENT_BAG,
      CACHE_KEYS.PETS.STUDENT_SHOP,
    ]);
  }, [globalMutate]);

  const mutate = useCallback(
    async (
      updater:
        | StudentItem[]
        | ((current?: StudentItem[]) => StudentItem[]),
      shouldRevalidate = false
    ) => {
      const res = await mutatePrimary(updater, shouldRevalidate);
      syncRelatedCaches();
      return res;
    },
    [mutatePrimary, syncRelatedCaches]
  );

  // 1. Thêm mới hoặc Cập nhật hồ sơ học sinh
  const handleStudentFormSubmit = useCallback(
    async (values: StudentFormValues) => {
      try {
        setIsSubmitting(true);
        if (editingStudent) {
          const updated = await teacherStudentService.updateStudent(
            editingStudent.id,
            values
          );
          await mutate(
            (prev) =>
              (prev ?? latestStudentsRef.current).map((s) =>
                s.id === editingStudent.id
                  ? {
                      ...s,
                      ...updated,
                      last_login_at: updated.last_login_at ?? s.last_login_at,
                      last_login_at_iso:
                        updated.last_login_at_iso ?? s.last_login_at_iso,
                    }
                  : s
              ),
            false
          );
          toast.success(`Đã cập nhật hồ sơ "${values.full_name}" thành công!`);
        } else {
          const newStudent = await teacherStudentService.createStudent(values);
          await mutate(
            (prev) => [newStudent, ...(prev ?? latestStudentsRef.current)],
            false
          );
          toast.success(
            `Đã tạo hồ sơ học sinh "${values.full_name}" thành công!`
          );
        }
        setFormKey((k) => k + 1);
        handleCloseStudentForm();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [editingStudent, handleCloseStudentForm, mutate, setFormKey]
  );

  // 2. Chuyển lớp 1 học sinh
  const handleChangeClassSubmit = useCallback(
    async (
      studentId: string,
      newClassId: string,
      newClassName: string,
      resetProgress: boolean = false
    ) => {
      try {
        setIsSubmitting(true);
        const res = await teacherStudentService.changeClass(
          studentId,
          newClassId,
          resetProgress
        );
        const resolvedClassName =
          res.class_name || newClassName || DEFAULT_CLASS_LABEL;
        await mutate(
          (prev) =>
            (prev ?? latestStudentsRef.current).map((s) =>
              s.id === studentId
                ? {
                    ...s,
                    class_id: res.new_class_id,
                    class_name: resolvedClassName,
                    current_coins: resetProgress ? 0 : s.current_coins,
                    total_earned_coins: resetProgress ? 0 : s.total_earned_coins,
                    free_spins: resetProgress ? 0 : s.free_spins,
                    monthly_leaderboard: resetProgress
                      ? null
                      : s.monthly_leaderboard,
                  }
                : s
            ),
          false
        );
        handleCloseChangeClass();
        toast.success(
          resetProgress
            ? `Đã chuyển học sinh sang "${resolvedClassName}" và làm mới toàn bộ dữ liệu bài tập & số xu!`
            : `Đã chuyển học sinh sang "${resolvedClassName}" thành công!`
        );
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [handleCloseChangeClass, mutate]
  );

  // 3. Chuyển lớp học hàng loạt
  const handleBatchChangeClassSubmit = useCallback(
    async (
      newClassId: string,
      newClassName: string,
      resetProgress: boolean = false
    ) => {
      const targetIds = latestSelectedIdsRef.current;
      if (targetIds.length === 0) return false;
      const targetSet = new Set(targetIds);

      try {
        setIsSubmitting(true);
        const res = await teacherStudentService.batchChangeClass(
          targetIds,
          newClassId,
          resetProgress
        );
        const resolvedClassName =
          res.class_name || newClassName || DEFAULT_CLASS_LABEL;
        await mutate(
          (prev) =>
            (prev ?? latestStudentsRef.current).map((s) =>
              targetSet.has(s.id)
                ? {
                    ...s,
                    class_id: res.new_class_id,
                    class_name: resolvedClassName,
                    current_coins: resetProgress ? 0 : s.current_coins,
                    total_earned_coins: resetProgress ? 0 : s.total_earned_coins,
                    free_spins: resetProgress ? 0 : s.free_spins,
                    monthly_leaderboard: resetProgress
                      ? null
                      : s.monthly_leaderboard,
                  }
                : s
            ),
          false
        );
        handleCloseBatchChangeClass();
        toast.success(
          resetProgress
            ? `Đã chuyển ${res.updated_count} học sinh sang "${resolvedClassName}" và làm mới toàn bộ dữ liệu bài tập & số xu!`
            : `Đã chuyển ${res.updated_count} học sinh sang "${resolvedClassName}" thành công!`
        );
        handleClearSelection();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [handleClearSelection, handleCloseBatchChangeClass, mutate]
  );

  // 4. Đặt lại mã PIN
  const handleResetPinSubmit = useCallback(
    async (studentId: string, newPin: string) => {
      try {
        setIsSubmitting(true);
        await teacherStudentService.resetPin(studentId, newPin);
        await mutate(
          (prev) =>
            (prev ?? latestStudentsRef.current).map((s) =>
              s.id === studentId
                ? {
                    ...s,
                    failed_login_attempts: 0,
                    locked_until: null,
                    lock_remaining_text: null,
                  }
                : s
            ),
          false
        );
        handleCloseResetPin();
        toast.success(
          "Đã đặt lại mã PIN và mở khóa tài khoản thành công cho bé!"
        );
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [handleCloseResetPin, mutate]
  );

  // 5. Thưởng / Trừ xu Heo Đất & Lượt quay (hỗ trợ cả 1 HS & hàng loạt bằng 1 RPC)
  const handleAdjustCoinsSubmit = useCallback(
    async (values: AdjustCoinsValues) => {
      const targetIds =
        values.student_id === "batch" || !values.student_id
          ? latestSelectedIdsRef.current
          : [values.student_id];

      if (targetIds.length === 0) {
        toast.error("Vui lòng chọn ít nhất một học sinh để điều chỉnh.");
        return false;
      }

      try {
        setIsSubmitting(true);
        const spinDelta = values.spins_change ?? 0;
        const resolvedTxType =
          values.tx_type ||
          (values.type === "add"
            ? CoinTxType.SPEAKING_REWARD
            : CoinTxType.MANUAL_ADJUST);

        const { items, message } = await studentRosterService.batchAdjustCoins({
          student_ids: targetIds,
          type: values.type,
          amount: values.amount,
          spins_change: spinDelta,
          reason: values.reason,
          tx_type: resolvedTxType,
        });

        const updatedMap = new Map(items.map((item) => [item.student_id, item]));
        await mutate(
          (prev) =>
            (prev ?? latestStudentsRef.current).map((s) => {
              const updated = updatedMap.get(s.id);
              if (!updated) return s;
              return {
                ...s,
                current_coins: updated.new_coins,
                free_spins: updated.new_spins,
                total_earned_coins: updated.new_total_earned,
              };
            }),
          false
        );

        handleCloseAdjustCoins();
        if (values.student_id === "batch") {
          handleClearSelection();
        }

        if (message) {
          toast.success(message);
        } else if (spinDelta !== 0 && values.amount === 0) {
          toast.success(
            spinDelta > 0
              ? `Đã thưởng +${spinDelta} lượt quay cho ${targetIds.length} học sinh!`
              : `Đã trừ ${Math.abs(spinDelta)} lượt quay của ${targetIds.length} học sinh.`
          );
        } else {
          toast.success(
            values.type === "add"
              ? `Đã thưởng +${values.amount.toLocaleString("vi-VN")} xu cho ${targetIds.length} học sinh!`
              : `Đã trừ ${values.amount.toLocaleString("vi-VN")} xu của ${targetIds.length} học sinh.`
          );
        }
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [handleClearSelection, handleCloseAdjustCoins, mutate]
  );

  // 6. Bật / Tắt trạng thái hoạt động học sinh (Optimistic UI)
  const handleToggleStudentStatus = useCallback(
    async (item: StudentItem) => {
      const nextStatus = !item.is_active;
      const snapshot = latestStudentsRef.current;
      try {
        await mutatePrimary(
          (prev) =>
            (prev ?? snapshot).map((s) =>
              s.id === item.id ? { ...s, is_active: nextStatus } : s
            ),
          false
        );
        await teacherStudentService.toggleStatus(item.id, nextStatus);
        syncRelatedCaches();
        toast.success(
          nextStatus
            ? `Đã kích hoạt trạng thái học cho bé "${item.full_name}"`
            : `Đã tạm ngưng trạng thái học của bé "${item.full_name}"`
        );
      } catch (err: unknown) {
        await mutatePrimary(snapshot, false);
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message);
      }
    },
    [mutatePrimary, syncRelatedCaches]
  );

  // 7. Mở khóa PIN tức thì 1 chạm - Optimistic UI
  const handleUnlockStudent = useCallback(
    async (item: StudentItem) => {
      const snapshot = latestStudentsRef.current;
      setUnlockingId(item.id);
      try {
        await mutatePrimary(
          (prev) =>
            (prev ?? snapshot).map((s) =>
              s.id === item.id
                ? {
                    ...s,
                    failed_login_attempts: 0,
                    locked_until: null,
                    lock_remaining_text: null,
                  }
                : s
            ),
          false
        );
        await teacherStudentService.unlockStudent(item.id);
        syncRelatedCaches();
        toast.success(
          `Đã mở khóa tài khoản thành công cho bé "${item.full_name}"!`
        );
      } catch (err: unknown) {
        await mutatePrimary(snapshot, false);
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message);
      } finally {
        setUnlockingId(null);
      }
    },
    [mutatePrimary, syncRelatedCaches]
  );

  // 8. Xóa mềm (Thùng rác - Admin & Super Teacher)
  const handleConfirmDelete = useCallback(async () => {
    if (!deletingStudent) return false;
    if (!canSoftDelete) {
      toast.error(
        "Chỉ Tổ trưởng chuyên môn hoặc Quản trị viên mới có quyền xóa học sinh."
      );
      return false;
    }
    try {
      setIsSubmitting(true);
      await teacherStudentService.deleteStudent(deletingStudent.id, false);
      await mutate(
        (prev) =>
          (prev ?? latestStudentsRef.current).map((s) =>
            s.id === deletingStudent.id
              ? { ...s, is_deleted: true, is_active: false }
              : s
          ),
        false
      );
      handleCloseDeleteModal();
      toast.success(
        `Đã chuyển học sinh "${deletingStudent.full_name}" vào thùng rác!`
      );
      return true;
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [canSoftDelete, deletingStudent, handleCloseDeleteModal, mutate]);

  // 9. Khôi phục từ thùng rác (Chỉ Admin)
  const handleRestoreStudent = useCallback(
    async (item: StudentItem) => {
      if (!isAdmin) {
        toast.error(
          "Chỉ Quản trị viên tối cao (Admin) mới có quyền khôi phục học sinh."
        );
        return;
      }
      try {
        setRestoringId(item.id);
        await teacherStudentService.restoreStudent(item.id);
        await mutate(
          (prev) =>
            (prev ?? latestStudentsRef.current).map((s) =>
              s.id === item.id
                ? { ...s, is_deleted: false, is_active: true }
                : s
            ),
          false
        );
        toast.success(`Đã khôi phục hồ sơ bé "${item.full_name}" thành công!`);
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message);
      } finally {
        setRestoringId(null);
      }
    },
    [isAdmin, mutate]
  );

  // 10. Xóa vĩnh viễn 1 học sinh (Chỉ Admin)
  const handleConfirmPermanentDelete = useCallback(async () => {
    if (!permanentTargetStudent) return false;
    if (!isAdmin) {
      toast.error(
        "Chỉ Quản trị viên tối cao (Admin) mới có quyền xóa vĩnh viễn học sinh."
      );
      return false;
    }
    try {
      setIsSubmitting(true);
      await teacherStudentService.deleteStudent(
        permanentTargetStudent.id,
        true
      );
      await mutate(
        (prev) =>
          (prev ?? latestStudentsRef.current).filter(
            (s) => s.id !== permanentTargetStudent.id
          ),
        false
      );
      handleClosePermanentModal();
      toast.success(
        `Đã xóa vĩnh viễn học sinh "${permanentTargetStudent.full_name}" khỏi hệ thống!`
      );
      return true;
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [handleClosePermanentModal, isAdmin, mutate, permanentTargetStudent]);

  // 11. Helper chung chạy thao tác hàng loạt qua 1 HTTP call duy nhất
  const runBatchAction = useCallback(
    async (action: StudentBatchAction) => {
      const targetIds = latestSelectedIdsRef.current;
      if (targetIds.length === 0) return false;

      if (action === "soft_delete" && !canSoftDelete) {
        toast.error(
          "Chỉ Tổ trưởng chuyên môn hoặc Quản trị viên mới có quyền xóa học sinh."
        );
        return false;
      }
      if ((action === "restore" || action === "permanent_delete") && !isAdmin) {
        toast.error(
          "Chỉ Quản trị viên tối cao (Admin) mới có quyền thực hiện thao tác này."
        );
        return false;
      }

      const targetSet = new Set(targetIds);
      setBatchActionLoading(action);
      if (action === "permanent_delete") {
        setIsSubmitting(true);
      }

      try {
        const { message } = await teacherStudentService.batchAction(
          targetIds,
          action
        );

        await mutate((prev) => {
          const base = prev ?? latestStudentsRef.current;
          if (action === "permanent_delete") {
            return base.filter((s) => !targetSet.has(s.id));
          }
          return base.map((s) => {
            if (!targetSet.has(s.id)) return s;
            switch (action) {
              case "activate":
                return { ...s, is_active: true };
              case "deactivate":
                return { ...s, is_active: false };
              case "soft_delete":
                return { ...s, is_deleted: true, is_active: false };
              case "restore":
                return { ...s, is_deleted: false, is_active: true };
              case "unlock_pin":
                return {
                  ...s,
                  failed_login_attempts: 0,
                  locked_until: null,
                  lock_remaining_text: null,
                };
              default:
                return s;
            }
          });
        }, false);

        if (action === "permanent_delete") {
          handleCloseBatchPermanentModal();
        }
        if (action === "deactivate" || action === "soft_delete") {
          setConfirmBatchAction(null);
        }

        toast.success(message);
        handleClearSelection();
        return true;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message);
        return false;
      } finally {
        setBatchActionLoading(null);
        if (action === "permanent_delete") {
          setIsSubmitting(false);
        }
      }
    },
    [
      canSoftDelete,
      handleClearSelection,
      handleCloseBatchPermanentModal,
      isAdmin,
      mutate,
      setConfirmBatchAction,
    ]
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
    () => runBatchAction("soft_delete"),
    [runBatchAction]
  );
  const handleBatchRestore = useCallback(
    () => runBatchAction("restore"),
    [runBatchAction]
  );
  const handleBatchUnlockPin = useCallback(
    () => runBatchAction("unlock_pin"),
    [runBatchAction]
  );
  const handleConfirmBatchPermanentDelete = useCallback(
    () => runBatchAction("permanent_delete"),
    [runBatchAction]
  );

  // 12. Xuất Excel chia sheet theo từng lớp + Loading Progress Bar mượt mà
  const handleConfirmExportExcel = useCallback(
    async ({
      scope,
      splitByClass,
      customFileName,
    }: ConfirmManageExportParams) => {
      const selectedSet = new Set(latestSelectedIdsRef.current);
      const targetStudents =
        scope === "selected"
          ? latestStudentsRef.current.filter((s) => selectedSet.has(s.id))
          : scope === "filtered"
            ? latestFilteredRef.current
            : latestStudentsRef.current.filter((s) => !s.is_deleted);

      if (targetStudents.length === 0) {
        toast.warning(
          "Không có học sinh nào phù hợp với phạm vi đã chọn để xuất Excel."
        );
        return;
      }

      try {
        setExportProgress({
          percent: 5,
          stepLabel: "Đang nạp bộ xuất Excel...",
          processedSheets: 0,
          totalSheets: 1,
        });

        const { exportManageStudentsToExcel } = await import(
          "../services/manageStudentsExcelService"
        );

        const result = await exportManageStudentsToExcel(targetStudents, {
          scope,
          classFilterLabel: selectedClassLabelRef.current,
          splitByClass,
          customFileName,
          maxFailedAttempts,
          onProgress: (p) => setExportProgress(p),
        });

        handleCloseExportModal();
        toast.success(
          `Đã xuất ${targetStudents.length} học sinh (${result.sheetsCount} sheet) ra file "${result.fileName}"!`
        );
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(`Lỗi xuất file Excel: ${error.message}`);
      } finally {
        setExportProgress(null);
      }
    },
    [handleCloseExportModal, maxFailedAttempts]
  );

  return useMemo(
    () => ({
      isSubmitting,
      restoringId,
      unlockingId,
      batchActionLoading,
      exportProgress,

      handleStudentFormSubmit,
      handleChangeClassSubmit,
      handleBatchChangeClassSubmit,
      handleResetPinSubmit,
      handleAdjustCoinsSubmit,
      handleToggleStudentStatus,
      handleUnlockStudent,
      handleConfirmDelete,
      handleRestoreStudent,
      handleConfirmPermanentDelete,

      handleBatchActivate,
      handleBatchDeactivate,
      handleBatchSoftDelete,
      handleBatchRestore,
      handleBatchUnlockPin,
      handleConfirmBatchPermanentDelete,

      handleConfirmExportExcel,
    }),
    [
      isSubmitting,
      restoringId,
      unlockingId,
      batchActionLoading,
      exportProgress,
      handleStudentFormSubmit,
      handleChangeClassSubmit,
      handleBatchChangeClassSubmit,
      handleResetPinSubmit,
      handleAdjustCoinsSubmit,
      handleToggleStudentStatus,
      handleUnlockStudent,
      handleConfirmDelete,
      handleRestoreStudent,
      handleConfirmPermanentDelete,
      handleBatchActivate,
      handleBatchDeactivate,
      handleBatchSoftDelete,
      handleBatchRestore,
      handleBatchUnlockPin,
      handleConfirmBatchPermanentDelete,
      handleConfirmExportExcel,
    ]
  );
}

export type UseStudentMutationsReturn = ReturnType<typeof useStudentMutations>;
