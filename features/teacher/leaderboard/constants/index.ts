import {
  ComputedLeaderboardData,
  LeaderboardMonthOption,
  TeacherLeaderboardApiPayload,
} from "../types";

export const DEFAULT_LEADERBOARD_AVATAR = "/avatar-chibi/male-1.webp";
export const LEADERBOARD_TABLE_PAGE_SIZE = 100;

/**
 * Định dạng mã tháng chuẩn "YYYY-MM"
 */
export function formatMonthKey(month: number, year: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * Phân tích mã tháng "YYYY-MM" về { month, year }
 */
export function parseMonthKey(
  monthKey: string
): { month: number; year: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12 || year < 2020 || year > 2100) return null;
  return { month, year };
}

/**
 * Tạo danh sách các kỳ xếp hạng khả dụng:
 * - Luôn có tháng hiện tại ở đầu danh sách (kể cả khi DB vừa reset sạch)
 * - Gộp thêm các kỳ thực tế đã có snapshot chốt sổ trong DB (không giới hạn 12 tháng)
 */
export function buildAvailableMonthOptions(
  currentMonth: number,
  currentYear: number,
  closedPeriods: Array<{ month: number; year: number }> = []
): LeaderboardMonthOption[] {
  const seen = new Set<string>();
  const currentKey = formatMonthKey(currentMonth, currentYear);
  seen.add(currentKey);

  const options: LeaderboardMonthOption[] = [
    {
      monthKey: currentKey,
      month: currentMonth,
      year: currentYear,
      label: `Tháng ${String(currentMonth).padStart(2, "0")}/${currentYear} (Hiện tại)`,
    },
  ];

  const sortedHistorical = [...closedPeriods]
    .filter(
      (p) =>
        p.month >= 1 &&
        p.month <= 12 &&
        p.year >= 2020 &&
        (p.year < currentYear ||
          (p.year === currentYear && p.month < currentMonth))
    )
    .sort((a, b) => (b.year !== a.year ? b.year - a.year : b.month - a.month));

  for (const period of sortedHistorical) {
    const key = formatMonthKey(period.month, period.year);
    if (seen.has(key)) continue;
    seen.add(key);
    options.push({
      monthKey: key,
      month: period.month,
      year: period.year,
      label: `Tháng ${String(period.month).padStart(2, "0")}/${period.year}`,
    });
  }

  return options;
}

export const EMPTY_COMPUTED_LEADERBOARD: ComputedLeaderboardData = {
  hasPreviousMonthData: false,
  totalStudents: 0,
  totalEarnedCoins: 0,
  improvedStudentsCount: 0,
  leadersGroupCount: 0,
  risersGroupCount: 0,
  topCoinsBoard: [],
  progressLeadersBoard: [],
  progressRisersBoard: [],
};

export function createEmptyLeaderboardPayload(
  classId: string,
  month: number,
  year: number,
  availableMonths: LeaderboardMonthOption[]
): TeacherLeaderboardApiPayload {
  const padded = String(month).padStart(2, "0");
  return {
    classId,
    monthKey: formatMonthKey(month, year),
    month,
    year,
    monthLabel: `Tháng ${padded}/${year}`,
    isClosed: false,
    closedAt: null,
    availableMonths,
    computed: EMPTY_COMPUTED_LEADERBOARD,
  };
}
