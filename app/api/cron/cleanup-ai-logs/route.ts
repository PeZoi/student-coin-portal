import { HttpStatus } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { verifyCronAuthorization } from "@/lib/auth/guard";
import { logCronExecution } from "@/lib/cron/cronLogger";
import { runDataCleanup } from "@/features/admin/system-settings/services/dataCleanupService";

async function handleCleanupAiLogs(req: Request) {
  const startedAt = Date.now();

  try {
    const auth = verifyCronAuthorization(req);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const rawDays = Number(searchParams.get("days"));
    const aiLogsDaysOverride =
      Number.isFinite(rawDays) && rawDays >= 1
        ? Math.min(365, Math.trunc(rawDays))
        : undefined;
    const dryRun = searchParams.get("dryRun") === "true";
    const force = searchParams.get("force") === "true";

    const report = await runDataCleanup({
      scope: "ai_logs",
      dryRun,
      force,
      triggerType: "cron",
      aiLogsDaysOverride,
    });

    if (report.skipped) {
      return apiSuccess(
        { skipped: true, purgedCount: 0, report },
        report.skipReason
      );
    }

    const section = report.sections.ai_logs;
    if (section?.error) {
      return apiError(
        "Không thể dọn nội dung log AI cũ.",
        HttpStatus.INTERNAL_SERVER_ERROR,
        undefined,
        { skipTelegramAlert: true }
      );
    }

    const purgedCount = section?.affectedCount ?? 0;
    const retentionDays = report.retentionDaysApplied.aiLogsDays;

    return apiSuccess(
      { retentionDays, purgedCount, dryRun, report },
      `Đã dọn nội dung chi tiết của ${purgedCount} bản ghi log AI cũ hơn ${retentionDays} ngày (vẫn giữ nguyên số liệu KPI).`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("[Cron Cleanup AI Logs] Lỗi ngoại lệ:", error.message);

    await logCronExecution({
      jobName: "cleanup-ai-logs",
      triggerType: "cron",
      status: "failed",
      affectedCount: 0,
      failedCount: 1,
      summary: "Lỗi hệ thống khi chạy cron dọn dẹp log AI cũ.",
      errorMessage: error.message,
      durationMs: Date.now() - startedAt,
    });

    return apiError(
      "Đã xảy ra lỗi máy chủ khi dọn log AI cũ.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { skipTelegramAlert: true }
    );
  }
}

export async function GET(req: Request) {
  return handleCleanupAiLogs(req);
}

export async function POST(req: Request) {
  return handleCleanupAiLogs(req);
}
