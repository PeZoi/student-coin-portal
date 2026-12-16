import { HttpStatus } from "@/constants";
import { changePinSchema } from "@/features/shared/auth/schemas/authSchemas";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

/**
 * POST /api/auth/change-pin
 * Học sinh tự đổi mã PIN 4 số cá nhân
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) {
      return auth.response;
    }

    const validation = await validateRequestBody(req, changePinSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { currentPin, newPin } = validation.data;
    const normalizedCurrent = currentPin.trim();
    const normalizedNew = newPin.trim();

    if (normalizedCurrent === normalizedNew) {
      return apiError(
        "Mã PIN mới phải khác mã PIN hiện tại nhé!",
        HttpStatus.BAD_REQUEST
      );
    }

    const { data: userRow, error: findError } = await supabase
      .from("users")
      .select("id, pin_number, is_active, is_deleted")
      .eq("id", auth.session.userId)
      .maybeSingle();

    if (findError || !userRow || userRow.is_deleted || !userRow.is_active) {
      return apiError(
        "Không tìm thấy tài khoản học sinh.",
        HttpStatus.NOT_FOUND
      );
    }

    if ((userRow.pin_number ?? "") !== normalizedCurrent) {
      return apiError(
        "Mã PIN hiện tại chưa đúng rồi!",
        HttpStatus.BAD_REQUEST
      );
    }

    const { error: updateError } = await supabase
      .from("users")
      .update({
        pin_number: normalizedNew,
        updated_at: new Date().toISOString(),
      })
      .eq("id", auth.session.userId);

    if (updateError) {
      console.error("POST /api/auth/change-pin error:", updateError.message);
      return apiError(
        "Không thể đổi mã PIN lúc này. Bé thử lại sau nhé!",
        HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: updateError }
      );
    }

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Đổi mã PIN",
      entityType: "users",
      entityId: auth.session.userId,
      description: "Học sinh tự đổi mã PIN đăng nhập.",
      req,
    });

    return apiSuccess({ changed: true }, "Đổi mã PIN thành công!");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("POST /api/auth/change-pin exception:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi đổi mã PIN.", { cause: err });
  }
}
