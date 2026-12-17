"use client";

import { useState, useCallback, useMemo } from "react";
import {
  MissionSubmissionType,
  DEFAULT_GRADING_FOCUS,
  DEFAULT_MISSION_FORM_VALUES,
} from "@/constants";
import { useTeacherWorkspaceStore } from "@/stores/useTeacherWorkspaceStore";
import {
  TeacherMissionItem,
  MissionFormValues,
  AiGradingErrorType,
  MissionAvailableClass,
} from "../types";
import { toDatetimeLocalValue } from "../utils";

interface UseMissionFormParams {
  editingMission: TeacherMissionItem | null;
  duplicatingMission: TeacherMissionItem | null;
  availableClasses: MissionAvailableClass[];
  onSubmit: (values: MissionFormValues) => Promise<boolean>;
}

/**
 * Micro-Hook 5: Quản lý toàn bộ State, Validation và Submit của `MissionFormModal`
 * - Hỗ trợ đủ 3 chế độ: Tạo mới, Chỉnh sửa, và Nhân bản bài tập (Duplicate)
 * - Đọc primitive `selectedClassId` từ Zustand (không gọi `getSelectedClass()`)
 */
export function useMissionForm({
  editingMission,
  duplicatingMission,
  availableClasses,
  onSubmit,
}: UseMissionFormParams) {
  const selectedWorkspaceClassId = useTeacherWorkspaceStore(
    (state) => state.selectedClassId
  );

  const targetClass = useMemo(() => {
    const activeClass =
      availableClasses.find((c) => c.id === selectedWorkspaceClassId) ??
      availableClasses[0] ??
      null;

    if (editingMission) {
      return (
        availableClasses.find((c) =>
          editingMission.assigned_class_ids.includes(c.id)
        ) ?? activeClass
      );
    }

    return activeClass;
  }, [availableClasses, editingMission, selectedWorkspaceClassId]);

  const targetClassId = targetClass?.id;

  const [formValues, setFormValues] = useState<MissionFormValues>(() => {
    const source = editingMission ?? duplicatingMission;

    if (source) {
      return {
        title: duplicatingMission ? `${source.title} (Bản sao)` : source.title,
        description: source.description,
        submission_type:
          source.submission_type ?? MissionSubmissionType.SUBJECTIVE_WRITING,
        min_reward_coins: source.min_reward_coins,
        max_reward_coins: source.max_reward_coins,
        due_at: editingMission
          ? toDatetimeLocalValue(editingMission.due_at)
          : toDatetimeLocalValue(null),
        is_active: editingMission
          ? (editingMission.is_active ?? true)
          : DEFAULT_MISSION_FORM_VALUES.IS_ACTIVE,
        assigned_class_ids: targetClassId
          ? [targetClassId]
          : (source.assigned_class_ids ?? []),
        grading_focus: source.grading_focus || [...DEFAULT_GRADING_FOCUS],
        custom_ai_prompt: source.custom_ai_prompt || "",
        allow_late_submission: source.allow_late_submission ?? true,
        enable_ai_grading: source.enable_ai_grading ?? true,
        auto_approve_enabled: source.auto_approve_enabled ?? false,
        auto_approve_operator:
          source.auto_approve_operator ??
          DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_OPERATOR,
        auto_approve_min_score:
          source.auto_approve_min_score ??
          DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_MIN_SCORE,
      };
    }

    return {
      title: "",
      description: "",
      submission_type: DEFAULT_MISSION_FORM_VALUES.SUBMISSION_TYPE,
      min_reward_coins: DEFAULT_MISSION_FORM_VALUES.MIN_REWARD_COINS,
      max_reward_coins: DEFAULT_MISSION_FORM_VALUES.MAX_REWARD_COINS,
      due_at: toDatetimeLocalValue(null),
      is_active: DEFAULT_MISSION_FORM_VALUES.IS_ACTIVE,
      assigned_class_ids: targetClassId ? [targetClassId] : [],
      grading_focus: [...DEFAULT_GRADING_FOCUS],
      custom_ai_prompt: "",
      allow_late_submission: DEFAULT_MISSION_FORM_VALUES.ALLOW_LATE_SUBMISSION,
      enable_ai_grading: DEFAULT_MISSION_FORM_VALUES.ENABLE_AI_GRADING,
      auto_approve_enabled: DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_ENABLED,
      auto_approve_operator: DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_OPERATOR,
      auto_approve_min_score: DEFAULT_MISSION_FORM_VALUES.AUTO_APPROVE_MIN_SCORE,
    };
  });

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateField = useCallback(
    <K extends keyof MissionFormValues>(
      field: K,
      value: MissionFormValues[K]
    ) => {
      setErrorMsg(null);
      setFormValues((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleToggleAssignedClass = useCallback((classId: string) => {
    setErrorMsg(null);
    setFormValues((prev) => {
      const exists = prev.assigned_class_ids.includes(classId);
      return {
        ...prev,
        assigned_class_ids: exists
          ? prev.assigned_class_ids.filter((id) => id !== classId)
          : [...prev.assigned_class_ids, classId],
      };
    });
  }, []);

  const handleSelectAllClasses = useCallback(() => {
    setErrorMsg(null);
    setFormValues((prev) => ({
      ...prev,
      assigned_class_ids: availableClasses.map((c) => c.id),
    }));
  }, [availableClasses]);

  const handleSelectOnlyCurrentClass = useCallback(() => {
    if (!targetClassId) return;
    setErrorMsg(null);
    setFormValues((prev) => ({
      ...prev,
      assigned_class_ids: [targetClassId],
    }));
  }, [targetClassId]);

  const handleToggleGradingFocus = useCallback((focusId: AiGradingErrorType) => {
    setFormValues((prev) => {
      const exists = prev.grading_focus.includes(focusId);
      return {
        ...prev,
        grading_focus: exists
          ? prev.grading_focus.filter((item) => item !== focusId)
          : [...prev.grading_focus, focusId],
      };
    });
  }, []);

  const handleFormSubmit = useCallback(async () => {
    if (!formValues.title.trim()) {
      setErrorMsg("Vui lòng nhập tên bài tập cho học sinh.");
      return;
    }
    if (formValues.title.trim().length < 3) {
      setErrorMsg("Tên bài tập phải có ít nhất 3 ký tự.");
      return;
    }
    if (formValues.max_reward_coins <= 0) {
      setErrorMsg("Số xu thưởng tối đa phải lớn hơn 0.");
      return;
    }
    if (formValues.min_reward_coins > formValues.max_reward_coins) {
      setErrorMsg("Xu thưởng tối thiểu không được lớn hơn xu thưởng tối đa.");
      return;
    }
    if (formValues.assigned_class_ids.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất một lớp học nhận bài tập.");
      return;
    }

    await onSubmit(formValues);
  }, [formValues, onSubmit]);

  return {
    targetClass,
    activeWorkspaceClassId: targetClassId ?? null,
    formValues,
    errorMsg,
    updateField,
    handleToggleAssignedClass,
    handleSelectAllClasses,
    handleSelectOnlyCurrentClass,
    handleToggleGradingFocus,
    handleFormSubmit,
  };
}
