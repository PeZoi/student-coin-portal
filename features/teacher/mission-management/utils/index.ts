import { toValidDate, formatDate, parseDateTime } from "@/lib/date";
import { MISSION_DATE_FORMATS, MISSION_DEFAULTS } from "../constants";

export { normalizeText, getInitials, onlyNumberKeyDown } from "@/lib/utils";
export { formatDate, parseDateTime };

/**
 * Kiểm tra xem bài tập đã quá hạn nộp (`due_at`) hay chưa
 */
export function isMissionExpired(
  dueAt: string,
  referenceNowMs: number = Date.now()
): boolean {
  const date = toValidDate(dueAt);
  if (!date) return false;
  return date.getTime() < referenceNowMs;
}

/**
 * Kiểm tra xem bài tập đã hết hạn quá số ngày cho phép nộp bù (`graceDays`) để chuyển sang Lưu trữ hay chưa
 */
export function isMissionExpiredOverOneWeek(
  dueAt: string,
  graceDays: number = MISSION_DEFAULTS.LATE_SUBMISSION_GRACE_DAYS,
  referenceNowMs: number = Date.now()
): boolean {
  const date = toValidDate(dueAt);
  if (!date) return false;
  const graceMs = Math.max(0, graceDays) * 24 * 60 * 60 * 1000;
  return referenceNowMs - date.getTime() > graceMs;
}

/**
 * Format hiển thị khoảng xu thưởng từ `min_reward_coins` đến `max_reward_coins`
 */
export function formatRewardCoinsLabel(
  minCoins: number,
  maxCoins: number
): string {
  if (minCoins === maxCoins || minCoins <= 0) {
    return `+${maxCoins.toLocaleString("vi-VN")}`;
  }
  return `+${minCoins.toLocaleString("vi-VN")} ~ ${maxCoins.toLocaleString("vi-VN")}`;
}

/**
 * Phân tích thông tin hạn nộp (`due_at`) để hiển thị nhãn thời gian và mức độ khẩn cấp
 */
export function getMissionDeadlineMeta(
  dueAt: string,
  isActive: boolean,
  isDeleted: boolean,
  graceDays: number = MISSION_DEFAULTS.LATE_SUBMISSION_GRACE_DAYS,
  referenceNowMs: number = Date.now()
): {
  formattedDate: string;
  formattedTime: string;
  relativeLabel: string;
  urgency: "normal" | "soon" | "expired" | "archived" | "inactive";
} {
  const date = toValidDate(dueAt);
  if (!date) {
    return {
      formattedDate: "-",
      formattedTime: "--:--",
      relativeLabel: "Chưa đặt hạn",
      urgency: "inactive",
    };
  }

  const formattedDate = formatDate(date, MISSION_DATE_FORMATS.DATE_ONLY);
  const formattedTime = formatDate(date, MISSION_DATE_FORMATS.TIME_ONLY);

  if (isDeleted || !isActive) {
    return {
      formattedDate,
      formattedTime,
      relativeLabel: isDeleted ? "Đã xóa" : "Đang tạm đóng",
      urgency: "inactive",
    };
  }

  if (isMissionExpiredOverOneWeek(dueAt, graceDays, referenceNowMs)) {
    return {
      formattedDate,
      formattedTime,
      relativeLabel: "Đã lưu trữ (Đóng nhận bài)",
      urgency: "archived",
    };
  }

  const diffMs = date.getTime() - referenceNowMs;
  if (diffMs < 0) {
    return {
      formattedDate,
      formattedTime,
      relativeLabel: "Đã quá hạn nộp",
      urgency: "expired",
    };
  }

  const totalMinutes = Math.max(1, Math.floor(diffMs / (1000 * 60)));
  const diffHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  if (diffHours < 24) {
    const timeDetail =
      diffHours > 0
        ? remainingMinutes > 0
          ? `${diffHours} giờ ${remainingMinutes} phút`
          : `${diffHours} giờ`
        : `${remainingMinutes} phút`;
    return {
      formattedDate,
      formattedTime,
      relativeLabel: `Còn ${timeDetail}`,
      urgency: "soon",
    };
  }

  const diffDays = Math.ceil(diffHours / 24);
  return {
    formattedDate,
    formattedTime,
    relativeLabel: `Còn ${diffDays} ngày`,
    urgency: "normal",
  };
}

/**
 * Lấy hạn chót nộp bài mặc định: đúng 2 ngày kể từ hôm nay, giữ nguyên giờ phút hiện tại
 */
export function getDefaultMissionDueDate(): string {
  const defaultDate = new Date();
  defaultDate.setDate(
    defaultDate.getDate() + MISSION_DEFAULTS.DEFAULT_DUE_OFFSET_DAYS
  );
  return formatDate(defaultDate, MISSION_DATE_FORMATS.DATETIME_LOCAL);
}

/**
 * Chuyển đổi chuỗi ISO sang định dạng chuẩn (`yyyy-MM-ddTHH:mm`).
 */
export function toDatetimeLocalValue(isoString?: string | null): string {
  const date = isoString ? toValidDate(isoString) : null;
  if (!date) {
    return getDefaultMissionDueDate();
  }
  return formatDate(date, MISSION_DATE_FORMATS.DATETIME_LOCAL);
}
