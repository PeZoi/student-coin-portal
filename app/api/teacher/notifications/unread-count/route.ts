import { HttpStatus } from "@/constants";
import { getTeacherUnreadCountServer } from "@/features/teacher/notifications/services/teacherNotificationServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";

/**
 * GET /api/teacher/notifications/unread-count
 * Lấy số lượng thông báo chưa đọc của Giáo viên / Quản trị viên (polling nhẹ)
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(req);
    if (!auth.success) {
      return auth.response;
    }

    const unreadCount = await getTeacherUnreadCountServer(auth.session.userId);
    return apiSuccess({ unreadCount });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "GET /api/teacher/notifications/unread-count error:",
      error.message
    );
    return apiError(
      "Không thể tải số lượng thông báo chưa đọc.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
