"use client";

import { create } from "zustand";

export type StudentFeedbackVariant = "success" | "error" | "warning" | "info";

export interface StudentFeedbackDetailItem {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface StudentFeedbackEvolutionPreview {
  previousSpriteUrl: string;
  previousName: string;
  previousStage: number;
  newSpriteUrl: string;
  newName: string;
  newStage: number;
}

export interface StudentFeedbackOptions {
  variant: StudentFeedbackVariant;
  title: string;
  message: string;
  details?: StudentFeedbackDetailItem[];
  evolution?: StudentFeedbackEvolutionPreview;
  confirmLabel?: string;
  onConfirm?: () => void;
}

interface StudentFeedbackState {
  current: StudentFeedbackOptions | null;
  show: (options: StudentFeedbackOptions) => void;
  close: () => void;
}

export const useStudentFeedbackStore = create<StudentFeedbackState>((set) => ({
  current: null,
  show: (options) => set({ current: options }),
  close: () => set({ current: null }),
}));

type ShorthandOptions = Omit<StudentFeedbackOptions, "variant">;

/**
 * Helper gọi nhanh Modal thông báo thân thiện cho phân hệ Học sinh
 * (dùng chung toàn bộ /student/*, đồng bộ STUDENT_MODAL_THEME)
 */
export const studentFeedback = {
  success: (options: ShorthandOptions) =>
    useStudentFeedbackStore.getState().show({ ...options, variant: "success" }),
  error: (options: ShorthandOptions) =>
    useStudentFeedbackStore.getState().show({ ...options, variant: "error" }),
  warning: (options: ShorthandOptions) =>
    useStudentFeedbackStore.getState().show({ ...options, variant: "warning" }),
  info: (options: ShorthandOptions) =>
    useStudentFeedbackStore.getState().show({ ...options, variant: "info" }),
  close: () => useStudentFeedbackStore.getState().close(),
};
