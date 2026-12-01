import { format, parseISO } from "date-fns";
import { vi } from "date-fns/locale";

export const VIETNAM_TIME_ZONE = "Asia/Ho_Chi_Minh" as const;

/**
 * Tạo đối tượng Date mang giá trị giờ/ngày theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7)
 * giúp `date-fns/format` cho ra kết quả đồng nhất dù chạy trên Server (UTC+0) hay Client.
 */
export function toVietnamWallClockDate(date: Date): Date {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: VIETNAM_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const readPart = (type: Intl.DateTimeFormatPartTypes, fallback: number) => {
    const val = Number(parts.find((p) => p.type === type)?.value);
    return Number.isFinite(val) ? val : fallback;
  };

  return new Date(
    readPart("year", date.getFullYear()),
    (readPart("month", date.getMonth() + 1) || 1) - 1,
    readPart("day", date.getDate()),
    readPart("hour", date.getHours()) % 24,
    readPart("minute", date.getMinutes()),
    readPart("second", date.getSeconds())
  );
}

/**
 * Chuyển đổi an toàn chuỗi ISO hoặc Date thành đối tượng Date
 */
export function toValidDate(dateInput: string | Date): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date) return isNaN(dateInput.getTime()) ? null : dateInput;
  try {
    const parsed = parseISO(dateInput);
    return isNaN(parsed.getTime()) ? new Date(dateInput) : parsed;
  } catch {
    const fallback = new Date(dateInput);
    return isNaN(fallback.getTime()) ? null : fallback;
  }
}

/**
 * Format ngày an toàn (mặc định: "dd/MM/yyyy", ví dụ: "06/11/2026")
 * - Nếu chuỗi đã là dạng dd/MM/yyyy thì trả về ngay
 * - Nếu là Date hoặc ISO string thì format theo pattern
 * - Nếu null, undefined hoặc không hợp lệ thì trả về fallback (mặc định: "-")
 */
export function formatDate(
  dateInput?: string | Date | null,
  pattern = "dd/MM/yyyy",
  fallback = "-"
): string {
  if (!dateInput) return fallback;
  if (typeof dateInput === "string" && /^\d{2}\/\d{2}\/\d{4}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const date = toValidDate(dateInput);
  if (!date) return fallback;
  try {
    return format(toVietnamWallClockDate(date), pattern, { locale: vi });
  } catch {
    return fallback;
  }
}

/**
 * Format đầy đủ ngày giờ theo múi giờ Việt Nam (mặc định: "HH:mm dd/MM/yyyy")
 */
export function formatDateTime(
  dateInput?: string | Date | null,
  pattern = "HH:mm dd/MM/yyyy",
  fallback = "-"
): string {
  return formatDate(dateInput, pattern, fallback);
}

/**
 * Format ngày giờ thành chuỗi ngắn gọn nhất có thể (ví dụ: "08:00 27/10" hoặc "27/10")
 * Đảm bảo tính nhất quán (deterministic) giữa Server SSR và Client Hydration,
 * tránh các lỗi Next.js unstable value (Date.now()) trong quá trình prerendering.
 */
export function formatShortDateTime(
  dateInput: string | Date,
  options?: { showTime?: boolean; fallback?: string }
): string {
  const { showTime = true, fallback = "Chưa rõ" } = options || {};
  const date = toValidDate(dateInput);
  if (!date) return fallback;

  const vnDate = toVietnamWallClockDate(date);
  if (!showTime) {
    return format(vnDate, "dd/MM", { locale: vi });
  }

  return format(vnDate, "HH:mm dd/MM", { locale: vi });
}

/**
 * Format chỉ ngày ngắn gọn: dd/MM
 */
export function formatShortDate(dateInput: string | Date, fallback = "Chưa rõ"): string {
  return formatShortDateTime(dateInput, { showTime: false, fallback });
}

/**
 * Phân tích chuỗi ngày tháng định dạng "dd/MM/yyyy" hoặc ISO sang timestamp mili-giây để sắp xếp
 * Trả về -1 nếu không phân tích được
 */
export function parseDate(dateStr?: string | null): number {
  if (!dateStr) return -1;
  const trimmed = dateStr.trim();
  const parts = trimmed.split("/");
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d.getTime();
  }
  const iso = new Date(trimmed);
  if (!isNaN(iso.getTime())) return iso.getTime();
  return -1;
}

/**
 * Phân tích chuỗi ngày giờ định dạng "HH:mm dd/MM/yyyy", "dd/MM/yyyy" hoặc ISO sang timestamp mili-giây để sắp xếp
 */
export function parseDateTime(dateTimeStr?: string | null): number {
  if (!dateTimeStr) return -1;
  const trimmed = dateTimeStr.trim();
  const spaceParts = trimmed.split(/\s+/);
  if (spaceParts.length === 2) {
    const [timePart, datePart] = spaceParts;
    const [hourStr, minStr] = timePart.split(":");
    const dateParts = datePart.split("/");
    if (dateParts.length === 3) {
      const day = parseInt(dateParts[0], 10);
      const month = parseInt(dateParts[1], 10) - 1;
      const year = parseInt(dateParts[2], 10);
      const hour = parseInt(hourStr || "0", 10);
      const minute = parseInt(minStr || "0", 10);
      const d = new Date(year, month, day, hour, minute);
      if (!isNaN(d.getTime())) return d.getTime();
    }
  }
  return parseDate(trimmed);
}

/**
 * Lấy tháng và năm hiện tại theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)
 */
export function getCurrentVietnamMonthYear(
  dateInput: Date = new Date()
): { month: number; year: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "numeric",
  }).formatToParts(dateInput);

  const month =
    Number(parts.find((p) => p.type === "month")?.value) ||
    dateInput.getMonth() + 1;
  const year =
    Number(parts.find((p) => p.type === "year")?.value) ||
    dateInput.getFullYear();

  return { month, year };
}

/**
 * Lấy ngày trong tháng hiện tại (1-31) theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)
 */
export function getCurrentVietnamDayOfMonth(
  dateInput: Date = new Date()
): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "numeric",
  }).formatToParts(dateInput);

  const day = Number(parts.find((p) => p.type === "day")?.value);
  return Number.isFinite(day) && day >= 1 && day <= 31
    ? day
    : dateInput.getDate();
}

/**
 * Lấy mốc thời gian bắt đầu tháng (00:00:00 ngày 1 theo múi giờ Việt Nam GMT+7 = 17:00:00 ngày cuối tháng trước UTC)
 * Trả về chuỗi ISO string chuẩn để truy vấn Database và thông tin tháng/năm hiện tại
 */
export function getStartOfMonthVietnamISO(
  dateInput: Date = new Date()
): { startOfMonthISO: string; month: number; year: number } {
  const { month, year } = getCurrentVietnamMonthYear(dateInput);
  return {
    startOfMonthISO: getMonthStartVietnamISO(month, year),
    month,
    year,
  };
}

/**
 * Lấy mốc thời gian bắt đầu của một tháng cụ thể (00:00:00 ngày 1 theo GMT+7) dưới dạng ISO string
 */
export function getMonthStartVietnamISO(month: number, year: number): string {
  const utcMillis =
    Date.UTC(year, month - 1, 1, 0, 0, 0, 0) - 7 * 60 * 60 * 1000;
  return new Date(utcMillis).toISOString();
}

/**
 * Tính tháng/năm liền trước
 */
export function getPreviousMonthYear(
  month: number,
  year: number
): { month: number; year: number } {
  if (month === 1) return { month: 12, year: year - 1 };
  return { month: month - 1, year };
}

/**
 * Tính tháng/năm liền sau
 */
export function getNextMonthYear(
  month: number,
  year: number
): { month: number; year: number } {
  if (month === 12) return { month: 1, year: year + 1 };
  return { month: month + 1, year };
}

/**
 * Lấy đầy đủ năm, tháng, ngày, giờ, phút hiện tại theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, GMT+7)
 */
export function getCurrentVietnamDateTimeParts(dateInput: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(dateInput);

  const readPart = (type: Intl.DateTimeFormatPartTypes, fallback: number) => {
    const val = Number(parts.find((p) => p.type === type)?.value);
    return Number.isFinite(val) ? val : fallback;
  };

  return {
    year: readPart("year", dateInput.getFullYear()),
    month: readPart("month", dateInput.getMonth() + 1),
    day: readPart("day", dateInput.getDate()),
    hour: readPart("hour", dateInput.getHours()) % 24,
    minute: readPart("minute", dateInput.getMinutes()),
  };
}


