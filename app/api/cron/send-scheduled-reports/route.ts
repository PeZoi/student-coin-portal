import { HttpStatus } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { verifyCronAuthorization } from "@/lib/auth/guard";
import { CronExecutionStatus, logCronExecution } from "@/lib/cron/cronLogger";
import {
  createReportCronBatchContext,
  dispatchReportRuleEmailServer,
  getEnabledReportConfigRecordsServer,
  ReportConfigRecord,
} from "@/features/teacher/report-config/services/reportConfigServerService";
import { ReportDispatchResult } from "@/features/teacher/report-config/types";

export const maxDuration = 300;

interface ZonedTimeParts {
  year: number;
  month: number;
  day: number;
  weekday: number; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  hour: number;
  minute: number;
  isLastDayOfMonth: boolean;
  dateKey: string;
  slotKey: string;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function getZonedTimeParts(now: Date, timeZone: string): ZonedTimeParts {
  const safeTimeZone = timeZone || "Asia/Ho_Chi_Minh";

  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: safeTimeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  const parts = formatter.formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? "";

  const year = Number(pick("year"));
  const month = Number(pick("month"));
  const day = Number(pick("day"));
  const rawHour = Number(pick("hour"));
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(pick("minute"));
  const weekday = WEEKDAY_MAP[pick("weekday")] ?? 0;

  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const isLastDayOfMonth = day === lastDayOfMonth;
  const dateKey = `${year}-${pad2(month)}-${pad2(day)}`;
  const slotKey = `${dateKey}_${pad2(hour)}:00`;

  return {
    year,
    month,
    day,
    weekday,
    hour,
    minute,
    isLastDayOfMonth,
    dateKey,
    slotKey,
  };
}

const MAX_CRON_RETRY_COUNT = 2;
const MAX_RETRY_WINDOW_HOURS = 3;

function isRuleDueAt(rule: ReportConfigRecord, nowParts: ZonedTimeParts): boolean {
  let isDayMatch = false;
  if (rule.frequency === "daily") {
    isDayMatch = true;
  } else if (rule.frequency === "weekly") {
    isDayMatch = rule.daysOfWeek.includes(nowParts.weekday);
  } else if (rule.frequency === "monthly") {
    isDayMatch =
      rule.daysOfMonth.includes(nowParts.day) ||
      (rule.includeLastDayOfMonth && nowParts.isLastDayOfMonth);
  }

  if (!isDayMatch) {
    return false;
  }

  return nowParts.hour === rule.sendHour;
}

function isRuleRetryDue(
  rule: ReportConfigRecord,
  nowParts: ZonedTimeParts
): boolean {
  if (!rule.failedSlot || rule.retryCount >= MAX_CRON_RETRY_COUNT) {
    return false;
  }
  if (rule.lastDispatchedSlot === rule.failedSlot) {
    return false;
  }

  const [failedDate, failedTime] = rule.failedSlot.split("_");
  if (failedDate !== nowParts.dateKey || !failedTime) {
    return false;
  }

  const failedHour = Number(failedTime.split(":")[0]);
  if (!Number.isFinite(failedHour)) {
    return false;
  }

  const diffHours = nowParts.hour - failedHour;
  return diffHours > 0 && diffHours <= MAX_RETRY_WINDOW_HOURS;
}

interface CronRuleFailureItem {
  ruleId: string;
  reportName: string;
  error: string;
}

async function handleSendScheduledReports(req: Request) {
  const startedAt = Date.now();

  try {
    const auth = verifyCronAuthorization(req);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const dryRun = searchParams.get("dryRun") === "true";
    const force = searchParams.get("force") === "true";
    const filterRuleId = searchParams.get("ruleId")?.trim() || null;

    const now = new Date();
    const enabledRules = await getEnabledReportConfigRecordsServer();
    const candidateRules = filterRuleId
      ? enabledRules.filter((r) => r.id === filterRuleId)
      : enabledRules;

    const zonedCache = new Map<string, ZonedTimeParts>();
    const getPartsForZone = (tz: string): ZonedTimeParts => {
      const key = tz || "Asia/Ho_Chi_Minh";
      const existing = zonedCache.get(key);
      if (existing) return existing;
      const computed = getZonedTimeParts(now, key);
      zonedCache.set(key, computed);
      return computed;
    };

    const vnParts = getPartsForZone("Asia/Ho_Chi_Minh");

    const dueEntries: {
      rule: ReportConfigRecord;
      slotKey: string;
      isRetry: boolean;
    }[] = [];
    let skippedAlreadyDispatched = 0;

    for (const rule of candidateRules) {
      const parts = getPartsForZone(rule.timezone);
      if (force) {
        dueEntries.push({ rule, slotKey: parts.slotKey, isRetry: false });
        continue;
      }

      if (isRuleDueAt(rule, parts)) {
        if (rule.lastDispatchedSlot === parts.slotKey) {
          skippedAlreadyDispatched += 1;
          continue;
        }
        dueEntries.push({ rule, slotKey: parts.slotKey, isRetry: false });
        continue;
      }

      if (isRuleRetryDue(rule, parts) && rule.failedSlot) {
        dueEntries.push({ rule, slotKey: rule.failedSlot, isRetry: true });
      }
    }

    const batchContext =
      dueEntries.length > 0 ? createReportCronBatchContext() : undefined;

    const results: ReportDispatchResult[] = [];
    const failures: CronRuleFailureItem[] = [];

    for (const { rule, slotKey, isRetry } of dueEntries) {
      try {
        const res = await dispatchReportRuleEmailServer(rule, {
          isTest: false,
          dryRun,
          slotKey,
          retrySlotKey: slotKey,
          currentRetryCount: isRetry ? rule.retryCount : 0,
          persistStatus: !dryRun,
          batchContext,
        });
        results.push(res);
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        failures.push({
          ruleId: rule.id,
          reportName: rule.reportName,
          error: error.message,
        });
      }
    }

    const sentCount = results.filter((r) => r.sent).length;
    const skippedEmptyCount = results.filter((r) => r.skippedEmpty).length;
    const dryRunMatchedCount = dryRun
      ? results.filter((r) => !r.skippedEmpty).length
      : 0;
    const failedCount = failures.length;
    const durationMs = Date.now() - startedAt;

    const reportPayload = {
      checkedAt: now.toISOString(),
      vnSlot: vnParts.slotKey,
      dryRun,
      force,
      totalEnabledRules: candidateRules.length,
      dueCount: dueEntries.length,
      skippedAlreadyDispatched,
      sentCount,
      skippedEmptyCount,
      dryRunMatchedCount,
      failedCount,
      durationMs,
      results,
      failures,
    };

    if (!dryRun && (sentCount > 0 || failedCount > 0)) {
      const status: CronExecutionStatus =
        failedCount > 0 && sentCount > 0
          ? "partial"
          : failedCount > 0
          ? "failed"
          : "success";

      const summary =
        failedCount === 0
          ? `Đã gửi thành công ${sentCount} lịch báo cáo email tự động (bỏ qua rỗng: ${skippedEmptyCount}).`
          : `Gửi báo cáo tự động: thành công ${sentCount}, lỗi ${failedCount}, bỏ qua rỗng ${skippedEmptyCount}.`;

      await logCronExecution({
        jobName: "send-scheduled-reports",
        triggerType: "cron",
        status,
        affectedCount: sentCount,
        failedCount,
        summary,
        details: {
          vnSlot: vnParts.slotKey,
          dueCount: dueEntries.length,
          sentCount,
          skippedEmptyCount,
          failedCount,
          sentReports: results
            .filter((r) => r.sent)
            .map((r) => ({
              ruleId: r.ruleId,
              reportName: r.reportName,
              section: r.section,
              recipientsCount: r.recipientsCount,
              itemsCount: r.itemsCount,
            })),
          failures,
        },
        errorMessage:
          failures.length > 0
            ? failures.map((f) => `${f.reportName}: ${f.error}`).join(" | ")
            : null,
        durationMs,
      });
    }

    if (dryRun) {
      return apiSuccess(
        reportPayload,
        `Kiểm tra trước (dryRun): có ${dueEntries.length} lịch đến hạn (${dryRunMatchedCount} lịch có dữ liệu sẽ gửi, ${skippedEmptyCount} lịch bỏ qua do rỗng).`
      );
    }

    if (dueEntries.length === 0) {
      return apiSuccess(
        reportPayload,
        "Không có lịch báo cáo email nào đến giờ gửi ở thời điểm hiện tại."
      );
    }

    if (sentCount === 0 && failedCount === 0) {
      return apiSuccess(
        reportPayload,
        `Đã kiểm tra ${dueEntries.length} lịch đến hạn nhưng đều không có dữ liệu cần báo cáo nên đã bỏ qua.`
      );
    }

    return apiSuccess(
      reportPayload,
      `Đã gửi ${sentCount}/${dueEntries.length} báo cáo email (bỏ qua rỗng: ${skippedEmptyCount}, lỗi: ${failedCount}).`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "[Cron Send Scheduled Reports] Lỗi ngoại lệ:",
      error.message
    );

    await logCronExecution({
      jobName: "send-scheduled-reports",
      triggerType: "cron",
      status: "failed",
      affectedCount: 0,
      failedCount: 1,
      summary: "Lỗi hệ thống khi chạy cron gửi báo cáo email tự động.",
      errorMessage: error.message,
      durationMs: Date.now() - startedAt,
    });

    return apiError(
      "Đã xảy ra lỗi máy chủ khi gửi báo cáo email tự động.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { skipTelegramAlert: true }
    );
  }
}

export async function GET(req: Request) {
  return handleSendScheduledReports(req);
}

export async function POST(req: Request) {
  return handleSendScheduledReports(req);
}
