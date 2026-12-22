import { AdminDbSummaryPayload, VercelAnalyticsSummaryPayload } from "../types";

export const ADMIN_DASHBOARD_EMPTY_DB: AdminDbSummaryPayload = {
  generated_at: "",
  kpis: {
    dau_total_today: 0,
    dau_students_today: 0,
    dau_teachers_today: 0,
    failed_logins_24h: 0,
    ai_total_24h: 0,
    ai_completed_24h: 0,
    ai_failed_24h: 0,
    ai_avg_duration_ms_24h: 0,
    ai_tokens_24h: 0,
    cron_total_7d: 0,
    cron_failed_7d: 0,
    locked_students_count: 0,
    pending_ai_failed_submissions: 0,
    pending_exchanges_count: 0,
  },
  coin_economy_daily: [],
  ai_health_daily: [],
  auth_activity_daily: [],
  device_breakdown_30d: { mobile: 0, desktop: 0, other: 0 },
  latest_cron_jobs: [],
};

export const ADMIN_DASHBOARD_UNCONFIGURED_VERCEL: VercelAnalyticsSummaryPayload = {
  status: "not_configured",
  error_message: null,
  total_pageviews_14d: 0,
  total_visitors_14d: 0,
  active_visitors_1h: 0,
  daily_visits: [],
  top_pages: [],
  devices: [],
  browsers: [],
  speed_insights: null,
  speed_insights_error: null,
};

export const CRON_JOB_LABELS: Record<string, string> = {
  "send-scheduled-reports": "Gửi báo cáo email định kỳ",
  "cleanup-data": "Dọn dẹp dữ liệu định kỳ",
  "cleanup-ai-logs": "Dọn dẹp nhật ký AI",
  "retry-ai-grading": "Chấm lại bài tập AI lỗi",
  "close-leaderboard": "Chốt sổ bảng xếp hạng",
};

export const DEVICE_LABELS: Record<string, string> = {
  mobile: "Điện thoại",
  desktop: "Máy tính",
  tablet: "Máy tính bảng",
  other: "Khác",
};

export const WEB_VITALS_META = [
  {
    key: "lcp_ms" as const,
    label: "LCP",
    desc: "Tải nội dung chính",
    unit: "ms",
    goodMax: 2500,
    needsMax: 4000,
  },
  {
    key: "inp_ms" as const,
    label: "INP",
    desc: "Độ phản hồi tương tác",
    unit: "ms",
    goodMax: 200,
    needsMax: 500,
  },
  {
    key: "cls" as const,
    label: "CLS",
    desc: "Ổn định bố cục",
    unit: "",
    goodMax: 0.1,
    needsMax: 0.25,
  },
  {
    key: "fcp_ms" as const,
    label: "FCP",
    desc: "Hiển thị nội dung đầu",
    unit: "ms",
    goodMax: 1800,
    needsMax: 3000,
  },
  {
    key: "ttfb_ms" as const,
    label: "TTFB",
    desc: "Phản hồi máy chủ",
    unit: "ms",
    goodMax: 800,
    needsMax: 1800,
  },
] as const;

export const ADMIN_DASHBOARD_CHART_COLORS = {
  primary: "#0A62D6",
  emerald: "#10B981",
  amber: "#F59E0B",
  rose: "#EF4444",
  violet: "#7C3AED",
  slate: "#64748B",
} as const;
