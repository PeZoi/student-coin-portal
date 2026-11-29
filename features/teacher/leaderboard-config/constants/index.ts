import {
  LeaderboardBoardKey,
  LeaderboardConfigFormState,
  LeaderboardConfigPayload,
} from "../types";

export const LEADERBOARD_CONFIG_DB_KEY = "monthly_reward_setting";

export const DEFAULT_LEADERBOARD_CONFIG: LeaderboardConfigFormState = {
  cutoffDayMode: "last_day_of_month",
  cutoffDay: 28,
  cutoffTime: "23:59",
  autoCloseEnabled: false,
  boards: {
    top_coins: {
      top1Coins: 150,
      top2Coins: 100,
      top3Coins: 50,
    },
    progress_leaders: {
      top1Coins: 150,
      top2Coins: 100,
      top3Coins: 50,
    },
    progress_risers: {
      top1Coins: 150,
      top2Coins: 100,
      top3Coins: 50,
    },
  },
};

export const DEFAULT_LEADERBOARD_CONFIG_PAYLOAD: LeaderboardConfigPayload = {
  config: DEFAULT_LEADERBOARD_CONFIG,
  updatedAt: null,
};

/**
 * Danh sách chọn ngày cố định an toàn (1-28 để đảm bảo hợp lệ cho mọi tháng kể cả tháng 2)
 */
export const FIXED_CUTOFF_DAY_OPTIONS = Array.from({ length: 28 }, (_, i) => {
  const day = i + 1;
  return {
    value: String(day),
    label: `Ngày ${String(day).padStart(2, "0")} hàng tháng`,
  };
});

export interface BoardConfigMeta {
  key: LeaderboardBoardKey;
  title: string;
  shortTitle: string;
  description: string;
  accentTheme: "blue" | "amber" | "emerald";
}

export const LEADERBOARD_BOARDS_META: readonly BoardConfigMeta[] = [
  {
    key: "top_coins",
    title: "Bảng 1: Top Xu Tháng Này",
    shortTitle: "Top Xu Tháng Này",
    description:
      "Thưởng cho Top 3 học sinh tích lũy nhiều xu học tập & phát biểu nhất trong tháng.",
    accentTheme: "blue",
  },
  {
    key: "progress_leaders",
    title: "Bảng 2: Tiến Bộ • Nhóm Dẫn Đầu",
    shortTitle: "Tiến Bộ • Dẫn Đầu",
    description:
      "Thưởng cho Top 3 học sinh có mức tăng xu (+Xu) cao nhất trong nửa trên lớp tháng trước.",
    accentTheme: "amber",
  },
  {
    key: "progress_risers",
    title: "Bảng 3: Tiến Bộ • Nhóm Vươn Lên",
    shortTitle: "Tiến Bộ • Vươn Lên",
    description:
      "Thưởng cho Top 3 học sinh bứt tốc (+Xu) mạnh nhất trong nửa sau lớp tháng trước.",
    accentTheme: "emerald",
  },
] as const;

/**
 * Định dạng chuỗi thời gian chốt sổ cụ thể cho một tháng/năm dựa theo cấu hình
 */
export function formatLeaderboardCutoffTime(
  month: number,
  year: number,
  config: Pick<
    LeaderboardConfigFormState,
    "cutoffDayMode" | "cutoffDay" | "cutoffTime"
  >
): string {
  const lastDayOfMonth = new Date(year, month, 0).getDate();
  const effectiveDay =
    config.cutoffDayMode === "fixed_day"
      ? Math.min(Math.max(1, Math.trunc(config.cutoffDay)), lastDayOfMonth)
      : lastDayOfMonth;

  const dd = String(effectiveDay).padStart(2, "0");
  const mm = String(month).padStart(2, "0");
  const time = /^\d{2}:\d{2}$/.test(config.cutoffTime)
    ? config.cutoffTime
    : "23:59";

  return `${time} ngày ${dd}/${mm}/${year}`;
}
