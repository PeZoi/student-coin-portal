import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { cronJobTestRunSchema } from "@/features/admin/cron-jobs/schemas/cronJobSchema";
import { executeCronTestRunServer } from "@/features/admin/cron-jobs/services/cronJobsServerService";

const ADMIN_FORBIDDEN_MSG =
  "Chỉ quản trị viên tối cao mới có quyền chạy thử Cronjob.";

/**
 * POST /api/admin/cron-jobs/test-run
 * Chạy thử nghiệm URL Cronjob trực tiếp từ Server để kiểm tra HTTP status, độ trễ và phản hồi
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) return auth.response;

    const rawBody: unknown = await req.json();
    const parsed = cronJobTestRunSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return apiError(
        firstIssue?.message || "Thông tin chạy thử không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const result = await executeCronTestRunServer(parsed.data);
    return apiSuccess(result, "Đã chạy thử nghiệm xong.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại POST /api/admin/cron-jobs/test-run:", error.message);
    return apiError(
      error.message || "Không thể chạy thử Cronjob.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
