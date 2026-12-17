import { WHEEL_ASSETS } from "@/constants";
import { getStartOfMonthVietnamISO } from "@/lib/date";
import {
  DashboardCoinSourceItem,
  DashboardPeriod,
  TeacherDashboardPayload,
} from "./types";

/**
 * ==============================================================================
 * TEACHER DASHBOARD CONSTANTS (Single Source of Truth - Zero Hardcode)
 * - Tập trung toàn bộ giới hạn hiển thị, đường dẫn tài nguyên, nhãn tiếng Việt,
 *   cấu hình nguồn xu và factory tạo payload rỗng dùng chung giữa Server & Client.
 * ==============================================================================
 */

export const DASHBOARD_LIMITS = {
  RECENT_SUBMISSIONS: 5,
  ATTENTION_STUDENTS: 5,
  TOP_STUDENTS: 3,
  PENDING_REWARDS: 5,
} as const;

export const DASHBOARD_ASSETS = {
  DEFAULT_STUDENT_AVATAR: "/avatar-chibi/male-1.webp",
  COIN_ICON: WHEEL_ASSETS.COIN,
} as const;

export const DASHBOARD_DATE_FORMAT = "HH:mm - dd/MM" as const;

export const DASHBOARD_TEXTS = {
  FALLBACK_MISSION_TITLE: "Bài tập lớp học",
  FALLBACK_STUDENT_NAME: "Học sinh",
  REWARD_SPIN_GIFT_NAME: "Quà tặng Vòng quay may mắn",
  REWARD_CUSTOM_GIFT_NAME: "Quà tặng tự chọn Heo Đất",
  REWARD_CASH_NAME: (amountVnd: number) =>
    `Đổi tiền mặt ${amountVnd.toLocaleString("vi-VN")}đ`,
  ATTENTION_BADGE: {
    NEEDS_REVISION: "Bài bị trả về",
    OVERDUE: "Quá hạn nộp",
    UNSUBMITTED: "Chưa nộp bài",
  },
  ATTENTION_DUE_LABEL: {
    OVERDUE: (formatted: string) => `Quá hạn (${formatted})`,
    UPCOMING: (formatted: string) => `Hạn chót: ${formatted}`,
  },
  LOAD_ERROR_TITLE: "Không thể tải dữ liệu tổng quan",
  LOAD_ERROR_DESCRIPTION:
    "Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử tải lại để xem số liệu chính xác.",
} as const;

export const DEFAULT_DASHBOARD_REJECT_REASON =
  "Giáo viên từ chối yêu cầu đổi quà, học sinh vui lòng chọn lại món quà phù hợp.";

export interface DashboardCoinSourceMeta {
  id: DashboardCoinSourceItem["id"];
  label: string;
  barColorClass: string;
  dotColorClass: string;
}

export const DASHBOARD_COIN_SOURCES_META: readonly DashboardCoinSourceMeta[] = [
  {
    id: "missions",
    label: "Bài tập",
    barColorClass: "bg-blue-500",
    dotColorClass: "bg-blue-500",
  },
  {
    id: "wheel",
    label: "Vòng quay may mắn",
    barColorClass: "bg-purple-500",
    dotColorClass: "bg-purple-500",
  },
  {
    id: "bonus",
    label: "Thưởng nóng & BXH",
    barColorClass: "bg-amber-400",
    dotColorClass: "bg-amber-400",
  },
] as const;

export function getCurrentDashboardPeriod(): DashboardPeriod {
  const { month, year } = getStartOfMonthVietnamISO();
  return { month, year };
}

/**
 * Tạo payload rỗng chuẩn xác cho Dashboard (dùng chung cho cả Server và Client fallback)
 */
export function createEmptyDashboardPayload(
  period: DashboardPeriod = getCurrentDashboardPeriod()
): TeacherDashboardPayload {
  return {
    period,
    kpis: {
      pending_submissions_count: 0,
      active_missions_count: 0,
      pending_rewards_count: 0,
      unsubmitted_students_count: 0,
    },
    recentSubmissions: [],
    attentionStudents: [],
    topStudents: [],
    pendingRewards: [],
    coinBreakdown: {
      total_coins_awarded: 0,
      sources: DASHBOARD_COIN_SOURCES_META.map((meta) => ({
        ...meta,
        coins: 0,
        percent: 0,
      })),
      total_wheel_spins: 0,
      total_exchanged_vnd: 0,
      completed_rewards_count: 0,
    },
  };
}

export const EMPTY_DASHBOARD_PAYLOAD: TeacherDashboardPayload =
  createEmptyDashboardPayload();
