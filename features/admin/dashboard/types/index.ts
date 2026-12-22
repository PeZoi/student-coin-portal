export interface AdminDashboardKpis {
  dau_total_today: number;
  dau_students_today: number;
  dau_teachers_today: number;
  failed_logins_24h: number;
  ai_total_24h: number;
  ai_completed_24h: number;
  ai_failed_24h: number;
  ai_avg_duration_ms_24h: number;
  ai_tokens_24h: number;
  cron_total_7d: number;
  cron_failed_7d: number;
  locked_students_count: number;
  pending_ai_failed_submissions: number;
  pending_exchanges_count: number;
}

export interface AdminCoinEconomyPoint {
  date: string;
  label: string;
  issued: number;
  spent: number;
}

export interface AdminAiHealthPoint {
  date: string;
  label: string;
  completed: number;
  failed: number;
  total_tokens: number;
  avg_duration_ms: number;
}

export interface AdminAuthActivityPoint {
  date: string;
  label: string;
  student_logins: number;
  teacher_logins: number;
  failed_logins: number;
}

export interface AdminDeviceBreakdown {
  mobile: number;
  desktop: number;
  other: number;
}

export interface AdminLatestCronJob {
  job_name: string;
  status: string;
  duration_ms: number | null;
  affected_count: number | null;
  failed_count: number | null;
  summary: string | null;
  error_message: string | null;
  created_at: string;
}

export interface AdminDbSummaryPayload {
  generated_at: string;
  kpis: AdminDashboardKpis;
  coin_economy_daily: AdminCoinEconomyPoint[];
  ai_health_daily: AdminAiHealthPoint[];
  auth_activity_daily: AdminAuthActivityPoint[];
  device_breakdown_30d: AdminDeviceBreakdown;
  latest_cron_jobs: AdminLatestCronJob[];
}

export interface VercelDailyVisitPoint {
  date: string;
  label: string;
  pageviews: number;
  visitors: number;
}

export interface VercelTopPageItem {
  path: string;
  pageviews: number;
  visitors: number;
}

export interface VercelDeviceItem {
  device: string;
  pageviews: number;
  visitors: number;
}

export interface VercelBrowserItem {
  browser: string;
  pageviews: number;
  visitors: number;
}

export interface VercelWebVitalsSummary {
  lcp_ms: number | null;
  inp_ms: number | null;
  cls: number | null;
  fcp_ms: number | null;
  ttfb_ms: number | null;
}

export type VercelAnalyticsStatus = "ok" | "not_configured" | "error";

export interface VercelAnalyticsSummaryPayload {
  status: VercelAnalyticsStatus;
  error_message: string | null;
  total_pageviews_14d: number;
  total_visitors_14d: number;
  active_visitors_1h: number;
  daily_visits: VercelDailyVisitPoint[];
  top_pages: VercelTopPageItem[];
  devices: VercelDeviceItem[];
  browsers: VercelBrowserItem[];
  speed_insights: VercelWebVitalsSummary | null;
  speed_insights_error: string | null;
}

export interface AdminDashboardPayload {
  db: AdminDbSummaryPayload;
  vercel: VercelAnalyticsSummaryPayload;
}
