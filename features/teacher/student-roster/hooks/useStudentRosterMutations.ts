"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { KeyedMutator, useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { invalidateSwrKeys, matchKeyPrefix } from "@/lib/cache/swrCache";
import { teacherStudentService } from "@/features/teacher/student-management/services/studentService";
import { AdjustCoinsValues } from "@/features/teacher/student-management/types";
import { CoinTxType } from "@/constants/coins";
import {
  RosterExportSource,
  StudentRosterStatusFilter,
  TeacherRosterStudent,
} from "../types";
import { studentRosterService } from "../services/studentRosterService";

interface UseStudentRosterMutationsProps {
  students: TeacherRosterStudent[];
  filteredStudents: TeacherRosterStudent[];
  selectedIds: string[];
  mutate: KeyedMutator<TeacherRosterStudent[]>;
  onCloseAwardModal: () => void;
  onCloseResetPinModal: () => void;
  onCloseExportModal: () => void;
  onClearSelection: () => void;
  currentClassName: string;
}

export interface ConfirmRosterExportParams {
  source: RosterExportSource;
  scope: StudentRosterStatusFilter;
  customFileName?: string;
}

/**
 * Micro-Hook 3: Quản lý các tương tác API Mutations (Thưởng/Trừ xu atomic, Mở khóa & Đặt lại PIN,
 * Làm mới dữ liệu, Xuất Excel dynamic import)
 * - Patch thẳng local SWR cache qua latestStudentsRef (0 request GET refetch thừa)
 * - Dùng 1 API batch-adjust-coins nguyên tử khi thưởng nhiều học sinh cùng lúc
 */
export function useStudentRosterMutations({
  students,
  filteredStudents,
  selectedIds,
  mutate,
  onCloseAwardModal,
  onCloseResetPinModal,
  onCloseExportModal,
  onClearSelection,
  currentClassName,
}: UseStudentRosterMutationsProps) {
  const { mutate: globalMutate } = useSWRConfig();
  const [isAwardSubmitting, setIsAwardSubmitting] = useState(false);
  const [isResetPinSubmitting, setIsResetPinSubmitting] = useState(false);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const latestStudentsRef = useRef(students);
  const latestFilteredRef = useRef(filteredStudents);
  const latestSelectedIdsRef = useRef(selectedIds);
  const currentClassNameRef = useRef(currentClassName);

  useEffect(() => {
    latestStudentsRef.current = students;
  }, [students]);

  useEffect(() => {
    latestFilteredRef.current = filteredStudents;
  }, [filteredStudents]);

  useEffect(() => {
    latestSelectedIdsRef.current = selectedIds;
  }, [selectedIds]);

  useEffect(() => {
    currentClassNameRef.current = currentClassName;
  }, [currentClassName]);

  // 1. Điều chỉnh xu / lượt quay (1 HS hoặc batch 1 RPC nguyên tử) + Patch local cache
  const handleAwardSubmit = useCallback(
    async (values: AdjustCoinsValues) => {
      setIsAwardSubmitting(true);
      try {
        const studentIdsToAward =
          values.student_id === "batch" || !values.student_id
            ? latestSelectedIdsRef.current
            : [values.student_id];

        if (studentIdsToAward.length === 0) {
          toast.error("Vui lòng chọn ít nhất một học sinh để điều chỉnh.");
          return;
        }

        const resolvedTxType =
          values.tx_type ||
          (values.type === "add"
            ? CoinTxType.SPEAKING_REWARD
            : CoinTxType.MANUAL_ADJUST);
        const spinDelta = values.spins_change ?? 0;

        const { items, message } = await studentRosterService.batchAdjustCoins({
          student_ids: studentIdsToAward,
          type: values.type,
          amount: values.amount,
          spins_change: spinDelta,
          reason: values.reason,
          tx_type: resolvedTxType,
        });

        const updatedMap = new Map(items.map((item) => [item.student_id, item]));

        void mutate(
          (prev) => {
            const base = prev ?? latestStudentsRef.current;
            return base.map((st) => {
              const updated = updatedMap.get(st.id);
              if (!updated) return st;
              return {
                ...st,
                current_coins: updated.new_coins,
                free_spins: updated.new_spins,
                total_earned_coins: updated.new_total_earned,
              };
            });
          },
          { revalidate: false }
        );

        void invalidateSwrKeys(globalMutate, [
          CACHE_KEYS.STUDENTS.MANAGE_ALL,
          CACHE_KEYS.CLASSES.ALL,
          matchKeyPrefix(CACHE_KEYS.DASHBOARD.TEACHER_PREFIX),
          matchKeyPrefix(CACHE_KEYS.LEADERBOARD.MONTHLY_PREFIX),
          matchKeyPrefix(CACHE_KEYS.STUDENTS.TRANSACTIONS_PREFIX),
        ]);

        onCloseAwardModal();
        onClearSelection();

        if (message) {
          toast.success(message);
        } else if (values.amount > 0) {
          toast.success(
            values.type === "add"
              ? `Đã thưởng +${values.amount.toLocaleString("vi-VN")} xu cho ${studentIdsToAward.length} học sinh!`
              : `Đã trừ ${values.amount.toLocaleString("vi-VN")} xu cho ${studentIdsToAward.length} học sinh!`
          );
        } else {
          toast.success(
            spinDelta > 0
              ? `Đã tặng +${spinDelta} lượt quay cho ${studentIdsToAward.length} học sinh!`
              : `Đã trừ ${Math.abs(spinDelta)} lượt quay cho ${studentIdsToAward.length} học sinh!`
          );
        }
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể điều chỉnh xu học sinh.");
      } finally {
        setIsAwardSubmitting(false);
      }
    },
    [globalMutate, mutate, onCloseAwardModal, onClearSelection]
  );

  // 2. Đặt lại mã PIN + Patch local cache
  const handleResetPinSubmit = useCallback(
    async (studentId: string, newPin: string) => {
      setIsResetPinSubmitting(true);
      try {
        await teacherStudentService.resetPin(studentId, newPin);

        void mutate(
          (prev) => {
            const base = prev ?? latestStudentsRef.current;
            return base.map((st) =>
              st.id === studentId
                ? {
                    ...st,
                    pin_status: "ok" as const,
                    failed_login_attempts: 0,
                    locked_until: null,
                  }
                : st
            );
          },
          { revalidate: false }
        );

        void invalidateSwrKeys(globalMutate, [CACHE_KEYS.STUDENTS.MANAGE_ALL]);
        onCloseResetPinModal();

        toast.success(
          `Đã đặt lại mã PIN thành công (${newPin}) cho học sinh. Tài khoản đã hoạt động bình thường!`
        );
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể đặt lại mã PIN.");
      } finally {
        setIsResetPinSubmitting(false);
      }
    },
    [globalMutate, mutate, onCloseResetPinModal]
  );

  // 3. Mở khóa PIN tức thì 1 chạm trên dòng + Patch local cache
  const handleUnlockPin = useCallback(
    async (student: TeacherRosterStudent) => {
      if (unlockingId === student.id) return;
      setUnlockingId(student.id);
      try {
        await studentRosterService.unlockStudentPin(student.id);

        void mutate(
          (prev) => {
            const base = prev ?? latestStudentsRef.current;
            return base.map((st) =>
              st.id === student.id
                ? {
                    ...st,
                    pin_status: "ok" as const,
                    failed_login_attempts: 0,
                    locked_until: null,
                  }
                : st
            );
          },
          { revalidate: false }
        );

        void invalidateSwrKeys(globalMutate, [CACHE_KEYS.STUDENTS.MANAGE_ALL]);
        toast.success(
          `Đã mở khóa mã PIN tức thì cho bé "${student.full_name}"!`
        );
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(error.message || "Không thể mở khóa tài khoản học sinh.");
      } finally {
        setUnlockingId(null);
      }
    },
    [globalMutate, mutate, unlockingId]
  );

  // 4. Làm mới danh sách học sinh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await mutate();
      toast.success("Đã làm mới danh sách học sinh");
    } catch {
      toast.error("Không thể làm mới danh sách học sinh.");
    } finally {
      setIsRefreshing(false);
    }
  }, [mutate]);

  // 5. Xuất Excel (Dynamic Import ~600KB xlsx-js-style chỉ khi xác nhận tải)
  const handleConfirmExportExcel = useCallback(
    async ({ source, scope, customFileName }: ConfirmRosterExportParams) => {
      const selectedSet = new Set(latestSelectedIdsRef.current);
      const baseList =
        source === "selected"
          ? latestStudentsRef.current.filter((s) => selectedSet.has(s.id))
          : latestFilteredRef.current;

      const targetStudents =
        scope === "active"
          ? baseList.filter((s) => s.pin_status === "ok")
          : scope === "locked"
            ? baseList.filter(
                (s) =>
                  s.pin_status === "locked" ||
                  s.pin_status === "failed_attempts"
              )
            : baseList;

      if (targetStudents.length === 0) {
        toast.warning(
          "Không có học sinh nào phù hợp với lựa chọn để xuất file Excel."
        );
        return;
      }

      try {
        setIsExportingExcel(true);
        const { studentRosterExcelService } = await import(
          "../services/studentRosterExcelService"
        );

        const result = studentRosterExcelService.exportStudentsToExcel(
          targetStudents,
          {
            className: currentClassNameRef.current,
            isPartialSelection: source === "selected",
            scope,
            customFileName,
          }
        );

        onCloseExportModal();
        toast.success(
          `Đã xuất ${targetStudents.length} học sinh sang file "${result.fileName}"!`
        );
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        toast.error(`Lỗi xuất file Excel: ${error.message}`);
      } finally {
        setIsExportingExcel(false);
      }
    },
    [onCloseExportModal]
  );

  return useMemo(
    () => ({
      isAwardSubmitting,
      isResetPinSubmitting,
      unlockingId,
      isRefreshing,
      isExportingExcel,
      handleAwardSubmit,
      handleResetPinSubmit,
      handleUnlockPin,
      handleRefresh,
      handleConfirmExportExcel,
    }),
    [
      isAwardSubmitting,
      isResetPinSubmitting,
      unlockingId,
      isRefreshing,
      isExportingExcel,
      handleAwardSubmit,
      handleResetPinSubmit,
      handleUnlockPin,
      handleRefresh,
      handleConfirmExportExcel,
    ]
  );
}
