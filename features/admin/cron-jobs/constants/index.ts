import {
  CronJobOrgJobStatus,
  CronJobOrgJobStatusValue,
  CronJobOrgRequestMethod,
  CronJobOrgRequestMethodValue,
  CronJobOrgSchedule,
} from "@/lib/cron/cronJobOrgClient";

export interface CronStatusMeta {
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  isOk: boolean;
  isError: boolean;
}

export const CRON_JOB_STATUS_META: Record<
  CronJobOrgJobStatusValue,
  CronStatusMeta
> = {
  [CronJobOrgJobStatus.UNKNOWN]: {
    label: "Chưa chạy",
    shortLabel: "Chưa chạy",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    dotClass: "bg-slate-400",
    isOk: false,
    isError: false,
  },
  [CronJobOrgJobStatus.OK]: {
    label: "Thành công",
    shortLabel: "Thành công",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
    isOk: true,
    isError: false,
  },
  [CronJobOrgJobStatus.FAILED_DNS]: {
    label: "Lỗi phân giải DNS",
    shortLabel: "Lỗi DNS",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
    isOk: false,
    isError: true,
  },
  [CronJobOrgJobStatus.FAILED_CONNECT]: {
    label: "Không kết nối được máy chủ",
    shortLabel: "Lỗi kết nối",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
    isOk: false,
    isError: true,
  },
  [CronJobOrgJobStatus.FAILED_HTTP]: {
    label: "Máy chủ trả về mã lỗi HTTP",
    shortLabel: "Lỗi HTTP",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
    isOk: false,
    isError: true,
  },
  [CronJobOrgJobStatus.FAILED_TIMEOUT]: {
    label: "Hết thời gian chờ (Timeout)",
    shortLabel: "Timeout",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
    isOk: false,
    isError: true,
  },
  [CronJobOrgJobStatus.FAILED_SIZE]: {
    label: "Dữ liệu phản hồi quá lớn",
    shortLabel: "Quá dung lượng",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
    isOk: false,
    isError: true,
  },
  [CronJobOrgJobStatus.FAILED_URL]: {
    label: "Đường dẫn URL không hợp lệ",
    shortLabel: "URL lỗi",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
    isOk: false,
    isError: true,
  },
  [CronJobOrgJobStatus.FAILED_INTERNAL]: {
    label: "Lỗi nội bộ từ cron-job.org",
    shortLabel: "Lỗi nội bộ",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
    isOk: false,
    isError: true,
  },
  [CronJobOrgJobStatus.FAILED_UNKNOWN]: {
    label: "Lỗi không xác định",
    shortLabel: "Lỗi lạ",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
    isOk: false,
    isError: true,
  },
  [CronJobOrgJobStatus.FAILED_CHALLENGE]: {
    label: "Bị chặn trang xác minh chống bot",
    shortLabel: "Bị chặn bot",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
    isOk: false,
    isError: true,
  },
};

export const CRON_HTTP_METHODS: {
  value: CronJobOrgRequestMethodValue;
  label: string;
}[] = [
  { value: CronJobOrgRequestMethod.GET, label: "GET" },
  { value: CronJobOrgRequestMethod.POST, label: "POST" },
  { value: CronJobOrgRequestMethod.PUT, label: "PUT" },
  { value: CronJobOrgRequestMethod.PATCH, label: "PATCH" },
  { value: CronJobOrgRequestMethod.DELETE, label: "DELETE" },
  { value: CronJobOrgRequestMethod.HEAD, label: "HEAD" },
  { value: CronJobOrgRequestMethod.OPTIONS, label: "OPTIONS" },
];

export const CRON_HTTP_METHOD_NAMES: Record<
  CronJobOrgRequestMethodValue,
  string
> = {
  [CronJobOrgRequestMethod.GET]: "GET",
  [CronJobOrgRequestMethod.POST]: "POST",
  [CronJobOrgRequestMethod.OPTIONS]: "OPTIONS",
  [CronJobOrgRequestMethod.HEAD]: "HEAD",
  [CronJobOrgRequestMethod.PUT]: "PUT",
  [CronJobOrgRequestMethod.DELETE]: "DELETE",
  [CronJobOrgRequestMethod.TRACE]: "TRACE",
  [CronJobOrgRequestMethod.CONNECT]: "CONNECT",
  [CronJobOrgRequestMethod.PATCH]: "PATCH",
};

export const CRON_INTERVAL_OPTIONS: { value: string; label: string }[] = [
  { value: "m1", label: "1 phút" },
  { value: "m2", label: "2 phút" },
  { value: "m5", label: "5 phút" },
  { value: "m10", label: "10 phút" },
  { value: "m15", label: "15 phút" },
  { value: "m30", label: "30 phút" },
  { value: "h1", label: "1 giờ" },
  { value: "h2", label: "2 giờ" },
  { value: "h3", label: "3 giờ" },
  { value: "h4", label: "4 giờ" },
  { value: "h6", label: "6 giờ" },
  { value: "h8", label: "8 giờ" },
  { value: "h12", label: "12 giờ" },
];

export const CRON_TIMEZONE_OPTIONS: { value: string; label: string }[] = [
  { value: "Asia/Ho_Chi_Minh", label: "Asia/Ho_Chi_Minh (GMT+7 Việt Nam)" },
  { value: "Asia/Bangkok", label: "Asia/Bangkok (GMT+7)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (GMT+8)" },
  { value: "UTC", label: "UTC (GMT+0)" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo (GMT+9)" },
  { value: "America/New_York", label: "America/New_York" },
  { value: "Europe/London", label: "Europe/London" },
];

export const VIETNAM_MONTH_LABELS: { value: number; label: string }[] = [
  { value: 1, label: "Tháng 1" },
  { value: 2, label: "Tháng 2" },
  { value: 3, label: "Tháng 3" },
  { value: 4, label: "Tháng 4" },
  { value: 5, label: "Tháng 5" },
  { value: 6, label: "Tháng 6" },
  { value: 7, label: "Tháng 7" },
  { value: 8, label: "Tháng 8" },
  { value: 9, label: "Tháng 9" },
  { value: 10, label: "Tháng 10" },
  { value: 11, label: "Tháng 11" },
  { value: 12, label: "Tháng 12" },
];

export interface CronQuickPreset {
  id: string;
  label: string;
  title: string;
  path: string;
  requestMethod: CronJobOrgRequestMethodValue;
  intervalValue: string;
  mode: "interval" | "daily";
  dailyHour: number;
  dailyMinute: number;
  description: string;
}

export const INTERNAL_CRON_QUICK_PRESETS: CronQuickPreset[] = [
  {
    id: "cleanup-data",
    label: "Dọn dẹp dữ liệu cũ (03:00 hàng ngày)",
    title: "Dọn dẹp dữ liệu cũ hệ thống",
    path: "/api/cron/cleanup-data",
    requestMethod: CronJobOrgRequestMethod.POST,
    mode: "daily",
    intervalValue: "h1",
    dailyHour: 3,
    dailyMinute: 0,
    description:
      "Xóa ảnh bài làm quá hạn trên Cloudflare R2, thông báo, log đăng nhập, log hệ thống & log AI.",
  },
  {
    id: "retry-ai-grading",
    label: "Chấm lại bài AI lỗi/kẹt (Mỗi 5 phút)",
    title: "Chấm lại bài AI bị lỗi hoặc kẹt",
    path: "/api/cron/retry-ai-grading",
    requestMethod: CronJobOrgRequestMethod.POST,
    mode: "interval",
    intervalValue: "m5",
    dailyHour: 0,
    dailyMinute: 0,
    description:
      "Tự động quét và chấm lại tối đa 3 lần đối với bài nộp bị lỗi/kẹt khi chấm AI.",
  },
  {
    id: "close-leaderboard",
    label: "Chốt sổ Bảng xếp hạng (Mỗi 1 giờ)",
    title: "Chốt bảng xếp hạng",
    path: "/api/cron/close-leaderboard",
    requestMethod: CronJobOrgRequestMethod.POST,
    mode: "interval",
    intervalValue: "h1",
    dailyHour: 23,
    dailyMinute: 55,
    description:
      "Kiểm tra lịch chốt sổ Bảng xếp hạng tháng và trao thưởng tự động.",
  },
  {
    id: "send-scheduled-reports",
    label: "Gửi báo cáo email tự động (Mỗi 1 giờ)",
    title: "Gửi báo cáo email tự động",
    path: "/api/cron/send-scheduled-reports",
    requestMethod: CronJobOrgRequestMethod.POST,
    mode: "interval",
    intervalValue: "h1",
    dailyHour: 8,
    dailyMinute: 0,
    description:
      "Quét mỗi giờ một lần các lịch cấu hình báo cáo email đến giờ thực thi, tổng hợp dữ liệu thật và gửi HTML kèm file Excel qua Gmail SMTP.",
  },
];

export const DEFAULT_CRON_SCHEDULE: CronJobOrgSchedule = {
  timezone: "Asia/Ho_Chi_Minh",
  expiresAt: 0,
  hours: [-1],
  mdays: [-1],
  minutes: [0],
  months: [-1],
  wdays: [-1],
};
