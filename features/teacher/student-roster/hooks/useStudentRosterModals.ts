"use client";

import { useState, useCallback, useMemo } from "react";
import { RosterExportSource, TeacherRosterStudent } from "../types";
import { StudentItem } from "@/features/teacher/student-management/types";

interface UseStudentRosterModalsProps {
  students: TeacherRosterStudent[];
}

/**
 * Micro-Hook 2: Quản lý trạng thái đóng/mở và dữ liệu live của 7 Modals trong trang Roster
 * - Lưu ID thay vì snapshot -> dữ liệu tự đồng bộ live sau khi thưởng xu / mở khóa PIN
 * - Fix bug toStudentItem: truyền đầy đủ free_spins, failed_login_attempts, locked_until
 */
export function useStudentRosterModals({
  students,
}: UseStudentRosterModalsProps) {
  const [rewardsStudentId, setRewardsStudentId] = useState<string | null>(null);
  const [isRewardsModalOpen, setIsRewardsModalOpen] = useState(false);

  const [historyStudentId, setHistoryStudentId] = useState<string | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  const [missionsStudentId, setMissionsStudentId] = useState<string | null>(null);
  const [isMissionsModalOpen, setIsMissionsModalOpen] = useState(false);

  const [awardStudentId, setAwardStudentId] = useState<string | null>(null);
  const [isAwardModalOpen, setIsAwardModalOpen] = useState(false);

  const [resetPinStudentId, setResetPinStudentId] = useState<string | null>(null);
  const [isResetPinModalOpen, setIsResetPinModalOpen] = useState(false);

  const [petsStudentId, setPetsStudentId] = useState<string | null>(null);
  const [isPetsModalOpen, setIsPetsModalOpen] = useState(false);

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportSource, setExportSource] = useState<RosterExportSource>("table");
  const [exportModalKey, setExportModalKey] = useState(0);

  const [isInitCoinsModalOpen, setIsInitCoinsModalOpen] = useState(false);
  const [initCoinsModalKey, setInitCoinsModalKey] = useState(0);

  const findStudent = useCallback(
    (id: string | null) =>
      id ? (students.find((s) => s.id === id) ?? null) : null,
    [students]
  );

  const rewardsStudent = useMemo(
    () => findStudent(rewardsStudentId),
    [findStudent, rewardsStudentId]
  );
  const historyStudent = useMemo(
    () => findStudent(historyStudentId),
    [findStudent, historyStudentId]
  );
  const missionsStudent = useMemo(
    () => findStudent(missionsStudentId),
    [findStudent, missionsStudentId]
  );
  const awardStudent = useMemo(
    () => findStudent(awardStudentId),
    [findStudent, awardStudentId]
  );
  const resetPinStudent = useMemo(
    () => findStudent(resetPinStudentId),
    [findStudent, resetPinStudentId]
  );
  const petsStudent = useMemo(
    () => findStudent(petsStudentId),
    [findStudent, petsStudentId]
  );

  // Chuyển đổi chuẩn sang StudentItem kèm đầy đủ free_spins, failed_login_attempts & locked_until
  const toStudentItem = useCallback(
    (student: TeacherRosterStudent | null): StudentItem | null => {
      if (!student) return null;
      return {
        id: student.id,
        full_name: student.full_name,
        avatar_url: student.avatar_url,
        phone_zalo: student.phone_zalo || "",
        class_id: student.class_id ?? null,
        class_name: student.class_name || "",
        current_coins: student.current_coins,
        free_spins: student.free_spins ?? 0,
        total_earned_coins: student.total_earned_coins,
        is_active: student.is_active,
        is_deleted: false,
        failed_login_attempts: student.failed_login_attempts ?? 0,
        locked_until: student.locked_until ?? null,
        created_at: "",
      };
    },
    []
  );

  const handleQuickAward = useCallback((student?: TeacherRosterStudent) => {
    setAwardStudentId(student?.id ?? null);
    setIsAwardModalOpen(true);
  }, []);

  const handleCloseAwardModal = useCallback(() => {
    setIsAwardModalOpen(false);
    setAwardStudentId(null);
  }, []);

  const handleResetPin = useCallback((student: TeacherRosterStudent) => {
    setResetPinStudentId(student.id);
    setIsResetPinModalOpen(true);
  }, []);

  const handleCloseResetPinModal = useCallback(() => {
    setIsResetPinModalOpen(false);
    setResetPinStudentId(null);
  }, []);

  const handleViewHistory = useCallback((student: TeacherRosterStudent) => {
    setHistoryStudentId(student.id);
    setIsHistoryModalOpen(true);
  }, []);

  const handleCloseHistoryModal = useCallback(() => {
    setIsHistoryModalOpen(false);
    setHistoryStudentId(null);
  }, []);

  const handleViewMissions = useCallback((student: TeacherRosterStudent) => {
    setMissionsStudentId(student.id);
    setIsMissionsModalOpen(true);
  }, []);

  const handleCloseMissionsModal = useCallback(() => {
    setIsMissionsModalOpen(false);
    setMissionsStudentId(null);
  }, []);

  const handleViewRedeemedRewards = useCallback(
    (student: TeacherRosterStudent) => {
      setRewardsStudentId(student.id);
      setIsRewardsModalOpen(true);
    },
    []
  );

  const handleCloseRewardsModal = useCallback(() => {
    setIsRewardsModalOpen(false);
    setRewardsStudentId(null);
  }, []);

  const handleViewStudentPets = useCallback((student: TeacherRosterStudent) => {
    setPetsStudentId(student.id);
    setIsPetsModalOpen(true);
  }, []);

  const handleClosePetsModal = useCallback(() => {
    setIsPetsModalOpen(false);
    setPetsStudentId(null);
  }, []);

  const handleOpenExportModal = useCallback(
    (source: RosterExportSource = "table") => {
      setExportSource(source);
      setExportModalKey((k) => k + 1);
      setIsExportModalOpen(true);
    },
    []
  );

  const handleCloseExportModal = useCallback(() => {
    setIsExportModalOpen(false);
  }, []);

  const handleOpenInitCoinsModal = useCallback(() => {
    setInitCoinsModalKey((k) => k + 1);
    setIsInitCoinsModalOpen(true);
  }, []);

  const handleCloseInitCoinsModal = useCallback(() => {
    setIsInitCoinsModalOpen(false);
  }, []);

  return useMemo(
    () => ({
      rewardsStudent,
      isRewardsModalOpen,
      handleViewRedeemedRewards,
      handleCloseRewardsModal,

      petsStudent,
      isPetsModalOpen,
      handleViewStudentPets,
      handleClosePetsModal,

      historyStudent,
      isHistoryModalOpen,
      handleViewHistory,
      handleCloseHistoryModal,

      missionsStudent,
      isMissionsModalOpen,
      handleViewMissions,
      handleCloseMissionsModal,

      awardStudent,
      isAwardModalOpen,
      handleQuickAward,
      handleCloseAwardModal,

      resetPinStudent,
      isResetPinModalOpen,
      handleResetPin,
      handleCloseResetPinModal,

      isExportModalOpen,
      exportSource,
      exportModalKey,
      handleOpenExportModal,
      handleCloseExportModal,

      isInitCoinsModalOpen,
      initCoinsModalKey,
      handleOpenInitCoinsModal,
      handleCloseInitCoinsModal,

      toStudentItem,
    }),
    [
      rewardsStudent,
      isRewardsModalOpen,
      handleViewRedeemedRewards,
      handleCloseRewardsModal,
      petsStudent,
      isPetsModalOpen,
      handleViewStudentPets,
      handleClosePetsModal,
      historyStudent,
      isHistoryModalOpen,
      handleViewHistory,
      handleCloseHistoryModal,
      missionsStudent,
      isMissionsModalOpen,
      handleViewMissions,
      handleCloseMissionsModal,
      awardStudent,
      isAwardModalOpen,
      handleQuickAward,
      handleCloseAwardModal,
      resetPinStudent,
      isResetPinModalOpen,
      handleResetPin,
      handleCloseResetPinModal,
      isExportModalOpen,
      exportSource,
      exportModalKey,
      handleOpenExportModal,
      handleCloseExportModal,
      isInitCoinsModalOpen,
      initCoinsModalKey,
      handleOpenInitCoinsModal,
      handleCloseInitCoinsModal,
      toStudentItem,
    ]
  );
}
