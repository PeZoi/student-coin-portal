import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AppRoutes, HttpStatus } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

const markReadSchema = z
  .object({
    notificationId: z.string().trim().min(1, "Mã thông báo không hợp lệ.").optional(),
    markAll: z.boolean().optional(),
  })
  .refine((val) => Boolean(val.notificationId) || Boolean(val.markAll), {
    message: "Con chọn thông báo muốn đánh dấu đã đọc nhé.",
  });

export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const validation = await validateRequestBody(req, markReadSchema);
    if (!validation.success) return validation.response;

    const now = new Date().toISOString();
    const { notificationId, markAll } = validation.data;

    let query = supabase
      .from("notifications")
      .update({ is_read: true, read_at: now, updated_at: now })
      .eq("user_id", auth.session.userId)
      .eq("is_read", false);

    if (!markAll && notificationId) {
      query = query.eq("id", notificationId);
    }

    const { error: updateErr } = await query;
    if (updateErr) {
      console.error("POST /api/student/notifications/read error:", updateErr.message);
      return apiError(
        "Không thể cập nhật trạng thái thông báo.",
        HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: updateErr }
      );
    }

    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.session.userId)
      .eq("is_read", false);

    revalidatePath(AppRoutes.STUDENT.NOTIFICATIONS);
    return apiSuccess({ unreadCount: count ?? 0 });
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("POST /api/student/notifications/read exception:", err.message);
    return apiError("Không thể cập nhật trạng thái thông báo.", { cause: error });
  }
}
