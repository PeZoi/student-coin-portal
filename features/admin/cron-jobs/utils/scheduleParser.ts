import { CronJobOrgSchedule } from "@/lib/cron/cronJobOrgClient";
import { CronScheduleMode } from "../types";

export interface ParsedUiSchedule {
  mode: CronScheduleMode;
  intervalValue: string;
  dailyHour: number;
  dailyMinute: number;
  monthlyDay: number;
  monthlyHour: number;
  monthlyMinute: number;
  yearlyDay: number;
  yearlyMonth: number;
  yearlyHour: number;
  yearlyMinute: number;
}

function isEvery(arr: number[]): boolean {
  return arr.length === 1 && arr[0] === -1;
}

function buildSteppedValues(step: number, maxExclusive: number): number[] {
  const values: number[] = [];
  for (let i = 0; i < maxExclusive; i += step) {
    values.push(i);
  }
  return values;
}

function detectStep(values: number[], maxExclusive: number): number | null {
  if (values.length === 1 && values[0] === -1) return 1;
  if (values.length < 2) return null;
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted[0] !== 0) return null;
  const step = sorted[1] - sorted[0];
  if (step <= 0) return null;
  const expected = buildSteppedValues(step, maxExclusive);
  if (expected.length !== sorted.length) return null;
  return expected.every((v, idx) => v === sorted[idx]) ? step : null;
}

/**
 * Chuyển đổi đối tượng JobSchedule của cron-job.org sang các lựa chọn UI tiếng Việt
 */
export function parseOrgScheduleToUi(
  schedule: CronJobOrgSchedule
): ParsedUiSchedule {
  const base: ParsedUiSchedule = {
    mode: "custom",
    intervalValue: "h1",
    dailyHour: 0,
    dailyMinute: 0,
    monthlyDay: 1,
    monthlyHour: 0,
    monthlyMinute: 0,
    yearlyDay: 1,
    yearlyMonth: 1,
    yearlyHour: 0,
    yearlyMinute: 0,
  };

  const allMdays = isEvery(schedule.mdays);
  const allMonths = isEvery(schedule.months);
  const allWdays = isEvery(schedule.wdays);

  if (allMdays && allMonths && allWdays) {
    // 1. Mỗi X phút
    if (isEvery(schedule.hours)) {
      const minStep = detectStep(schedule.minutes, 60);
      if (minStep && [1, 2, 5, 10, 15, 30].includes(minStep)) {
        return { ...base, mode: "interval", intervalValue: `m${minStep}` };
      }
    }

    // 2. Mỗi X giờ
    if (schedule.minutes.length === 1 && schedule.minutes[0] === 0) {
      const hourStep = detectStep(schedule.hours, 24);
      if (hourStep && [1, 2, 3, 4, 6, 8, 12].includes(hourStep)) {
        return { ...base, mode: "interval", intervalValue: `h${hourStep}` };
      }
    }

    // 3. Hàng ngày lúc HH:mm
    if (
      schedule.hours.length === 1 &&
      schedule.hours[0] >= 0 &&
      schedule.minutes.length === 1 &&
      schedule.minutes[0] >= 0
    ) {
      return {
        ...base,
        mode: "daily",
        dailyHour: schedule.hours[0],
        dailyMinute: schedule.minutes[0],
      };
    }
  }

  // 4. Hàng tháng vào ngày D lúc HH:mm
  if (
    allMonths &&
    allWdays &&
    schedule.mdays.length === 1 &&
    schedule.mdays[0] >= 1 &&
    schedule.hours.length === 1 &&
    schedule.hours[0] >= 0 &&
    schedule.minutes.length === 1 &&
    schedule.minutes[0] >= 0
  ) {
    return {
      ...base,
      mode: "monthly",
      monthlyDay: schedule.mdays[0],
      monthlyHour: schedule.hours[0],
      monthlyMinute: schedule.minutes[0],
    };
  }

  // 5. Hàng năm vào ngày D tháng M lúc HH:mm
  if (
    allWdays &&
    schedule.months.length === 1 &&
    schedule.months[0] >= 1 &&
    schedule.mdays.length === 1 &&
    schedule.mdays[0] >= 1 &&
    schedule.hours.length === 1 &&
    schedule.hours[0] >= 0 &&
    schedule.minutes.length === 1 &&
    schedule.minutes[0] >= 0
  ) {
    return {
      ...base,
      mode: "yearly",
      yearlyDay: schedule.mdays[0],
      yearlyMonth: schedule.months[0],
      yearlyHour: schedule.hours[0],
      yearlyMinute: schedule.minutes[0],
    };
  }

  return base;
}

/**
 * Tạo JobSchedule từ lựa chọn Interval nhanh (m1..m30, h1..h12)
 */
export function buildIntervalSchedule(
  intervalValue: string,
  timezone: string,
  expiresAt: number
): CronJobOrgSchedule {
  const unit = intervalValue[0];
  const step = Math.max(1, Number(intervalValue.slice(1)) || 1);

  if (unit === "m") {
    return {
      timezone,
      expiresAt,
      minutes: step === 1 ? [-1] : buildSteppedValues(step, 60),
      hours: [-1],
      mdays: [-1],
      months: [-1],
      wdays: [-1],
    };
  }

  return {
    timezone,
    expiresAt,
    minutes: [0],
    hours: step === 1 ? [-1] : buildSteppedValues(step, 24),
    mdays: [-1],
    months: [-1],
    wdays: [-1],
  };
}

function formatPartToCronField(arr: number[], maxExclusive: number): string {
  if (isEvery(arr)) return "*";
  const step = detectStep(arr, maxExclusive);
  if (step && step > 1) return `*/${step}`;
  return [...arr].sort((a, b) => a - b).join(",");
}

/**
 * Định dạng JobSchedule thành biểu thức Crontab 5 trường chuẩn (phút giờ ngày tháng thứ)
 */
export function scheduleToCrontabExpression(
  schedule: CronJobOrgSchedule
): string {
  const minField = formatPartToCronField(schedule.minutes, 60);
  const hourField = formatPartToCronField(schedule.hours, 24);
  const mdayField = isEvery(schedule.mdays)
    ? "*"
    : [...schedule.mdays].sort((a, b) => a - b).join(",");
  const monthField = isEvery(schedule.months)
    ? "*"
    : [...schedule.months].sort((a, b) => a - b).join(",");
  const wdayField = isEvery(schedule.wdays)
    ? "*"
    : [...schedule.wdays].sort((a, b) => a - b).join(",");

  return `${minField} ${hourField} ${mdayField} ${monthField} ${wdayField}`;
}

function parseCronFieldToken(
  token: string,
  min: number,
  max: number
): number[] | null {
  const trimmed = token.trim();
  if (!trimmed) return null;
  if (trimmed === "*") return [-1];

  const stepMatch = trimmed.match(/^\*\/(\d+)$/);
  if (stepMatch) {
    const step = Number(stepMatch[1]);
    if (!Number.isInteger(step) || step < 1 || step > max) return null;
    const out: number[] = [];
    for (let v = min; v <= max; v += step) {
      out.push(v);
    }
    return out.length > 0 ? out : null;
  }

  const values = new Set<number>();
  for (const part of trimmed.split(",")) {
    const clean = part.trim();
    const rangeMatch = clean.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < min || end > max || start > end) return null;
      for (let v = start; v <= end; v++) values.add(v);
      continue;
    }

    if (/^\d+$/.test(clean)) {
      const num = Number(clean);
      if (num < min || num > max) return null;
      values.add(num);
      continue;
    }

    return null;
  }

  return values.size > 0 ? Array.from(values).sort((a, b) => a - b) : null;
}

/**
 * Phân tích biểu thức Crontab 5 trường sang JobSchedule (trả null nếu biểu thức sai cú pháp)
 */
export function parseCrontabExpressionToSchedule(
  expr: string,
  baseSchedule: CronJobOrgSchedule
): CronJobOrgSchedule | null {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return null;

  const minutes = parseCronFieldToken(parts[0], 0, 59);
  const hours = parseCronFieldToken(parts[1], 0, 23);
  const mdays = parseCronFieldToken(parts[2], 1, 31);
  const months = parseCronFieldToken(parts[3], 1, 12);
  const wdays = parseCronFieldToken(parts[4], 0, 6);

  if (!minutes || !hours || !mdays || !months || !wdays) return null;

  return {
    ...baseSchedule,
    minutes,
    hours,
    mdays,
    months,
    wdays,
  };
}

/**
 * Mô tả lịch chạy bằng tiếng Việt dễ hiểu cho bảng danh sách Cronjob
 */
export function describeCronScheduleVi(schedule: CronJobOrgSchedule): string {
  const parsed = parseOrgScheduleToUi(schedule);
  const pad = (n: number) => String(n).padStart(2, "0");

  switch (parsed.mode) {
    case "interval": {
      const unit = parsed.intervalValue[0] === "m" ? "phút" : "giờ";
      const val = parsed.intervalValue.slice(1);
      return `Mỗi ${val} ${unit}`;
    }
    case "daily":
      return `Hàng ngày lúc ${pad(parsed.dailyHour)}:${pad(parsed.dailyMinute)}`;
    case "monthly":
      return `Ngày ${parsed.monthlyDay} hàng tháng (${pad(parsed.monthlyHour)}:${pad(parsed.monthlyMinute)})`;
    case "yearly":
      return `${pad(parsed.yearlyDay)}/${pad(parsed.yearlyMonth)} hàng năm (${pad(parsed.yearlyHour)}:${pad(parsed.yearlyMinute)})`;
    default:
      return `Tùy chỉnh (${scheduleToCrontabExpression(schedule)})`;
  }
}

/**
 * Chuyển số expiresAt của cron-job.org (YYYYMMDDhhmmss) sang chuỗi datetime-local ("YYYY-MM-DDTHH:mm")
 */
export function expiresAtIntToInputValue(expiresAt: number): string {
  if (!expiresAt || expiresAt <= 0) return "";
  const str = String(expiresAt).padStart(14, "0");
  if (str.length !== 14) return "";
  return `${str.slice(0, 4)}-${str.slice(4, 6)}-${str.slice(6, 8)}T${str.slice(8, 10)}:${str.slice(10, 12)}`;
}

/**
 * Chuyển chuỗi datetime-local ("YYYY-MM-DDTHH:mm") sang số nguyên YYYYMMDDhhmmss
 */
export function inputValueToExpiresAtInt(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return 0;
  return Number(`${match[1]}${match[2]}${match[3]}${match[4]}${match[5]}00`);
}

function getZonedDateParts(
  date: Date,
  timezone: string
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const map = new Map(parts.map((p) => [p.type, p.value]));
    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const rawHour = Number(map.get("hour") ?? 0);
    return {
      year: Number(map.get("year") ?? 1970),
      month: Number(map.get("month") ?? 1),
      day: Number(map.get("day") ?? 1),
      hour: rawHour === 24 ? 0 : rawHour,
      minute: Number(map.get("minute") ?? 0),
      weekday: weekdayMap[map.get("weekday") ?? "Sun"] ?? 0,
    };
  } catch {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      weekday: date.getUTCDay(),
    };
  }
}

/**
 * Dự đoán N lần chạy tiếp theo dựa trên JobSchedule & múi giờ (hiển thị ngay khi chỉnh sửa lịch)
 */
export function computeNextExecutions(
  schedule: CronJobOrgSchedule,
  count: number = 5
): string[] {
  const results: string[] = [];
  const startMs = Math.ceil(Date.now() / 60_000) * 60_000;
  const maxMinutesToScan = 60 * 24 * 35; // Quét tối đa 35 ngày tới

  const minSet = isEvery(schedule.minutes) ? null : new Set(schedule.minutes);
  const hourSet = isEvery(schedule.hours) ? null : new Set(schedule.hours);
  const mdaySet = isEvery(schedule.mdays) ? null : new Set(schedule.mdays);
  const monthSet = isEvery(schedule.months) ? null : new Set(schedule.months);
  const wdaySet = isEvery(schedule.wdays) ? null : new Set(schedule.wdays);

  const displayFormatter = (() => {
    try {
      return new Intl.DateTimeFormat("vi-VN", {
        timeZone: schedule.timezone,
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    } catch {
      return new Intl.DateTimeFormat("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    }
  })();

  // Nếu là lịch hàng năm (chỉ có 1 tháng không thuộc 35 ngày tới), tính trực tiếp năm hiện tại/năm sau
  if (
    monthSet &&
    monthSet.size === 1 &&
    mdaySet &&
    mdaySet.size === 1 &&
    hourSet &&
    hourSet.size === 1 &&
    minSet &&
    minSet.size === 1
  ) {
    const nowParts = getZonedDateParts(new Date(), schedule.timezone);
    const targetMonth = Array.from(monthSet)[0];
    const targetDay = Array.from(mdaySet)[0];
    const targetHour = Array.from(hourSet)[0];
    const targetMinute = Array.from(minSet)[0];
    const pad = (n: number) => String(n).padStart(2, "0");

    let startYear = nowParts.year;
    const currentKey =
      nowParts.month * 1000000 +
      nowParts.day * 10000 +
      nowParts.hour * 100 +
      nowParts.minute;
    const targetKey =
      targetMonth * 1000000 +
      targetDay * 10000 +
      targetHour * 100 +
      targetMinute;
    if (targetKey <= currentKey) startYear += 1;

    for (let i = 0; i < count; i++) {
      results.push(
        `${pad(targetDay)}/${pad(targetMonth)}/${startYear + i} lúc ${pad(targetHour)}:${pad(targetMinute)}`
      );
    }
    return results;
  }

  for (let offsetMin = 0; offsetMin < maxMinutesToScan; offsetMin++) {
    const candidate = new Date(startMs + offsetMin * 60_000);
    const p = getZonedDateParts(candidate, schedule.timezone);

    if (schedule.expiresAt > 0) {
      const candidateStamp =
        p.year * 10_000_000_000 +
        p.month * 100_000_000 +
        p.day * 1_000_000 +
        p.hour * 10_000 +
        p.minute * 100;
      if (candidateStamp > schedule.expiresAt) break;
    }

    if (minSet && !minSet.has(p.minute)) continue;
    if (hourSet && !hourSet.has(p.hour)) continue;
    if (monthSet && !monthSet.has(p.month)) continue;
    if (mdaySet && !mdaySet.has(p.day)) continue;
    if (wdaySet && !wdaySet.has(p.weekday)) continue;

    results.push(displayFormatter.format(candidate));
    if (results.length >= count) break;
  }

  return results;
}
