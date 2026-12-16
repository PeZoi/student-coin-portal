import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { createCronJobOnOrg } from "@/lib/cron/cronJobOrgClient";
import { cronJobUpsertSchema } from "@/features/admin/cron-jobs/schemas/cronJobSchema";
import {
  getAdminCronJobsServer,
  mapUpsertInputToOrgPayload,
} from "@/features/admin/cron-jobs/services/cronJobsServerService";

const ADMIN_FORBIDDEN_MSG =
  "Chỉ quản trị viên tối cao mới có quyền quản lý Cronjob.";

/**
 * GET /api/admin/cron-jobs
 * Lấy danh sách toàn bộ Cronjob từ cron-job.org kèm KPI tổng hợp
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) return auth.response;

    const { searchParams } = new URL(req.url);
    const bypassCache = searchParams.get("refresh") === "true";

    const payload = await getAdminCronJobsServer({ bypassCache });
    if (payload.errorMessage) {
      return apiError(payload.errorMessage, HttpStatus.SERVICE_UNAVAILABLE);
    }

    return apiSuccess(payload, "Tải danh sách Cronjob thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/admin/cron-jobs:", error.message);
    return apiError(
      error.message || "Không thể tải danh sách Cronjob.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}

/**
 * PUT /api/admin/cron-jobs
 * Tạo mới một Cronjob trên tài khoản cron-job.org
 */
export async function PUT(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) return auth.response;

    const rawBody: unknown = await req.json();
    const parsed = cronJobUpsertSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return apiError(
        firstIssue?.message || "Thông tin cấu hình Cronjob không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const orgPayload = mapUpsertInputToOrgPayload(parsed.data);
    const created = await createCronJobOnOrg(orgPayload);

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Tạo Cronjob",
      entityType: "cron_jobs",
      entityId: String(created.jobId),
      description: `Tạo Cronjob mới "${parsed.data.title}" (${parsed.data.url}).`,
      newValues: { title: parsed.data.title, url: parsed.data.url, enabled: parsed.data.enabled },
      req,
    });

    return apiSuccess(
      created,
      "Đã tạo Cronjob mới trên cron-job.org thành công.",
      HttpStatus.CREATED
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại PUT /api/admin/cron-jobs:", error.message);
    return apiError(
      error.message || "Không thể tạo Cronjob mới.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
