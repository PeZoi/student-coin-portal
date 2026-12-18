"use client";

import { useState, useCallback, useMemo } from "react";
import { TeacherStaffItem } from "@/features/teacher/teacher-management/types";

export type ConfirmTeacherBatchAction = "deactivate" | "delete_soft" | null;

/**
 * Micro-hook chuyên trách: Quản lý đóng/mở các Modals Giáo viên
 * - Lưu ID nhân sự & derive từ `teachersList` qua Map O(1) để tránh stale data
 */
export function useTeacherModals(teachersList: TeacherStaffItem[]) {
  const teacherMap = useMemo(
    () => new Map(teachersList.map((t) => [t.id, t])),
    [teachersList]
  );

  // 1. Modal Thêm / Chỉnh sửa Giáo viên
  const [isTeacherFormOpen, setIsTeacherFormOpen] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const editingTeacher = useMemo(
    () => (editingTeacherId ? teacherMap.get(editingTeacherId) ?? null : null),
    [teacherMap, editingTeacherId]
  );

  const handleOpenCreateTeacher = useCallback(() => {
    setEditingTeacherId(null);
    setFormKey((k) => k + 1);
    setIsTeacherFormOpen(true);
  }, []);

  const handleOpenEditTeacher = useCallback((item: TeacherStaffItem) => {
    setEditingTeacherId(item.id);
    setIsTeacherFormOpen(true);
  }, []);

  const handleCloseTeacherForm = useCallback(() => {
    setIsTeacherFormOpen(false);
    setEditingTeacherId(null);
    setFormKey((k) => k + 1);
  }, []);

  // 2. Modal Phân công lớp học phụ trách
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assigningTeacherId, setAssigningTeacherId] = useState<string | null>(
    null
  );

  const assigningTeacher = useMemo(
    () =>
      assigningTeacherId ? teacherMap.get(assigningTeacherId) ?? null : null,
    [teacherMap, assigningTeacherId]
  );

  const handleOpenAssignClasses = useCallback((item: TeacherStaffItem) => {
    setAssigningTeacherId(item.id);
    setIsAssignModalOpen(true);
  }, []);

  const handleCloseAssignModal = useCallback(() => {
    setIsAssignModalOpen(false);
    setAssigningTeacherId(null);
  }, []);

  // 3. Modal Đặt lại mật khẩu
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [resettingTeacherId, setResettingTeacherId] = useState<string | null>(
    null
  );

  const resettingTeacher = useMemo(
    () =>
      resettingTeacherId ? teacherMap.get(resettingTeacherId) ?? null : null,
    [teacherMap, resettingTeacherId]
  );

  const handleOpenResetPassword = useCallback((item: TeacherStaffItem) => {
    setResettingTeacherId(item.id);
    setIsResetPasswordOpen(true);
  }, []);

  const handleCloseResetPassword = useCallback(() => {
    setIsResetPasswordOpen(false);
    setResettingTeacherId(null);
  }, []);

  // 4. Modal Xác nhận xóa mềm
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingTeacherId, setDeletingTeacherId] = useState<string | null>(
    null
  );

  const deletingTeacher = useMemo(
    () =>
      deletingTeacherId ? teacherMap.get(deletingTeacherId) ?? null : null,
    [teacherMap, deletingTeacherId]
  );

  const handleOpenDeleteModal = useCallback((item: TeacherStaffItem) => {
    setDeletingTeacherId(item.id);
    setIsDeleteModalOpen(true);
  }, []);

  const handleCloseDeleteModal = useCallback(() => {
    setIsDeleteModalOpen(false);
    setDeletingTeacherId(null);
  }, []);

  // 5. Modal Xác nhận xóa vĩnh viễn đơn lẻ / hàng loạt (Admin)
  const [isPermanentModalOpen, setIsPermanentModalOpen] = useState(false);
  const [permanentTargetTeacherId, setPermanentTargetTeacherId] = useState<
    string | null
  >(null);
  const [isBatchPermanentModalOpen, setIsBatchPermanentModalOpen] =
    useState(false);

  const permanentTargetTeacher = useMemo(
    () =>
      permanentTargetTeacherId
        ? teacherMap.get(permanentTargetTeacherId) ?? null
        : null,
    [teacherMap, permanentTargetTeacherId]
  );

  const handleOpenPermanentModal = useCallback((item: TeacherStaffItem) => {
    setPermanentTargetTeacherId(item.id);
    setIsPermanentModalOpen(true);
  }, []);

  const handleClosePermanentModal = useCallback(() => {
    setIsPermanentModalOpen(false);
    setPermanentTargetTeacherId(null);
  }, []);

  const handleOpenBatchPermanentModal = useCallback(() => {
    setIsBatchPermanentModalOpen(true);
  }, []);

  const handleCloseBatchPermanentModal = useCallback(() => {
    setIsBatchPermanentModalOpen(false);
  }, []);

  // 6. Modal xác nhận thao tác hàng loạt nhạy cảm (Tạm khóa / Chuyển thùng rác)
  const [confirmBatchAction, setConfirmBatchAction] =
    useState<ConfirmTeacherBatchAction>(null);

  return useMemo(
    () => ({
      isTeacherFormOpen,
      editingTeacher,
      formKey,
      handleOpenCreateTeacher,
      handleOpenEditTeacher,
      handleCloseTeacherForm,

      isAssignModalOpen,
      assigningTeacher,
      handleOpenAssignClasses,
      handleCloseAssignModal,

      isResetPasswordOpen,
      resettingTeacher,
      handleOpenResetPassword,
      handleCloseResetPassword,

      isDeleteModalOpen,
      deletingTeacher,
      handleOpenDeleteModal,
      handleCloseDeleteModal,

      isPermanentModalOpen,
      permanentTargetTeacher,
      isBatchPermanentModalOpen,
      handleOpenPermanentModal,
      handleClosePermanentModal,
      handleOpenBatchPermanentModal,
      handleCloseBatchPermanentModal,

      confirmBatchAction,
      setConfirmBatchAction,
    }),
    [
      isTeacherFormOpen,
      editingTeacher,
      formKey,
      handleOpenCreateTeacher,
      handleOpenEditTeacher,
      handleCloseTeacherForm,
      isAssignModalOpen,
      assigningTeacher,
      handleOpenAssignClasses,
      handleCloseAssignModal,
      isResetPasswordOpen,
      resettingTeacher,
      handleOpenResetPassword,
      handleCloseResetPassword,
      isDeleteModalOpen,
      deletingTeacher,
      handleOpenDeleteModal,
      handleCloseDeleteModal,
      isPermanentModalOpen,
      permanentTargetTeacher,
      isBatchPermanentModalOpen,
      handleOpenPermanentModal,
      handleClosePermanentModal,
      handleOpenBatchPermanentModal,
      handleCloseBatchPermanentModal,
      confirmBatchAction,
    ]
  );
}

export type UseTeacherModalsReturn = ReturnType<typeof useTeacherModals>;
