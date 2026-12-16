import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { testTelegramConnectionSchema } from "@/features/admin/system-settings/schemas/systemSettingsSchema";
import { testTelegramConnectionServer } from "@/features/admin/system-settings/services/systemSettingsServerService";

/**
 * POST /api/admin/system-settings/test-telegram
 * Kiểm tra kết nối Telegram từ biến môi trường `.env` và gửi 1 tin nhắn thử nghiệm
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      "Chỉ quản trị viên mới có quyền kiểm tra kết nối Telegram."
    );
    if (!auth.success) {
      return auth.response;
    }

    const rawBody: unknown = await req.json().catch(() => ({}));
    const parsed = testTelegramConnectionSchema.safeParse(rawBody);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return apiError(
        firstIssue?.message || "Tham số kiểm tra Telegram không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const result = await testTelegramConnectionServer(parsed.data);
    return apiSuccess(result, result.message);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại POST /api/admin/system-settings/test-telegram:",
      error.message
    );
    return apiError(
      error.message || "Không thể gửi tin nhắn thử nghiệm tới Telegram.",
      HttpStatus.BAD_REQUEST,
      undefined,
      { skipTelegramAlert: true }
    );
  }
}
