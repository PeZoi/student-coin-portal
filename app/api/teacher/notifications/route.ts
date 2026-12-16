import { HttpStatus } from "@/constants";
import { teacherNotificationsQuerySchema } from "@/features/teacher/notifications/schemas/notificationSchemas";
import { getTeacherNotificationsPageServer } from "@/features/teacher/notifications/services/teacherNotificationServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";

/**
 * GET /api/teacher/notifications
 * Lấy danh sách thông báo của Giáo viên / Quản trị viên theo Cursor Infinite Scroll
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(req);
    if (!auth.success) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const parsed = teacherNotificationsQuerySchema.safeParse({
      tab: searchParams.get("tab") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      cursor: searchParams.get("cursor") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });

    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || "Tham số truy vấn không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const payload = await getTeacherNotificationsPageServer(
      auth.session.userId,
      parsed.data
    );
    return apiSuccess(payload, "Tải danh sách thông báo thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("GET /api/teacher/notifications error:", error.message);
    return apiError(
      "Không thể tải danh sách thông báo.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
