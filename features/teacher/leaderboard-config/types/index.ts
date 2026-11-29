import { LeaderboardCutoffDayMode } from "@/types/systemConfig";

export type LeaderboardBoardKey =
  | "top_coins"
  | "progress_leaders"
  | "progress_risers";

export interface BoardRewardTierForm {
  top1Coins: number;
  top2Coins: number;
  top3Coins: number;
}

export interface LeaderboardConfigFormState {
  /** Chế độ chọn ngày chốt sổ: cuối tháng (28/29/30/31) hoặc ngày cố định (1-28) */
  cutoffDayMode: LeaderboardCutoffDayMode;
  /** Ngày chốt cố định trong tháng (1-28) */
  cutoffDay: number;
  /** Giờ:phút chốt sổ theo múi giờ Việt Nam GMT+7 (HH:mm) */
  cutoffTime: string;
  /** Bật/tắt chế độ tự động chốt sổ cuối kỳ */
  autoCloseEnabled: boolean;
  /** Cấu hình xu thưởng Top 1/2/3 riêng biệt cho từng bảng xếp hạng */
  boards: {
    top_coins: BoardRewardTierForm;
    progress_leaders: BoardRewardTierForm;
    progress_risers: BoardRewardTierForm;
  };
}

export interface LeaderboardConfigPayload {
  config: LeaderboardConfigFormState;
  updatedAt: string | null;
  /** Cờ cho biết kỳ tháng hiện tại đã có lớp chốt sổ hay chưa */
  isCurrentMonthClosed?: boolean;
  /** Tên nhãn tháng hiện tại (ví dụ "Tháng 11/2026") */
  currentMonthLabel?: string;
  /** Tên nhãn kỳ tiếp theo sẽ áp dụng cấu hình này nếu kỳ hiện tại đã chốt (ví dụ "Tháng 12/2026") */
  nextEffectiveMonthLabel?: string;
}
