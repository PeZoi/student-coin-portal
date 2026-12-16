import { HttpStatus } from "@/constants";
import { changePasswordSchema } from "@/features/shared/auth/schemas/authSchemas";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

/**
 * POST /api/auth/change-password
 * Giáo viên / Giáo viên trưởng / Admin tự đổi mật khẩu cá nhân
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(req);
    if (!auth.success) {
      return auth.response;
    }

    const validation = await validateRequestBody(req, changePasswordSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { currentPassword, newPassword } = validation.data;
    const normalizedCurrent = currentPassword.trim();
    const normalizedNew = newPassword.trim();

    if (normalizedCurrent === normalizedNew) {
      return apiError(
        "Mật khẩu mới phải khác mật khẩu hiện tại.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { data: userRow, error: findError } = await supabase
      .from("users")
      .select("id, password, is_active, is_deleted")
      .eq("id", auth.session.userId)
      .maybeSingle();

    if (findError || !userRow || userRow.is_deleted || !userRow.is_active) {
      return apiError(
        "Không tìm thấy tài khoản hợp lệ.",
        HttpStatus.NOT_FOUND
      );
    }

    if ((userRow.password ?? "") !== normalizedCurrent) {
      return apiError(
        "Mật khẩu hiện tại không chính xác.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { error: updateError } = await supabase
      .from("users")
      .update({
        password: normalizedNew,
        updated_at: new Date().toISOString(),
      })
      .eq("id", auth.session.userId);

    if (updateError) {
      console.error("POST /api/auth/change-password error:", updateError.message);
      return apiError(
        "Không thể cập nhật mật khẩu. Vui lòng thử lại.",
        HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: updateError }
      );
    }

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Đổi mật khẩu",
      entityType: "users",
      entityId: auth.session.userId,
      description: "Tự đổi mật khẩu đăng nhập tài khoản.",
      req,
    });

    return apiSuccess({ changed: true }, "Đổi mật khẩu thành công!");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("POST /api/auth/change-password exception:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi đổi mật khẩu.", { cause: err });
  }
}
