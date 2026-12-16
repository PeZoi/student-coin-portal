import { revalidatePath } from "next/cache";
import { AppRoutes, HttpStatus } from "@/constants";
import { teacherMarkReadSchema } from "@/features/teacher/notifications/schemas/notificationSchemas";
import { markTeacherNotificationsReadServer } from "@/features/teacher/notifications/services/teacherNotificationServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeTeacherRequest } from "@/lib/auth/guard";

/**
 * POST /api/teacher/notifications/read
 * Đánh dấu đã đọc 1 thông báo, nhiều thông báo vừa mở Popup hoặc tất cả
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(req);
    if (!auth.success) {
      return auth.response;
    }

    const validation = await validateRequestBody(req, teacherMarkReadSchema);
    if (!validation.success) {
      return validation.response;
    }

    const unreadCount = await markTeacherNotificationsReadServer(
      auth.session.userId,
      validation.data
    );

    revalidatePath(AppRoutes.TEACHER.NOTIFICATIONS);
    return apiSuccess({ unreadCount });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("POST /api/teacher/notifications/read error:", error.message);
    return apiError(
      "Không thể cập nhật trạng thái thông báo.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
