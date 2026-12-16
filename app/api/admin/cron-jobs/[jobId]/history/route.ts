import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { getCronJobHistoryFromOrg } from "@/lib/cron/cronJobOrgClient";

const ADMIN_FORBIDDEN_MSG =
  "Chỉ quản trị viên tối cao mới có quyền xem lịch sử Cronjob.";

interface RouteParams {
  params: Promise<{ jobId: string }>;
}

/**
 * GET /api/admin/cron-jobs/[jobId]/history
 * Lấy danh sách lịch sử thực thi & 3 lần chạy kế tiếp của Cronjob từ cron-job.org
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
    const jobId = Number(rawJobId);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return apiError("Mã Cronjob không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const result = await getCronJobHistoryFromOrg(jobId);
    return apiSuccess(result, "Tải lịch sử thực thi Cronjob thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại GET /api/admin/cron-jobs/[jobId]/history:",
      error.message
    );
    return apiError(
      error.message || "Không thể tải lịch sử Cronjob.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
