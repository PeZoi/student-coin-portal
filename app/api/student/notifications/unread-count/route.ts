import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

/**
 * GET /api/student/notifications/unread-count
 * Lấy số lượng thông báo chưa đọc của học sinh đang đăng nhập
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const { count, error } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.session.userId)
      .eq("is_read", false);

    if (error) {
      console.error(
        "GET /api/student/notifications/unread-count error:",
        error.message
      );
      return apiError("Không thể tải số lượng thông báo chưa đọc.", { cause: error });
    }

    return apiSuccess({ unreadCount: count ?? 0 });
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error(
      "GET /api/student/notifications/unread-count exception:",
      err.message
    );
    return apiError("Không thể tải số lượng thông báo chưa đọc.", { cause: error });
  }
}
