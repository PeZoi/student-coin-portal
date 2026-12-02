import { getStudentNotificationsServer } from "@/features/student/notifications/services/notificationServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeStudentRequest } from "@/lib/auth/guard";

export async function GET(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const payload = await getStudentNotificationsServer(auth.session.userId);
    return apiSuccess(payload);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/student/notifications error:", err.message);
    return apiError("Không thể tải danh sách thông báo.");
  }
}
