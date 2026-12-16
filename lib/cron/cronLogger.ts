import { supabase } from "@/lib/supabase/db";
import { MaybeArray, unwrapFirst } from "@/lib/supabase/helpers";
import { notifyAdminsCronEvent } from "@/lib/notifications/teacherNotificationDispatcher";
import { notifyTelegramCronEvent } from "@/lib/telegram/telegramNotifier";

export type CronJobName =
  | "cleanup-data"
  | "cleanup-ai-logs"
  | "retry-ai-grading"
  | "close-leaderboard"
  | "send-scheduled-reports";

export type CronTriggerType = "cron" | "manual";

export type CronExecutionStatus = "success" | "partial" | "failed";

export interface CronExecutionLogInput {
  jobName: CronJobName;
  triggerType?: CronTriggerType;
  triggeredBy?: string | null;
  status: CronExecutionStatus;
  affectedCount: number;
  failedCount?: number;
  summary: string;
  details?: Record<string, unknown>;
  errorMessage?: string | null;
  durationMs: number;
}

export interface CronExecutionLogItem {
  id: string;
  jobName: CronJobName;
  triggerType: CronTriggerType;
  triggeredByName: string | null;
  status: CronExecutionStatus;
  affectedCount: number;
  failedCount: number;
  summary: string;
  details: Record<string, unknown>;
  errorMessage: string | null;
  durationMs: number;
  createdAt: string;
}

interface CronExecutionRow {
  id: string;
  job_name: string;
  trigger_type: string;
  status: string;
  affected_count: number;
  failed_count: number;
  summary: string;
  details: unknown;
  error_message: string | null;
  duration_ms: number;
  created_at: string;
  users: MaybeArray<{ full_name: string | null }>;
}

/**
 * Ghi nhật ký thực thi Cron Job (chỉ gọi khi có dữ liệu đủ điều kiện xử lý hoặc gặp lỗi)
 * - Bọc try/catch để lỗi ghi log không bao giờ làm sập API Cron chính
 */
export async function logCronExecution(
  input: CronExecutionLogInput
): Promise<void> {
  try {
    const { error } = await supabase.from("cron_execution_logs").insert({
      job_name: input.jobName,
      trigger_type: input.triggerType ?? "cron",
      triggered_by: input.triggeredBy ?? null,
      status: input.status,
      affected_count: Math.max(0, Math.trunc(input.affectedCount)),
      failed_count: Math.max(0, Math.trunc(input.failedCount ?? 0)),
      summary: input.summary,
      details: input.details ?? {},
      error_message: input.errorMessage ?? null,
      duration_ms: Math.max(0, Math.trunc(input.durationMs)),
    });

    if (error) {
      console.error(
        `[CronLogger] Lỗi lưu nhật ký cron [${input.jobName}]:`,
        error.message
      );
    }

    const safeAffected = Math.max(0, Math.trunc(input.affectedCount));
    const safeFailed = Math.max(0, Math.trunc(input.failedCount ?? 0));
    const safeDuration = Math.max(0, Math.trunc(input.durationMs));

    await Promise.all([
      notifyAdminsCronEvent({
        jobName: input.jobName,
        status: input.status,
        summary: input.summary,
        errorMessage: input.errorMessage,
        affectedCount: safeAffected,
        triggeredBy: input.triggeredBy,
      }),
      notifyTelegramCronEvent({
        jobName: input.jobName,
        triggerType: input.triggerType ?? "cron",
        status: input.status,
        summary: input.summary,
        errorMessage: input.errorMessage,
        affectedCount: safeAffected,
        failedCount: safeFailed,
        durationMs: safeDuration,
      }),
    ]);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      `[CronLogger] Ngoại lệ khi lưu nhật ký cron [${input.jobName}]:`,
      error.message
    );
  }
}

/**
 * Lấy danh sách nhật ký thực thi Cron gần nhất cho giao diện Admin
 */
export async function getRecentCronExecutionLogs(options?: {
  limit?: number;
  jobName?: CronJobName;
}): Promise<CronExecutionLogItem[]> {
  const limit = Math.min(50, Math.max(1, options?.limit ?? 10));

  let query = supabase
    .from("cron_execution_logs")
    .select(
      `
      id,
      job_name,
      trigger_type,
      status,
      affected_count,
      failed_count,
      summary,
      details,
      error_message,
      duration_ms,
      created_at,
      users:triggered_by (
        full_name
      )
    `
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (options?.jobName) {
    query = query.eq("job_name", options.jobName);
  }

  const { data, error } = await query;

  if (error || !data) {
    console.error("[CronLogger] Lỗi tải lịch sử cron:", error?.message);
    return [];
  }

  return (data as CronExecutionRow[]).map((row) => {
    const actor = unwrapFirst(row.users);
    const detailsObj =
      row.details && typeof row.details === "object" && !Array.isArray(row.details)
        ? (row.details as Record<string, unknown>)
        : {};

    return {
      id: row.id,
      jobName: row.job_name as CronJobName,
      triggerType: (row.trigger_type === "manual" ? "manual" : "cron") as CronTriggerType,
      triggeredByName: actor?.full_name?.trim() || null,
      status: row.status as CronExecutionStatus,
      affectedCount: row.affected_count ?? 0,
      failedCount: row.failed_count ?? 0,
      summary: row.summary,
      details: detailsObj,
      errorMessage: row.error_message,
      durationMs: row.duration_ms ?? 0,
      createdAt: row.created_at,
    };
  });
}
