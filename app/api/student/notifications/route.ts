import { z } from "zod";
import { HttpStatus } from "@/constants";
import { STUDENT_NOTIFICATIONS_PAGE_LIMIT } from "@/features/student/notifications/constants";
import { getStudentNotificationsServer } from "@/features/student/notifications/services/notificationServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeStudentRequest } from "@/lib/auth/guard";

const studentNotificationsQuerySchema = z.object({
  tab: z.enum(["all", "unread", "homework", "reward", "pet"]).default("all"),
  cursor: z.string().trim().max(120).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(5)
    .max(50)
    .default(STUDENT_NOTIFICATIONS_PAGE_LIMIT),
});

export async function GET(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const { searchParams } = new URL(req.url);
    const parsed = studentNotificationsQuerySchema.safeParse({
      tab: searchParams.get("tab") ?? undefined,
      cursor: searchParams.get("cursor") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });

    if (!parsed.success) {
      return apiError(
        "Tham số truy vấn thông báo không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const payload = await getStudentNotificationsServer(
      auth.session.userId,
      parsed.data
    );
    return apiSuccess(payload);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/student/notifications error:", err.message);
    return apiError("Không thể tải danh sách thông báo.", { cause: error });
  }
}
