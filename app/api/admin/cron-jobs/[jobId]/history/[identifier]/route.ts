import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { getCronJobHistoryDetailFromOrg } from "@/lib/cron/cronJobOrgClient";

const ADMIN_FORBIDDEN_MSG =
  "Chỉ quản trị viên tối cao mới có quyền xem chi tiết lịch sử Cronjob.";

interface RouteParams {
  params: Promise<{ jobId: string; identifier: string }>;
}

/**
 * GET /api/admin/cron-jobs/[jobId]/history/[identifier]
 * Lazy-load chi tiết Headers, Body & thống kê mạng của 1 lần chạy Cronjob
 */
export async function GET(req: Request, { params }: RouteParams) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) return auth.response;

    const { jobId: rawJobId, identifier } = await params;
    const jobId = Number(rawJobId);
    if (!Number.isInteger(jobId) || jobId <= 0 || !identifier?.trim()) {
      return apiError("Tham số tra cứu không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const detail = await getCronJobHistoryDetailFromOrg(jobId, identifier);
    return apiSuccess(detail, "Tải chi tiết phản hồi thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại GET /api/admin/cron-jobs/[jobId]/history/[identifier]:",
      error.message
    );
    return apiError(
      error.message || "Không thể tải chi tiết lần chạy Cronjob.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
