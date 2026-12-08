import {
  CronJobOrgHistoryDetail,
  CronJobOrgHistoryItem,
  CronJobOrgRequestMethodValue,
  CronJobOrgSchedule,
  CronJobOrgSummary,
} from "@/lib/cron/cronJobOrgClient";

export type CronJobStatusFilter = "all" | "enabled" | "disabled" | "failing";

export type CronScheduleMode =
  | "interval"
  | "daily"
  | "monthly"
  | "yearly"
  | "custom";

export interface CronJobsKpiSummary {
  totalJobs: number;
  enabledJobs: number;
  disabledJobs: number;
  healthyJobs: number;
  failingJobs: number;
  successRatePercent: number;
  avgDurationMs: number;
  nextExecutionUnix: number | null;
}

export interface AdminCronJobsPayload {
  jobs: CronJobOrgSummary[];
  someFailed: boolean;
  kpiSummary: CronJobsKpiSummary;
  errorMessage?: string | null;
}

export interface CronJobHeaderPair {
  id: string;
  key: string;
  value: string;
}

export interface CronJobFormState {
  title: string;
  url: string;
  enabled: boolean;
  saveResponses: boolean;
  schedule: CronJobOrgSchedule;
  requestMethod: CronJobOrgRequestMethodValue;
  requestTimeout: number;
  redirectSuccess: boolean;
  authEnable: boolean;
  authUser: string;
  authPassword: string;
  headers: CronJobHeaderPair[];
  useSystemCronSecret: boolean;
  body: string;
  onFailure: boolean;
  onFailureCount: number;
  onSuccess: boolean;
  onDisable: boolean;
}

export interface CronJobTestRunResult {
  ok: boolean;
  httpStatus: number;
  statusText: string;
  durationMs: number;
  responseHeaders: Record<string, string>;
  responseBodyPreview: string;
  errorMessage?: string | null;
}

export interface CronJobHistoryPayload {
  history: CronJobOrgHistoryItem[];
  predictions: number[];
}

export type CronJobHistoryDetailItem = CronJobOrgHistoryDetail;
