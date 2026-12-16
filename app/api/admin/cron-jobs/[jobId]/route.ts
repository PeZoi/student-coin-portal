import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import {
  deleteCronJobOnOrg,
  getCronJobDetailsFromOrg,
  updateCronJobOnOrg,
} from "@/lib/cron/cronJobOrgClient";
import { cronJobPatchSchema } from "@/features/admin/cron-jobs/schemas/cronJobSchema";
import { mapPatchInputToOrgPayload } from "@/features/admin/cron-jobs/services/cronJobsServerService";

const ADMIN_FORBIDDEN_MSG =
  "Chỉ quản trị viên tối cao mới có quyền quản lý Cronjob.";

interface RouteParams {
  params: Promise<{ jobId: string }>;
}

function parseJobId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

/**
 * GET /api/admin/cron-jobs/[jobId]
 * Lấy chi tiết đầy đủ (schedule, auth, notification, extendedData) của 1 Cronjob
 */
export async function GET(req: Request, { params }: RouteParams) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) return auth.response;

    const { jobId: rawJobId } = await params;
    const jobId = parseJobId(rawJobId);
    if (!jobId) {
      return apiError("Mã Cronjob không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const jobDetails = await getCronJobDetailsFromOrg(jobId);
    return apiSuccess(jobDetails, "Tải chi tiết Cronjob thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/admin/cron-jobs/[jobId]:", error.message);
    return apiError(
      error.message || "Không thể tải chi tiết Cronjob.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}

/**
 * PATCH /api/admin/cron-jobs/[jobId]
 * Cập nhật toàn bộ hoặc từng phần (ví dụ bật/tắt nhanh) của Cronjob
 */
export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) return auth.response;

    const { jobId: rawJobId } = await params;
    const jobId = parseJobId(rawJobId);
    if (!jobId) {
      return apiError("Mã Cronjob không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const rawBody: unknown = await req.json();
    const parsed = cronJobPatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return apiError(
        firstIssue?.message || "Dữ liệu cập nhật Cronjob không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const orgPayload = mapPatchInputToOrgPayload(parsed.data);
    await updateCronJobOnOrg(jobId, orgPayload);

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Cập nhật Cronjob",
      entityType: "cron_jobs",
      entityId: String(jobId),
      description: `Cập nhật cấu hình Cronjob #${jobId}${parsed.data.title ? ` ("${parsed.data.title}")` : ""}.`,
      oldValues:
        typeof parsed.data.enabled === "boolean" &&
        Object.keys(parsed.data).length === 1
          ? { enabled: !parsed.data.enabled }
          : null,
      newValues: parsed.data as unknown as Record<string, unknown>,
      req,
    });

    return apiSuccess({ jobId }, "Đã cập nhật cấu hình Cronjob thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại PATCH /api/admin/cron-jobs/[jobId]:", error.message);
    return apiError(
      error.message || "Không thể cập nhật Cronjob.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}

/**
 * DELETE /api/admin/cron-jobs/[jobId]
 * Xóa Cronjob trên cron-job.org
 */
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) return auth.response;

    const { jobId: rawJobId } = await params;
    const jobId = parseJobId(rawJobId);
    if (!jobId) {
      return apiError("Mã Cronjob không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    await deleteCronJobOnOrg(jobId);

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Xóa Cronjob",
      entityType: "cron_jobs",
      entityId: String(jobId),
      description: `Xóa Cronjob #${jobId} khỏi cron-job.org.`,
      req,
    });

    return apiSuccess({ jobId }, "Đã xóa Cronjob thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại DELETE /api/admin/cron-jobs/[jobId]:", error.message);
    return apiError(
      error.message || "Không thể xóa Cronjob.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
