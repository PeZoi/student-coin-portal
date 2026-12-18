/**
 * ==============================================================================
 * TYPES: TEACHER LEADERBOARD (3 BẢNG XẾP HẠNG THI ĐUA)
 * ==============================================================================
 */

export type LeaderboardBoardId =
  | "top_coins"
  | "progress_leaders"
  | "progress_risers";

export interface LeaderboardMonthOption {
  monthKey: string;
  month: number;
  year: number;
  label: string;
}

export interface RawStudentMonthPerformance {
  studentId: string;
  fullName: string;
  avatarUrl: string;
  className: string;
  currentMonthCoins: number;
  prevMonthCoins: number;
  completedMissionsCount: number;
  totalMissionsCount: number;
  /** Số bài tập hoàn thành ở tháng trước (phá thế hòa giữ đúng thứ hạng tháng trước) */
  prevCompletedMissionsCount?: number;
  /** Thời điểm gần nhất nhận xu học tập ở tháng trước (phá thế hòa thứ hạng tháng trước) */
  prevLastAcademicCoinAt?: string | null;
  /** Thứ hạng Top Xu đã chốt sổ của tháng trước (nếu có) */
  prevSnapshotRank?: number | null;
  /** Thời điểm gần nhất nhận xu học tập trong tháng (phá thế hòa: ai đạt điểm trước xếp trên) */
  lastAcademicCoinAt?: string | null;
  /** Học sinh mới tạo tài khoản trong tháng đang xem (chưa có dữ liệu tháng trước) */
  isNewStudent?: boolean;
}

export interface MonthlyLeaderboardDataset {
  monthKey: string;
  label: string;
  hasPreviousMonthData: boolean;
  previousMonthLabel: string | null;
  students: RawStudentMonthPerformance[];
}

export interface TopCoinsRankEntry {
  rank: number;
  studentId: string;
  fullName: string;
  avatarUrl: string;
  className: string;
  currentMonthCoins: number;
  prevMonthCoins: number | null;
  deltaCoins: number | null;
  completedMissionsCount: number;
  totalMissionsCount: number;
  /** Số xu thưởng thực nhận sau khi chốt sổ bảng Top Xu (nếu có) */
  bonusCoins?: number;
  /** Thời điểm gần nhất nhận xu học tập trong tháng (phá thế hòa: ai đạt điểm trước xếp trên) */
  lastAcademicCoinAt?: string | null;
  /** Học sinh mới tạo tài khoản trong tháng đang xem (chưa có dữ liệu tháng trước) */
  isNewStudent?: boolean;
}

export interface ProgressRankEntry {
  rank: number;
  group: "leaders" | "risers";
  studentId: string;
  fullName: string;
  avatarUrl: string;
  className: string;
  prevMonthRank: number;
  prevMonthCoins: number;
  currentMonthCoins: number;
  deltaCoins: number;
  completedMissionsCount: number;
  totalMissionsCount: number;
  isImproved: boolean;
  /** Số xu thưởng thực nhận sau khi chốt sổ bảng Tiến bộ (nếu có) */
  bonusCoins?: number;
  /** Học sinh mới vào trong tháng -> xếp cuối Nhóm Vươn Lên */
  isNewStudent?: boolean;
}

export interface ComputedLeaderboardData {
  hasPreviousMonthData: boolean;
  totalStudents: number;
  totalEarnedCoins: number;
  improvedStudentsCount: number;
  leadersGroupCount: number;
  risersGroupCount: number;
  topCoinsBoard: TopCoinsRankEntry[];
  progressLeadersBoard: ProgressRankEntry[];
  progressRisersBoard: ProgressRankEntry[];
}

export interface TeacherLeaderboardApiPayload {
  classId: string;
  monthKey: string;
  month: number;
  year: number;
  monthLabel: string;
  isClosed: boolean;
  closedAt: string | null;
  availableMonths: LeaderboardMonthOption[];
  computed: ComputedLeaderboardData;
}

/**
 * Payload rút gọn trả về cho Client sau khi chốt sổ bảng xếp hạng
 */
export interface CloseLeaderboardClientResponse {
  closedClassesCount: number;
  skippedClassesCount: number;
  totalRewardedStudents: number;
  totalAwardedCoins: number;
  closedAt: string;
}

/**
 * Tóm tắt vị trí 2 Bảng xếp hạng tháng hiện tại của 1 học sinh:
 * - BXH 1: Top Xu Tháng Này (`topCoinsRank`)
 * - BXH 2: BXH Tiến Bộ - Nhóm Dẫn Đầu (`leaders`) hoặc Nhóm Vươn Lên (`risers`)
 */
export interface StudentMonthlyLeaderboardSummary {
  topCoinsRank: number | null;
  topCoinsTotal: number;
  monthlyEarnedCoins: number;
  progressGroup: "leaders" | "risers" | null;
  progressRank: number | null;
  progressTotal: number;
  deltaCoins: number | null;
}
