import { HttpStatus } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { verifyCronAuthorization } from "@/lib/auth/guard";
import { logCronExecution } from "@/lib/cron/cronLogger";
import {
  CleanupScope,
  runDataCleanup,
} from "@/features/admin/system-settings/services/dataCleanupService";

export const maxDuration = 300;

const VALID_SCOPES: readonly CleanupScope[] = [
  "all",
  "media",
  "notifications",
  "auth_logs",
  "audit_logs",
  "ai_logs",
];

function parseScope(raw: string | null): CleanupScope {
  if (raw && (VALID_SCOPES as readonly string[]).includes(raw)) {
    return raw as CleanupScope;
  }
  return "all";
}

async function handleCleanupData(req: Request) {
  const startedAt = Date.now();

  try {
    const auth = verifyCronAuthorization(req);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const scope = parseScope(searchParams.get("scope"));
    const dryRun = searchParams.get("dryRun") === "true";
    const force = searchParams.get("force") === "true";

    const report = await runDataCleanup({
      scope,
      dryRun,
      force,
      triggerType: "cron",
    });

    if (report.skipped) {
      return apiSuccess(report, report.skipReason);
    }

    if (report.dryRun) {
      return apiSuccess(
        report,
        `Kiểm tra trước (dryRun): phát hiện ${report.totalEligible} bản ghi đủ điều kiện dọn dẹp.`
      );
    }

    if (report.totalEligible === 0 && report.totalFailed === 0) {
      return apiSuccess(
        report,
        "Không có dữ liệu quá hạn nào cần dọn dẹp ở thời điểm hiện tại."
      );
    }

    return apiSuccess(
      report,
      `Đã dọn dẹp ${report.totalAffected} bản ghi quá hạn (lỗi: ${report.totalFailed}).`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("[Cron Cleanup Data] Lỗi ngoại lệ:", error.message);

    await logCronExecution({
      jobName: "cleanup-data",
      triggerType: "cron",
      status: "failed",
      affectedCount: 0,
      failedCount: 1,
      summary: "Lỗi hệ thống khi chạy cron dọn dẹp dữ liệu cũ.",
      errorMessage: error.message,
      durationMs: Date.now() - startedAt,
    });

    return apiError(
      "Đã xảy ra lỗi máy chủ khi dọn dẹp dữ liệu cũ.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { skipTelegramAlert: true }
    );
  }
}

export async function GET(req: Request) {
  return handleCleanupData(req);
}

export async function POST(req: Request) {
  return handleCleanupData(req);
}
