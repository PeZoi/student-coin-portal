import { create } from "zustand";

interface SubmissionUiState {
  isGradingFullscreen: boolean;
  setGradingFullscreen: (value: boolean) => void;
  toggleGradingFullscreen: () => void;
}

/**
 * Lưu trạng thái UI của Studio chấm bài xuyên suốt các lần chuyển học sinh:
 * - `isGradingFullscreen`: giữ chế độ toàn màn hình (không persist khi tải lại trang)
 */
export const useSubmissionUiStore = create<SubmissionUiState>((set) => ({
  isGradingFullscreen: false,
  setGradingFullscreen: (value) => set({ isGradingFullscreen: value }),
  toggleGradingFullscreen: () =>
    set((state) => ({ isGradingFullscreen: !state.isGradingFullscreen })),
}));
