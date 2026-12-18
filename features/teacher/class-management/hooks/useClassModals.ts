"use client";

import { useState, useCallback, useMemo } from "react";
import { TeacherClassItem } from "@/features/teacher/class-management/types";

export type ConfirmClassBatchAction = "deactivate" | "delete_soft" | null;

/**
 * Micro-hook chuyên trách: Quản lý trạng thái đóng/mở các hộp thoại (Modals)
 * - Lưu ID lớp đang thao tác và derive trực tiếp từ `classesList` qua Map O(1) để tránh stale data
 * - Memoize giá trị trả về để bảo toàn tham chiếu ổn định
 */
export function useClassModals(
  classesList: TeacherClassItem[],
  selectedIdsCount: number
) {
  const classMap = useMemo(
    () => new Map(classesList.map((c) => [c.id, c])),
    [classesList]
  );

  // 1. Modal Thêm mới / Chỉnh sửa lớp học
  const [isClassFormOpen, setIsClassFormOpen] = useState(false);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const editingClass = useMemo(
    () => (editingClassId ? classMap.get(editingClassId) ?? null : null),
    [classMap, editingClassId]
  );

  const handleOpenCreateClass = useCallback(() => {
    setEditingClassId(null);
    setFormKey((k) => k + 1);
    setIsClassFormOpen(true);
  }, []);

  const handleOpenEditClass = useCallback((item: TeacherClassItem) => {
    setEditingClassId(item.id);
    setIsClassFormOpen(true);
  }, []);

  const handleCloseClassForm = useCallback(() => {
    setIsClassFormOpen(false);
    setEditingClassId(null);
    setFormKey((k) => k + 1);
  }, []);

  // 2. Modal Phân công giáo viên
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assigningClassId, setAssigningClassId] = useState<string | null>(null);

  const assigningClass = useMemo(
    () => (assigningClassId ? classMap.get(assigningClassId) ?? null : null),
    [classMap, assigningClassId]
  );

  const handleOpenAssignTeacher = useCallback((item: TeacherClassItem) => {
    setAssigningClassId(item.id);
    setIsAssignModalOpen(true);
  }, []);

  const handleCloseAssignModal = useCallback(() => {
    setIsAssignModalOpen(false);
    setAssigningClassId(null);
  }, []);

  // 3. Modal Xác nhận xóa mềm (chuyển vào thùng rác)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingClassId, setDeletingClassId] = useState<string | null>(null);

  const deletingClass = useMemo(
    () => (deletingClassId ? classMap.get(deletingClassId) ?? null : null),
    [classMap, deletingClassId]
  );

  const handleOpenDeleteModal = useCallback((item: TeacherClassItem) => {
    setDeletingClassId(item.id);
    setIsDeleteModalOpen(true);
  }, []);

  const handleCloseDeleteModal = useCallback(() => {
    setIsDeleteModalOpen(false);
    setDeletingClassId(null);
  }, []);

  // 4. Modal Xác nhận Xóa vĩnh viễn đơn lẻ (Tầng 2 - Admin từ tab Đã xóa)
  const [isPermanentModalOpen, setIsPermanentModalOpen] = useState(false);
  const [permanentTargetClassId, setPermanentTargetClassId] = useState<
    string | null
  >(null);

  const permanentTargetClass = useMemo(
    () =>
      permanentTargetClassId
        ? classMap.get(permanentTargetClassId) ?? null
        : null,
    [classMap, permanentTargetClassId]
  );

  const handleOpenPermanentModal = useCallback((item: TeacherClassItem) => {
    setPermanentTargetClassId(item.id);
    setIsPermanentModalOpen(true);
  }, []);

  const handleClosePermanentModal = useCallback(() => {
    setIsPermanentModalOpen(false);
    setPermanentTargetClassId(null);
  }, []);

  // 5. Modal Xóa vĩnh viễn hàng loạt (Batch Permanent Delete)
  const [isBatchPermanentModalOpen, setIsBatchPermanentModalOpen] =
    useState(false);

  const handleOpenBatchPermanentModal = useCallback(() => {
    if (selectedIdsCount === 0) return;
    setIsBatchPermanentModalOpen(true);
  }, [selectedIdsCount]);

  const handleCloseBatchPermanentModal = useCallback(() => {
    setIsBatchPermanentModalOpen(false);
  }, []);

  // 6. Modal Xác nhận thao tác hàng loạt nhạy cảm (Tạm ẩn / Chuyển thùng rác)
  const [confirmBatchAction, setConfirmBatchAction] =
    useState<ConfirmClassBatchAction>(null);

  // 7. Modal Xem danh sách học sinh của lớp học
  const [isStudentsModalOpen, setIsStudentsModalOpen] = useState(false);
  const [viewingStudentsClassId, setViewingStudentsClassId] = useState<
    string | null
  >(null);

  const viewingStudentsClass = useMemo(
    () =>
      viewingStudentsClassId
        ? classMap.get(viewingStudentsClassId) ?? null
        : null,
    [classMap, viewingStudentsClassId]
  );

  const handleOpenStudentsModal = useCallback((item: TeacherClassItem) => {
    setViewingStudentsClassId(item.id);
    setIsStudentsModalOpen(true);
  }, []);

  const handleCloseStudentsModal = useCallback(() => {
    setIsStudentsModalOpen(false);
    setViewingStudentsClassId(null);
  }, []);

  return useMemo(
    () => ({
      isClassFormOpen,
      editingClass,
      formKey,
      handleOpenCreateClass,
      handleOpenEditClass,
      handleCloseClassForm,

      isAssignModalOpen,
      assigningClass,
      handleOpenAssignTeacher,
      handleCloseAssignModal,

      isDeleteModalOpen,
      deletingClass,
      handleOpenDeleteModal,
      handleCloseDeleteModal,

      isPermanentModalOpen,
      permanentTargetClass,
      handleOpenPermanentModal,
      handleClosePermanentModal,

      isBatchPermanentModalOpen,
      handleOpenBatchPermanentModal,
      handleCloseBatchPermanentModal,

      confirmBatchAction,
      setConfirmBatchAction,

      isStudentsModalOpen,
      viewingStudentsClass,
      handleOpenStudentsModal,
      handleCloseStudentsModal,
    }),
    [
      isClassFormOpen,
      editingClass,
      formKey,
      handleOpenCreateClass,
      handleOpenEditClass,
      handleCloseClassForm,
      isAssignModalOpen,
      assigningClass,
      handleOpenAssignTeacher,
      handleCloseAssignModal,
      isDeleteModalOpen,
      deletingClass,
      handleOpenDeleteModal,
      handleCloseDeleteModal,
      isPermanentModalOpen,
      permanentTargetClass,
      handleOpenPermanentModal,
      handleClosePermanentModal,
      isBatchPermanentModalOpen,
      handleOpenBatchPermanentModal,
      handleCloseBatchPermanentModal,
      confirmBatchAction,
      isStudentsModalOpen,
      viewingStudentsClass,
      handleOpenStudentsModal,
      handleCloseStudentsModal,
    ]
  );
}

export type UseClassModalsReturn = ReturnType<typeof useClassModals>;
