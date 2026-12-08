import {
  CronTriggerType,
  CronExecutionStatus,
  logCronExecution,
} from "@/lib/cron/cronLogger";
import { deleteR2Objects, extractR2KeyFromUrl } from "@/lib/storage/r2Service";
import { supabase } from "@/lib/supabase/db";
import { getDataRetentionConfig } from "@/lib/system/serverConfig";

export type CleanupScope =
  | "all"
  | "media"
  | "notifications"
  | "auth_logs"
  | "audit_logs"
  | "ai_logs";

export interface CleanupSectionResult {
  eligibleCount: number;
  affectedCount: number;
  failedCount: number;
  extra?: Record<string, number>;
  error?: string;
}

export interface DataCleanupReport {
  dryRun: boolean;
  skipped: boolean;
  skipReason?: string;
  scope: CleanupScope;
  retentionDaysApplied: {
    submissionMediaDays: number;
    readNotificationsDays: number;
    authLogsDays: number;
    auditLogsDays: number;
    aiLogsDays: number;
  };
  sections: {
    media?: CleanupSectionResult;
    notifications?: CleanupSectionResult;
    auth_logs?: CleanupSectionResult;
    audit_logs?: CleanupSectionResult;
    ai_logs?: CleanupSectionResult;
  };
  totalEligible: number;
  totalAffected: number;
  totalFailed: number;
  durationMs: number;
}

export interface RunDataCleanupOptions {
  scope?: CleanupScope;
  dryRun?: boolean;
  force?: boolean;
  triggerType?: CronTriggerType;
  triggeredBy?: string | null;
  aiLogsDaysOverride?: number;
}

const MEDIA_BATCH_SIZE = 100;
const MEDIA_MAX_BATCHES = 10;

interface ExpiredSubmissionMediaRow {
  id: string;
  proof_image_urls: unknown;
}

function getCutoffIso(days: number): string {
  const ms = Math.max(1, days) * 24 * 60 * 60 * 1000;
  return new Date(Date.now() - ms).toISOString();
}

function extractProofUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      result.push(item.trim());
    }
  }
  return result;
}

function shouldRunSection(scope: CleanupScope, target: Exclude<CleanupScope, "all">): boolean {
  return scope === "all" || scope === target;
}

async function cleanupExpiredSubmissionMedia(
  retentionDays: number,
  dryRun: boolean
): Promise<CleanupSectionResult> {
  try {
    const cutoffIso = getCutoffIso(retentionDays);
    const filterExpr = `and(approval_status.eq.approved,reviewed_at.lt.${cutoffIso}),and(approval_status.in.(rejected,cancelled),updated_at.lt.${cutoffIso})`;

    if (dryRun) {
      const { data, error } = await supabase
        .from("homework_submissions")
        .select("id, proof_image_urls")
        .eq("is_media_purged", false)
        .or(filterExpr)
        .limit(1000);

      if (error) {
        return {
          eligibleCount: 0,
          affectedCount: 0,
          failedCount: 1,
          error: error.message,
        };
      }

      const rows = (data ?? []) as ExpiredSubmissionMediaRow[];
      const uniqueKeys = new Set<string>();
      for (const row of rows) {
        for (const url of extractProofUrls(row.proof_image_urls)) {
          const key = extractR2KeyFromUrl(url);
          if (key) uniqueKeys.add(key);
        }
      }

      return {
        eligibleCount: rows.length,
        affectedCount: 0,
        failedCount: 0,
        extra: { r2FilesCount: uniqueKeys.size },
      };
    }

    let eligibleSubmissions = 0;
    let purgedSubmissions = 0;
    let failedSubmissions = 0;
    let deletedR2Files = 0;
    let failedR2Files = 0;

    for (let batch = 0; batch < MEDIA_MAX_BATCHES; batch++) {
      const { data, error } = await supabase
        .from("homework_submissions")
        .select("id, proof_image_urls")
        .eq("is_media_purged", false)
        .or(filterExpr)
        .order("reviewed_at", { ascending: true, nullsFirst: false })
        .limit(MEDIA_BATCH_SIZE);

      if (error) {
        return {
          eligibleCount: eligibleSubmissions,
          affectedCount: purgedSubmissions,
          failedCount: Math.max(1, failedSubmissions),
          extra: { deletedR2Files, failedR2Files },
          error: error.message,
        };
      }

      const rows = (data ?? []) as ExpiredSubmissionMediaRow[];
      if (rows.length === 0) break;

      eligibleSubmissions += rows.length;

      const allUrls: string[] = [];
      for (const row of rows) {
        allUrls.push(...extractProofUrls(row.proof_image_urls));
      }

      const r2Result = await deleteR2Objects(allUrls);
      deletedR2Files += r2Result.deletedCount;
      failedR2Files += r2Result.failedKeys.length;

      const failedKeysSet = new Set(r2Result.failedKeys);
      const succeededIds: string[] = [];

      for (const row of rows) {
        const urls = extractProofUrls(row.proof_image_urls);
        const hasAnyFailed = urls.some((u) => {
          const key = extractR2KeyFromUrl(u);
          return key ? failedKeysSet.has(key) : false;
        });

        if (hasAnyFailed) {
          failedSubmissions += 1;
        } else {
          succeededIds.push(row.id);
        }
      }

      if (succeededIds.length > 0) {
        const { data: markedCount, error: rpcError } = await supabase.rpc(
          "mark_submission_media_purged",
          { submission_ids: succeededIds }
        );

        if (rpcError) {
          return {
            eligibleCount: eligibleSubmissions,
            affectedCount: purgedSubmissions,
            failedCount: failedSubmissions + succeededIds.length,
            extra: { deletedR2Files, failedR2Files },
            error: rpcError.message,
          };
        }

        purgedSubmissions +=
          typeof markedCount === "number" ? markedCount : succeededIds.length;
      }

      // Nếu batch vẫn còn bản ghi lỗi hoàn toàn thì dừng vòng lặp để tránh kẹt lặp vô hạn
      if (succeededIds.length === 0 || rows.length < MEDIA_BATCH_SIZE) {
        break;
      }
    }

    return {
      eligibleCount: eligibleSubmissions,
      affectedCount: purgedSubmissions,
      failedCount: failedSubmissions,
      extra: { deletedR2Files, failedR2Files },
    };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    return {
      eligibleCount: 0,
      affectedCount: 0,
      failedCount: 1,
      error: error.message,
    };
  }
}

async function cleanupNotifications(
  retentionDays: number,
  dryRun: boolean
): Promise<CleanupSectionResult> {
  try {
    if (dryRun) {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .lt("created_at", getCutoffIso(retentionDays));

      if (error) {
        return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
      }
      return { eligibleCount: count ?? 0, affectedCount: 0, failedCount: 0 };
    }

    const { data, error } = await supabase.rpc("purge_expired_notifications", {
      retention_days: retentionDays,
    });
    if (error) {
      return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
    }
    const deleted = typeof data === "number" ? data : 0;
    return { eligibleCount: deleted, affectedCount: deleted, failedCount: 0 };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
  }
}

async function cleanupAuthLogs(
  retentionDays: number,
  dryRun: boolean
): Promise<CleanupSectionResult> {
  try {
    if (dryRun) {
      const { count, error } = await supabase
        .from("auth_logs")
        .select("id", { count: "exact", head: true })
        .lt("created_at", getCutoffIso(retentionDays));

      if (error) {
        return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
      }
      return { eligibleCount: count ?? 0, affectedCount: 0, failedCount: 0 };
    }

    const { data, error } = await supabase.rpc("purge_expired_auth_logs", {
      retention_days: retentionDays,
    });
    if (error) {
      return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
    }
    const deleted = typeof data === "number" ? data : 0;
    return { eligibleCount: deleted, affectedCount: deleted, failedCount: 0 };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
  }
}

async function cleanupAuditAndCronLogs(
  retentionDays: number,
  dryRun: boolean
): Promise<CleanupSectionResult> {
  try {
    const cutoffIso = getCutoffIso(retentionDays);
    if (dryRun) {
      const [auditRes, cronRes] = await Promise.all([
        supabase
          .from("audit_logs")
          .select("id", { count: "exact", head: true })
          .lt("created_at", cutoffIso),
        supabase
          .from("cron_execution_logs")
          .select("id", { count: "exact", head: true })
          .lt("created_at", cutoffIso),
      ]);

      if (auditRes.error) {
        return {
          eligibleCount: 0,
          affectedCount: 0,
          failedCount: 1,
          error: auditRes.error.message,
        };
      }
      const totalEligible = (auditRes.count ?? 0) + (cronRes.count ?? 0);
      return {
        eligibleCount: totalEligible,
        affectedCount: 0,
        failedCount: 0,
        extra: {
          auditLogsCount: auditRes.count ?? 0,
          cronLogsCount: cronRes.count ?? 0,
        },
      };
    }

    const [auditRpc, cronRpc] = await Promise.all([
      supabase.rpc("purge_expired_audit_logs", { retention_days: retentionDays }),
      supabase.rpc("purge_expired_cron_execution_logs", {
        retention_days: retentionDays,
      }),
    ]);

    if (auditRpc.error) {
      return {
        eligibleCount: 0,
        affectedCount: 0,
        failedCount: 1,
        error: auditRpc.error.message,
      };
    }

    const auditDeleted = typeof auditRpc.data === "number" ? auditRpc.data : 0;
    const cronDeleted = typeof cronRpc.data === "number" ? cronRpc.data : 0;
    const totalDeleted = auditDeleted + cronDeleted;

    return {
      eligibleCount: totalDeleted,
      affectedCount: totalDeleted,
      failedCount: 0,
      extra: { auditLogsDeleted: auditDeleted, cronLogsDeleted: cronDeleted },
    };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
  }
}

async function cleanupAiLogs(
  retentionDays: number,
  dryRun: boolean
): Promise<CleanupSectionResult> {
  try {
    if (dryRun) {
      const { count, error } = await supabase
        .from("ai_grading_logs")
        .select("id", { count: "exact", head: true })
        .eq("is_payload_purged", false)
        .lt("created_at", getCutoffIso(retentionDays));

      if (error) {
        return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
      }
      return { eligibleCount: count ?? 0, affectedCount: 0, failedCount: 0 };
    }

    const { data, error } = await supabase.rpc(
      "purge_expired_ai_grading_log_payloads",
      { retention_days: retentionDays }
    );
    if (error) {
      return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
    }
    const purged = typeof data === "number" ? data : 0;
    return { eligibleCount: purged, affectedCount: purged, failedCount: 0 };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    return { eligibleCount: 0, affectedCount: 0, failedCount: 1, error: error.message };
  }
}

function buildCleanupSummary(report: DataCleanupReport): string {
  const parts: string[] = [];
  if (report.sections.media) {
    const r2Deleted = report.sections.media.extra?.deletedR2Files ?? 0;
    parts.push(
      `Ảnh bài làm: ${report.sections.media.affectedCount} bài (${r2Deleted} file R2)`
    );
  }
  if (report.sections.notifications) {
    parts.push(`Thông báo: ${report.sections.notifications.affectedCount}`);
  }
  if (report.sections.auth_logs) {
    parts.push(`Nhật ký đăng nhập: ${report.sections.auth_logs.affectedCount}`);
  }
  if (report.sections.audit_logs) {
    parts.push(`Nhật ký hệ thống & Cron: ${report.sections.audit_logs.affectedCount}`);
  }
  if (report.sections.ai_logs) {
    parts.push(`Log AI: ${report.sections.ai_logs.affectedCount}`);
  }

  return parts.length > 0
    ? parts.join(" · ")
    : "Không có dữ liệu đủ điều kiện dọn dẹp.";
}

/**
 * Thực thi dọn dẹp dữ liệu quá hạn theo cấu hình `data_retention_setting`
 * - Dùng chung cho Cron API (/api/cron/cleanup-data, /api/cron/cleanup-ai-logs) và Admin API
 * - Áp dụng nguyên tắc "Log on Action / Failure, Skip Idle Polling"
 */
export async function runDataCleanup(
  options: RunDataCleanupOptions = {}
): Promise<DataCleanupReport> {
  const startedAt = Date.now();
  const scope: CleanupScope = options.scope ?? "all";
  const dryRun = Boolean(options.dryRun);
  const force = Boolean(options.force);

  const config = await getDataRetentionConfig({ bypassCache: true });

  const aiLogsDays =
    typeof options.aiLogsDaysOverride === "number" &&
    Number.isFinite(options.aiLogsDaysOverride) &&
    options.aiLogsDaysOverride >= 1
      ? Math.trunc(options.aiLogsDaysOverride)
      : config.ai_logs_days;

  const retentionDaysApplied = {
    submissionMediaDays: config.submission_media_days,
    readNotificationsDays: config.read_notifications_days,
    authLogsDays: config.auth_logs_days,
    auditLogsDays: config.audit_logs_days,
    aiLogsDays,
  };

  if (!config.auto_cleanup_enabled && !force && !dryRun) {
    return {
      dryRun,
      skipped: true,
      skipReason: "Tự động dọn dẹp dữ liệu cũ đang tắt trong Cài đặt hệ thống.",
      scope,
      retentionDaysApplied,
      sections: {},
      totalEligible: 0,
      totalAffected: 0,
      totalFailed: 0,
      durationMs: Date.now() - startedAt,
    };
  }

  const sections: DataCleanupReport["sections"] = {};

  if (shouldRunSection(scope, "media")) {
    sections.media = await cleanupExpiredSubmissionMedia(
      config.submission_media_days,
      dryRun
    );
  }
  if (shouldRunSection(scope, "notifications")) {
    sections.notifications = await cleanupNotifications(
      config.read_notifications_days,
      dryRun
    );
  }
  if (shouldRunSection(scope, "auth_logs")) {
    sections.auth_logs = await cleanupAuthLogs(config.auth_logs_days, dryRun);
  }
  if (shouldRunSection(scope, "audit_logs")) {
    sections.audit_logs = await cleanupAuditAndCronLogs(
      config.audit_logs_days,
      dryRun
    );
  }
  if (shouldRunSection(scope, "ai_logs")) {
    sections.ai_logs = await cleanupAiLogs(aiLogsDays, dryRun);
  }

  let totalEligible = 0;
  let totalAffected = 0;
  let totalFailed = 0;
  const errors: string[] = [];

  for (const [key, sec] of Object.entries(sections)) {
    if (!sec) continue;
    totalEligible += sec.eligibleCount;
    totalAffected += sec.affectedCount;
    totalFailed += sec.failedCount;
    if (sec.error) {
      errors.push(`${key}: ${sec.error}`);
    }
  }

  const report: DataCleanupReport = {
    dryRun,
    skipped: false,
    scope,
    retentionDaysApplied,
    sections,
    totalEligible,
    totalAffected,
    totalFailed,
    durationMs: Date.now() - startedAt,
  };

  // Chỉ ghi log khi KHÔNG phải dryRun và có bản ghi đủ điều kiện xử lý hoặc có lỗi
  if (!dryRun && (totalEligible > 0 || totalAffected > 0 || totalFailed > 0)) {
    const status: CronExecutionStatus =
      totalFailed === 0
        ? "success"
        : totalAffected > 0
          ? "partial"
          : "failed";

    await logCronExecution({
      jobName: scope === "ai_logs" ? "cleanup-ai-logs" : "cleanup-data",
      triggerType: options.triggerType ?? "cron",
      triggeredBy: options.triggeredBy ?? null,
      status,
      affectedCount: totalAffected,
      failedCount: totalFailed,
      summary: buildCleanupSummary(report),
      details: {
        scope,
        retentionDaysApplied,
        sections,
      },
      errorMessage: errors.length > 0 ? errors.join(" | ") : null,
      durationMs: report.durationMs,
    });
  }

  return report;
}
