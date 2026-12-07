import { create } from "zustand";

interface SubmissionUiState {
  isGradingFullscreen: boolean;
  setGradingFullscreen: (value: boolean) => void;
  toggleGradingFullscreen: () => void;
}

/**
 * Lưu trạng thái Chế độ chấm toàn màn hình xuyên suốt các lần chuyển học sinh
 * (không bị reset khi Next.js App Router chuyển segment `[studentId]`)
 */
export const useSubmissionUiStore = create<SubmissionUiState>((set) => ({
  isGradingFullscreen: false,
  setGradingFullscreen: (value) => set({ isGradingFullscreen: value }),
  toggleGradingFullscreen: () =>
    set((state) => ({ isGradingFullscreen: !state.isGradingFullscreen })),
}));
