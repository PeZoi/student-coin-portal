"use client";

import { useState, useCallback, useMemo } from "react";
import { StudentItem } from "@/features/teacher/student-management/types";
import { toast } from "sonner";

export type ManageStudentsExportSource = "all" | "filtered" | "selected";
export type ConfirmDangerousBatchAction = "deactivate" | "soft_delete" | null;

interface UseStudentModalsProps {
  isAdmin: boolean;
  canSoftDelete: boolean;
  studentsList: StudentItem[];
}

/**
 * Micro-hook chuyên trách: Quản lý đóng/mở toàn bộ Modals Học sinh
 * - Chỉ lưu `studentId` và suy diễn trực tiếp từ `studentsList` (tránh stale snapshot)
 * - Cho phép `SUPER_TEACHER` mở Modal Xóa mềm khớp với UI & Backend (`canSoftDelete`)
 */
export function useStudentModals({
  isAdmin,
  canSoftDelete,
  studentsList,
}: UseStudentModalsProps) {
  const studentsMap = useMemo(
    () => new Map(studentsList.map((s) => [s.id, s])),
    [studentsList]
  );

  // 1. Modal Thêm / Chỉnh sửa học sinh
  const [isStudentFormOpen, setIsStudentFormOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const handleOpenCreateStudent = useCallback(() => {
    setEditingStudentId(null);
    setFormKey((k) => k + 1);
    setIsStudentFormOpen(true);
  }, []);

  const handleOpenEditStudent = useCallback((item: StudentItem) => {
    setEditingStudentId(item.id);
    setFormKey((k) => k + 1);
    setIsStudentFormOpen(true);
  }, []);

  const handleCloseStudentForm = useCallback(() => {
    setIsStudentFormOpen(false);
    setEditingStudentId(null);
  }, []);

  // 2. Modal Chuyển lớp 1 học sinh
  const [isChangeClassOpen, setIsChangeClassOpen] = useState(false);
  const [changingClassStudentId, setChangingClassStudentId] = useState<
    string | null
  >(null);

  const handleOpenChangeClass = useCallback((item: StudentItem) => {
    setChangingClassStudentId(item.id);
    setIsChangeClassOpen(true);
  }, []);

  const handleCloseChangeClass = useCallback(() => {
    setIsChangeClassOpen(false);
    setChangingClassStudentId(null);
  }, []);

  // 3. Modal Chuyển lớp hàng loạt
  const [isBatchChangeClassOpen, setIsBatchChangeClassOpen] = useState(false);
  const handleOpenBatchChangeClass = useCallback(() => {
    setIsBatchChangeClassOpen(true);
  }, []);
  const handleCloseBatchChangeClass = useCallback(() => {
    setIsBatchChangeClassOpen(false);
  }, []);

  // 4. Modal Đặt lại mã PIN
  const [isResetPinOpen, setIsResetPinOpen] = useState(false);
  const [resettingPinStudentId, setResettingPinStudentId] = useState<
    string | null
  >(null);

  const handleOpenResetPin = useCallback((item: StudentItem) => {
    setResettingPinStudentId(item.id);
    setIsResetPinOpen(true);
  }, []);

  const handleCloseResetPin = useCallback(() => {
    setIsResetPinOpen(false);
    setResettingPinStudentId(null);
  }, []);

  // 5. Modal Thưởng / Trừ xu Heo Đất & Lượt quay (hỗ trợ cả đơn lẻ và hàng loạt "batch")
  const [isAdjustCoinsOpen, setIsAdjustCoinsOpen] = useState(false);
  const [adjustingCoinsStudentId, setAdjustingCoinsStudentId] = useState<
    string | null
  >(null);

  const handleOpenAdjustCoins = useCallback((item: StudentItem) => {
    setAdjustingCoinsStudentId(item.id);
    setIsAdjustCoinsOpen(true);
  }, []);

  const handleOpenBatchAdjustCoins = useCallback(() => {
    setAdjustingCoinsStudentId("batch");
    setIsAdjustCoinsOpen(true);
  }, []);

  const handleCloseAdjustCoins = useCallback(() => {
    setIsAdjustCoinsOpen(false);
    setAdjustingCoinsStudentId(null);
  }, []);

  // 6. Modal Xóa mềm (Thùng rác - Admin & Super Teacher)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingStudentId, setDeletingStudentId] = useState<string | null>(
    null
  );

  const handleOpenDeleteModal = useCallback(
    (item: StudentItem) => {
      if (!canSoftDelete) {
        toast.error(
          "Chỉ Tổ trưởng chuyên môn hoặc Quản trị viên mới có quyền xóa học sinh."
        );
        return;
      }
      setDeletingStudentId(item.id);
      setIsDeleteModalOpen(true);
    },
    [canSoftDelete]
  );

  const handleCloseDeleteModal = useCallback(() => {
    setIsDeleteModalOpen(false);
    setDeletingStudentId(null);
  }, []);

  // 7. Modal Xóa vĩnh viễn 1 học sinh & hàng loạt (Chỉ Admin)
  const [isPermanentModalOpen, setIsPermanentModalOpen] = useState(false);
  const [permanentTargetStudentId, setPermanentTargetStudentId] = useState<
    string | null
  >(null);

  const handleOpenPermanentModal = useCallback(
    (item: StudentItem) => {
      if (!isAdmin) {
        toast.error(
          "Chỉ Quản trị viên tối cao (Admin) mới có quyền xóa vĩnh viễn học sinh."
        );
        return;
      }
      setPermanentTargetStudentId(item.id);
      setIsPermanentModalOpen(true);
    },
    [isAdmin]
  );

  const handleClosePermanentModal = useCallback(() => {
    setIsPermanentModalOpen(false);
    setPermanentTargetStudentId(null);
  }, []);

  const [isBatchPermanentModalOpen, setIsBatchPermanentModalOpen] =
    useState(false);

  const handleOpenBatchPermanentModal = useCallback(() => {
    if (!isAdmin) {
      toast.error(
        "Chỉ Quản trị viên tối cao (Admin) mới có quyền xóa vĩnh viễn học sinh."
      );
      return;
    }
    setIsBatchPermanentModalOpen(true);
  }, [isAdmin]);

  const handleCloseBatchPermanentModal = useCallback(() => {
    setIsBatchPermanentModalOpen(false);
  }, []);

  // 8. Modal Lịch sử giao dịch ví xu
  const [isTransactionsOpen, setIsTransactionsOpen] = useState(false);
  const [viewingTransactionsStudentId, setViewingTransactionsStudentId] =
    useState<string | null>(null);

  const handleOpenTransactions = useCallback((item: StudentItem) => {
    setViewingTransactionsStudentId(item.id);
    setIsTransactionsOpen(true);
  }, []);

  const handleCloseTransactions = useCallback(() => {
    setIsTransactionsOpen(false);
    setViewingTransactionsStudentId(null);
  }, []);

  // 9. Modal Quà đã đổi & Túi đồ thú cưng
  const [isRewardsModalOpen, setIsRewardsModalOpen] = useState(false);
  const [rewardsStudentId, setRewardsStudentId] = useState<string | null>(null);

  const handleOpenRewardsModal = useCallback((item: StudentItem) => {
    setRewardsStudentId(item.id);
    setIsRewardsModalOpen(true);
  }, []);

  const handleCloseRewardsModal = useCallback(() => {
    setIsRewardsModalOpen(false);
    setRewardsStudentId(null);
  }, []);

  const [isPetsModalOpen, setIsPetsModalOpen] = useState(false);
  const [petsStudentId, setPetsStudentId] = useState<string | null>(null);

  const handleOpenPetsModal = useCallback((item: StudentItem) => {
    setPetsStudentId(item.id);
    setIsPetsModalOpen(true);
  }, []);

  const handleClosePetsModal = useCallback(() => {
    setIsPetsModalOpen(false);
    setPetsStudentId(null);
  }, []);

  // 10. Modal Xuất Excel (tùy chọn nguồn dữ liệu & tiến trình chia sheet theo lớp)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportInitialSource, setExportInitialSource] =
    useState<ManageStudentsExportSource>("all");

  const handleOpenExportModal = useCallback(
    (source: ManageStudentsExportSource = "all") => {
      setExportInitialSource(source);
      setIsExportModalOpen(true);
    },
    []
  );

  const handleCloseExportModal = useCallback(() => {
    setIsExportModalOpen(false);
  }, []);

  // 11. Modal xác nhận thao tác hàng loạt nhạy cảm (Tạm ngưng / Chuyển thùng rác)
  const [confirmBatchAction, setConfirmBatchAction] =
    useState<ConfirmDangerousBatchAction>(null);

  const editingStudent = editingStudentId
    ? (studentsMap.get(editingStudentId) ?? null)
    : null;
  const changingClassStudent = changingClassStudentId
    ? (studentsMap.get(changingClassStudentId) ?? null)
    : null;
  const resettingPinStudent = resettingPinStudentId
    ? (studentsMap.get(resettingPinStudentId) ?? null)
    : null;
  const adjustingCoinsStudent =
    adjustingCoinsStudentId && adjustingCoinsStudentId !== "batch"
      ? (studentsMap.get(adjustingCoinsStudentId) ?? null)
      : null;
  const isBatchAdjustCoinsMode = adjustingCoinsStudentId === "batch";
  const deletingStudent = deletingStudentId
    ? (studentsMap.get(deletingStudentId) ?? null)
    : null;
  const permanentTargetStudent = permanentTargetStudentId
    ? (studentsMap.get(permanentTargetStudentId) ?? null)
    : null;
  const viewingTransactionsStudent = viewingTransactionsStudentId
    ? (studentsMap.get(viewingTransactionsStudentId) ?? null)
    : null;
  const rewardsStudent = rewardsStudentId
    ? (studentsMap.get(rewardsStudentId) ?? null)
    : null;
  const petsStudent = petsStudentId
    ? (studentsMap.get(petsStudentId) ?? null)
    : null;

  return useMemo(
    () => ({
      isStudentFormOpen,
      setIsStudentFormOpen,
      editingStudent,
      formKey,
      setFormKey,
      handleOpenCreateStudent,
      handleOpenEditStudent,
      handleCloseStudentForm,

      isChangeClassOpen,
      changingClassStudent,
      handleOpenChangeClass,
      handleCloseChangeClass,

      isBatchChangeClassOpen,
      handleOpenBatchChangeClass,
      handleCloseBatchChangeClass,

      isResetPinOpen,
      resettingPinStudent,
      handleOpenResetPin,
      handleCloseResetPin,

      isAdjustCoinsOpen,
      adjustingCoinsStudent,
      isBatchAdjustCoinsMode,
      handleOpenAdjustCoins,
      handleOpenBatchAdjustCoins,
      handleCloseAdjustCoins,

      isDeleteModalOpen,
      deletingStudent,
      handleOpenDeleteModal,
      handleCloseDeleteModal,

      isPermanentModalOpen,
      permanentTargetStudent,
      handleOpenPermanentModal,
      handleClosePermanentModal,

      isBatchPermanentModalOpen,
      handleOpenBatchPermanentModal,
      handleCloseBatchPermanentModal,

      isTransactionsOpen,
      viewingTransactionsStudent,
      handleOpenTransactions,
      handleCloseTransactions,

      isRewardsModalOpen,
      rewardsStudent,
      handleOpenRewardsModal,
      handleCloseRewardsModal,

      isPetsModalOpen,
      petsStudent,
      handleOpenPetsModal,
      handleClosePetsModal,

      isExportModalOpen,
      exportInitialSource,
      handleOpenExportModal,
      handleCloseExportModal,

      confirmBatchAction,
      setConfirmBatchAction,
    }),
    [
      isStudentFormOpen,
      editingStudent,
      formKey,
      handleOpenCreateStudent,
      handleOpenEditStudent,
      handleCloseStudentForm,
      isChangeClassOpen,
      changingClassStudent,
      handleOpenChangeClass,
      handleCloseChangeClass,
      isBatchChangeClassOpen,
      handleOpenBatchChangeClass,
      handleCloseBatchChangeClass,
      isResetPinOpen,
      resettingPinStudent,
      handleOpenResetPin,
      handleCloseResetPin,
      isAdjustCoinsOpen,
      adjustingCoinsStudent,
      isBatchAdjustCoinsMode,
      handleOpenAdjustCoins,
      handleOpenBatchAdjustCoins,
      handleCloseAdjustCoins,
      isDeleteModalOpen,
      deletingStudent,
      handleOpenDeleteModal,
      handleCloseDeleteModal,
      isPermanentModalOpen,
      permanentTargetStudent,
      handleOpenPermanentModal,
      handleClosePermanentModal,
      isBatchPermanentModalOpen,
      handleOpenBatchPermanentModal,
      handleCloseBatchPermanentModal,
      isTransactionsOpen,
      viewingTransactionsStudent,
      handleOpenTransactions,
      handleCloseTransactions,
      isRewardsModalOpen,
      rewardsStudent,
      handleOpenRewardsModal,
      handleCloseRewardsModal,
      isPetsModalOpen,
      petsStudent,
      handleOpenPetsModal,
      handleClosePetsModal,
      isExportModalOpen,
      exportInitialSource,
      handleOpenExportModal,
      handleCloseExportModal,
      confirmBatchAction,
    ]
  );
}

export type UseStudentModalsReturn = ReturnType<typeof useStudentModals>;
