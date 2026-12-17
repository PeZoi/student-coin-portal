"use client";

import { useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AppRoutes } from "@/constants";
import { TeacherMissionItem } from "../types";

/**
 * Micro-Hook 3: Quản lý trạng thái đóng/mở các Modals trong trang Giao bài tập
 * - Hỗ trợ Tạo mới, Chỉnh sửa và **Nhân bản bài tập (Duplicate)**
 * - Điều hướng thẳng tới `/teacher/submissions/[id]` (0 redirect trung gian)
 */
export function useMissionModals(selectedCount: number) {
  const router = useRouter();

  // 1. Modal Thêm / Chỉnh sửa / Nhân bản bài tập
  const [isMissionFormOpen, setIsMissionFormOpen] = useState(false);
  const [editingMission, setEditingMission] =
    useState<TeacherMissionItem | null>(null);
  const [duplicatingMission, setDuplicatingMission] =
    useState<TeacherMissionItem | null>(null);
  const [formKey, setFormKey] = useState(0);

  // 2. Modal Xác nhận xóa bài tập (`safe_delete_mission`)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingMission, setDeletingMission] =
    useState<TeacherMissionItem | null>(null);

  // 3. Modal Xác nhận xóa vĩnh viễn (Admin - Hard Delete)
  const [isPermanentModalOpen, setIsPermanentModalOpen] = useState(false);
  const [permanentTargetMission, setPermanentTargetMission] =
    useState<TeacherMissionItem | null>(null);
  const [isBatchPermanentModalOpen, setIsBatchPermanentModalOpen] =
    useState(false);

  // 4. Modal Danh sách tiến độ làm bài (Ai đã làm, ai chưa làm, miễn bài)
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [viewingProgressMission, setViewingProgressMission] =
    useState<TeacherMissionItem | null>(null);

  const handleOpenCreateMission = useCallback(() => {
    setEditingMission(null);
    setDuplicatingMission(null);
    setFormKey((prev) => prev + 1);
    setIsMissionFormOpen(true);
  }, []);

  const handleOpenEditMission = useCallback((mission: TeacherMissionItem) => {
    setEditingMission(mission);
    setDuplicatingMission(null);
    setFormKey((prev) => prev + 1);
    setIsMissionFormOpen(true);
  }, []);

  const handleOpenDuplicateMission = useCallback(
    (mission: TeacherMissionItem) => {
      setEditingMission(null);
      setDuplicatingMission(mission);
      setFormKey((prev) => prev + 1);
      setIsMissionFormOpen(true);
    },
    []
  );

  const handleCloseMissionForm = useCallback(() => {
    setIsMissionFormOpen(false);
    setEditingMission(null);
    setDuplicatingMission(null);
  }, []);

  // Điều hướng thẳng sang trang chi tiết duyệt bài (không qua redirect `?missionId=`)
  const handleOpenSubmissionsModal = useCallback(
    (mission: TeacherMissionItem) => {
      router.push(AppRoutes.TEACHER.SUBMISSION_DETAIL(mission.id));
    },
    [router]
  );

  const handleOpenDeleteModal = useCallback((mission: TeacherMissionItem) => {
    setDeletingMission(mission);
    setIsDeleteModalOpen(true);
  }, []);

  const handleCloseDeleteModal = useCallback(() => {
    setIsDeleteModalOpen(false);
    setDeletingMission(null);
  }, []);

  const handleOpenPermanentModal = useCallback(
    (mission: TeacherMissionItem) => {
      setPermanentTargetMission(mission);
      setIsPermanentModalOpen(true);
    },
    []
  );

  const handleClosePermanentModal = useCallback(() => {
    setIsPermanentModalOpen(false);
    setPermanentTargetMission(null);
  }, []);

  const handleOpenBatchPermanentModal = useCallback(() => {
    if (selectedCount === 0) return;
    setIsBatchPermanentModalOpen(true);
  }, [selectedCount]);

  const handleCloseBatchPermanentModal = useCallback(() => {
    setIsBatchPermanentModalOpen(false);
  }, []);

  const handleOpenProgressModal = useCallback((mission: TeacherMissionItem) => {
    setViewingProgressMission(mission);
    setIsProgressModalOpen(true);
  }, []);

  const handleCloseProgressModal = useCallback(() => {
    setIsProgressModalOpen(false);
    setViewingProgressMission(null);
  }, []);

  return useMemo(
    () => ({
      isMissionFormOpen,
      editingMission,
      duplicatingMission,
      formKey,
      handleOpenCreateMission,
      handleOpenEditMission,
      handleOpenDuplicateMission,
      handleCloseMissionForm,

      handleOpenSubmissionsModal,

      isProgressModalOpen,
      viewingProgressMission,
      handleOpenProgressModal,
      handleCloseProgressModal,

      isDeleteModalOpen,
      deletingMission,
      handleOpenDeleteModal,
      handleCloseDeleteModal,

      isPermanentModalOpen,
      permanentTargetMission,
      isBatchPermanentModalOpen,
      handleOpenPermanentModal,
      handleClosePermanentModal,
      handleOpenBatchPermanentModal,
      handleCloseBatchPermanentModal,
    }),
    [
      isMissionFormOpen,
      editingMission,
      duplicatingMission,
      formKey,
      handleOpenCreateMission,
      handleOpenEditMission,
      handleOpenDuplicateMission,
      handleCloseMissionForm,
      handleOpenSubmissionsModal,
      isProgressModalOpen,
      viewingProgressMission,
      handleOpenProgressModal,
      handleCloseProgressModal,
      isDeleteModalOpen,
      deletingMission,
      handleOpenDeleteModal,
      handleCloseDeleteModal,
      isPermanentModalOpen,
      permanentTargetMission,
      isBatchPermanentModalOpen,
      handleOpenPermanentModal,
      handleClosePermanentModal,
      handleOpenBatchPermanentModal,
      handleCloseBatchPermanentModal,
    ]
  );
}
