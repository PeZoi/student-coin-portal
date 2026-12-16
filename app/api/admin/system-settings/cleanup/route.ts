import { z } from "zod";
import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import {
  CronJobName,
  getRecentCronExecutionLogs,
} from "@/lib/cron/cronLogger";
import {
  CleanupScope,
  runDataCleanup,
} from "@/features/admin/system-settings/services/dataCleanupService";

const ADMIN_FORBIDDEN_MSG =
  "Chỉ quản trị viên mới có quyền kiểm tra và dọn dẹp dữ liệu hệ thống.";

const cleanupBodySchema = z.object({
  dryRun: z.boolean().optional().default(false),
  scope: z
    .enum(["all", "media", "notifications", "auth_logs", "audit_logs", "ai_logs"])
    .optional()
    .default("all"),
});

/**
 * GET /api/admin/system-settings/cleanup
 * Trả lịch sử chạy Cron gần nhất (chỉ ghi các lượt có dữ liệu xử lý hoặc lỗi)
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const rawLimit = Number(searchParams.get("limit") ?? 10);
    const limit = Number.isFinite(rawLimit) ? rawLimit : 10;
    const jobName = searchParams.get("jobName") as CronJobName | null;

    const logs = await getRecentCronExecutionLogs({
      limit,
      jobName: jobName || undefined,
    });

    return apiSuccess({ logs }, "Tải nhật ký chạy Cron gần đây thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại GET /api/admin/system-settings/cleanup:",
      error.message
    );
    return apiError(
      "Không thể tải lịch sử thực thi Cron.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}

/**
 * POST /api/admin/system-settings/cleanup
 * Admin kiểm tra số bản ghi quá hạn (dryRun: true) hoặc dọn dẹp ngay (dryRun: false)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const rawBody: unknown = await req.json().catch(() => ({}));
    const parsed = cleanupBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(
        "Tham số dọn dẹp dữ liệu không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const report = await runDataCleanup({
      scope: parsed.data.scope as CleanupScope,
      dryRun: parsed.data.dryRun,
      force: true,
      triggerType: "manual",
      triggeredBy: auth.session.userId,
    });

    if (!report.dryRun) {
      scheduleAuditLog({
        userId: auth.session.userId,
        role: auth.session.role,
        action: "Dọn dẹp dữ liệu thủ công",
        entityType: "data_retention_configs",
        description: `Chạy dọn dẹp dữ liệu (phạm vi: ${parsed.data.scope}): đã xóa ${report.totalAffected} mục (lỗi: ${report.totalFailed}).`,
        newValues: {
          scope: parsed.data.scope,
          totalAffected: report.totalAffected,
          totalFailed: report.totalFailed,
        },
        req,
      });
    }

    return apiSuccess(
      report,
      report.dryRun
        ? `Kiểm tra hoàn tất: có ${report.totalEligible} mục quá hạn đủ điều kiện dọn dẹp.`
        : report.totalEligible === 0 && report.totalFailed === 0
          ? "Không có dữ liệu quá hạn nào cần dọn dẹp."
          : `Đã dọn dẹp ${report.totalAffected} mục quá hạn (lỗi: ${report.totalFailed}).`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại POST /api/admin/system-settings/cleanup:",
      error.message
    );
    return apiError(
      error.message || "Không thể thực thi dọn dẹp dữ liệu.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
