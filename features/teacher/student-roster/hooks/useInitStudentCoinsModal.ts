"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/http/httpClient";
import {
  formatNumberInput,
  normalizeText,
  parseFormattedNumber,
} from "@/lib/utils";
import { useStudentRosterContext } from "../contexts/StudentRosterContext";
import { studentRosterService } from "../services/studentRosterService";
import { TeacherRosterStudent } from "../types";

function sortStudentsForInit(list: TeacherRosterStudent[]): TeacherRosterStudent[] {
  return [...list].sort((a, b) => {
    const aZero = a.current_coins === 0 ? 0 : 1;
    const bZero = b.current_coins === 0 ? 0 : 1;
    if (aZero !== bZero) return aZero - bZero;
    return a.full_name.localeCompare(b.full_name, "vi");
  });
}

function buildInitialCoinsMap(
  students: TeacherRosterStudent[]
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const st of students) {
    map[st.id] = formatNumberInput(st.current_coins ?? 0);
  }
  return map;
}

/**
 * Hook quản lý toàn bộ state & lưu hàng loạt cho Modal Khởi tạo xu nhanh
 * - Khởi tạo trực tiếp từ `students` trong Context (0ms độ trễ mở modal)
 * - Reset sạch qua thuộc tính `key` khi mở lại (không dùng useEffect setState)
 */
export function useInitStudentCoinsModal() {
  const { students, mutate, handleCloseInitCoinsModal, currentClassName } =
    useStudentRosterContext();

  const [searchQuery, setSearchQuery] = useState("");
  const [coinInputs, setCoinInputs] = useState<Record<string, string>>(() =>
    buildInitialCoinsMap(students)
  );
  const [isSaving, setIsSaving] = useState(false);

  const sortedStudents = useMemo(
    () => sortStudentsForInit(students),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const query = normalizeText(searchQuery);
    if (!query) return sortedStudents;

    return sortedStudents.filter(
      (st) =>
        normalizeText(st.full_name).includes(query) ||
        normalizeText(st.phone_zalo || "").includes(query)
    );
  }, [sortedStudents, searchQuery]);

  const zeroBalanceCount = useMemo(
    () => students.filter((st) => st.current_coins === 0).length,
    [students]
  );

  const changedItems = useMemo(() => {
    const items: Array<{
      student_id: string;
      target_coins: number;
      delta: number;
    }> = [];

    for (const st of students) {
      const raw = coinInputs[st.id];
      if (raw === undefined || raw.trim() === "") continue;
      const parsed = parseFormattedNumber(raw);
      if (parsed !== st.current_coins) {
        items.push({
          student_id: st.id,
          target_coins: parsed,
          delta: parsed - st.current_coins,
        });
      }
    }

    return items;
  }, [students, coinInputs]);

  const handleCoinChange = useCallback((studentId: string, value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    const formatted = digitsOnly
      ? formatNumberInput(Number(digitsOnly))
      : "";
    setCoinInputs((prev) => ({
      ...prev,
      [studentId]: formatted,
    }));
  }, []);

  const handleCoinBlur = useCallback(
    (studentId: string, fallbackCoins: number) => {
      setCoinInputs((prev) => {
        const current = prev[studentId];
        if (current === undefined || current.trim() === "") {
          return { ...prev, [studentId]: formatNumberInput(fallbackCoins) };
        }
        const normalized = formatNumberInput(parseFormattedNumber(current));
        if (normalized === current) return prev;
        return { ...prev, [studentId]: normalized };
      });
    },
    []
  );

  const handleResetAll = useCallback(() => {
    setCoinInputs(buildInitialCoinsMap(students));
  }, [students]);

  const handleSave = useCallback(async () => {
    if (changedItems.length === 0 || isSaving) return;

    setIsSaving(true);
    try {
      const { items, message } = await studentRosterService.batchInitCoins({
        items: changedItems.map((it) => ({
          student_id: it.student_id,
          target_coins: it.target_coins,
        })),
      });

      if (items.length > 0) {
        const updatedMap = new Map(items.map((it) => [it.student_id, it]));
        await mutate(
          (prev) =>
            (prev ?? students).map((st) => {
              const updated = updatedMap.get(st.id);
              if (!updated) return st;
              return {
                ...st,
                current_coins: updated.new_coins,
                total_earned_coins: updated.new_total_earned,
              };
            }),
          { revalidate: false }
        );
      }

      toast.success(
        message || `Đã khởi tạo số dư xu cho ${items.length} học sinh!`
      );
      handleCloseInitCoinsModal();
    } catch (error: unknown) {
      toast.error(
        getErrorMessage(error, "Không thể cập nhật số dư xu cho học sinh.")
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    changedItems,
    handleCloseInitCoinsModal,
    isSaving,
    mutate,
    students,
  ]);

  return {
    currentClassName,
    searchQuery,
    setSearchQuery,
    coinInputs,
    filteredStudents,
    totalStudents: students.length,
    zeroBalanceCount,
    changedCount: changedItems.length,
    isSaving,
    handleCoinChange,
    handleCoinBlur,
    handleResetAll,
    handleSave,
    handleClose: handleCloseInitCoinsModal,
  };
}
