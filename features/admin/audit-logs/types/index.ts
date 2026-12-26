import type {
  CronExecutionStatus,
  CronJobName,
  CronTriggerType,
} from "@/lib/cron/cronLogger";

/**
 * ==============================================================================
 * TYPES: ADMIN SECURITY & ACTIVITY LOGS
 * ==============================================================================
 */

export type AuditLogsTab = "auth" | "activity" | "cron";

export type LogUserRole = "student" | "teacher" | "super_teacher" | "admin";

export type AuthLogAction = "login" | "logout" | "register";

export type AuthLogStatus = "success" | "failed";

export type LogDeviceType = "mobile" | "tablet" | "desktop";

export interface AuthLogItem {
  id: string;
  fullName: string;
  accountIdentifier: string;
  role: LogUserRole;
  action: AuthLogAction;
  status: AuthLogStatus;
  reasonText?: string;
  ipAddress: string;
  location: string;
  deviceType: LogDeviceType;
  timestamp: string;
  relativeTime: string;
}

export type ActivityScope =
  | "account_pin"
  | "class_assignment"
  | "wheel_rewards"
  | "system_settings"
  | "other";

export interface ActivityLogItem {
  id: string;
  actorName: string;
  actorRole: LogUserRole;
  actionLabel: string;
  scope: ActivityScope;
  entityType: string;
  entityId: string | null;
  description: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  ipAddress: string | null;
  location: string;
  deviceType: LogDeviceType | null;
  userAgent: string | null;
  timestamp: string;
  relativeTime: string;
}

export type AuthStatusFilter = "all" | AuthLogStatus;
export type AuthRoleFilter = "all" | LogUserRole;
export type ActivityScopeFilter = "all" | ActivityScope;
export type CronLogStatusFilter = "all" | CronExecutionStatus;
export type CronLogJobFilter = "all" | CronJobName;

export interface CronLogItem {
  id: string;
  jobName: CronJobName;
  triggerType: CronTriggerType;
  triggeredByName: string | null;
  status: CronExecutionStatus;
  affectedCount: number;
  failedCount: number;
  summary: string;
  errorMessage: string | null;
  durationMs: number;
  timestamp: string;
  relativeTime: string;
}

export interface AuditLogsKpiStats {
  totalAuthLogs: number;
  successAuthCount: number;
  failedAuthCount: number;
  totalActivityLogs: number;
  totalCronLogs: number;
}

export interface AuditLogsPaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface AuditLogsQueryParams {
  tab: AuditLogsTab;
  page: number;
  pageSize: number;
  search?: string;
  status?: AuthStatusFilter;
  role?: AuthRoleFilter;
  scope?: ActivityScopeFilter;
  cronStatus?: CronLogStatusFilter;
  cronJob?: CronLogJobFilter;
}

export interface AuditLogsPagePayload {
  tab: AuditLogsTab;
  authLogs: AuthLogItem[];
  activityLogs: ActivityLogItem[];
  cronLogs: CronLogItem[];
  kpiStats: AuditLogsKpiStats;
  pagination: AuditLogsPaginationMeta;
}
