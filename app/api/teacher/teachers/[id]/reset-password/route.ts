import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { resetTeacherPasswordSchema } from "@/features/teacher/teacher-management/schemas/teacherSchemas";

const MANAGE_STAFF_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];
const RESETTABLE_STAFF_ROLES = [UserRole.TEACHER, UserRole.SUPER_TEACHER];

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/teachers/[id]/reset-password
 * Đặt lại mật khẩu tài khoản cho giáo viên / tổ trưởng và mở khóa tức thì
 * - CHỈ ADMIN & SUPER_TEACHER được gọi
 * - Được phép reset cho TEACHER & SUPER_TEACHER (kể cả SUPER_TEACHER khác)
 * - CHẶN TUYỆT ĐỐI reset mật khẩu của ADMIN hoặc STUDENT
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã giáo viên không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_STAFF_ROLES,
      "Bạn không có quyền đặt lại mật khẩu cho nhân sự."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(
      req,
      resetTeacherPasswordSchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const { new_password } = validation.data;

    const { data: targetUser, error: findError } = await supabase
      .from("users")
      .select("id, full_name, username, role, is_deleted")
      .eq("id", id)
      .maybeSingle();

    if (findError || !targetUser || targetUser.is_deleted) {
      return apiError(
        "Không tìm thấy tài khoản giáo viên yêu cầu hoặc tài khoản đã bị xóa.",
        HttpStatus.NOT_FOUND
      );
    }

    if (!(RESETTABLE_STAFF_ROLES as readonly string[]).includes(targetUser.role)) {
      return apiError(
        "Không thể đặt lại mật khẩu cho tài khoản Quản trị viên hoặc Học sinh qua chức năng này.",
        HttpStatus.FORBIDDEN
      );
    }

    const { error: updateError } = await supabase
      .from("users")
      .update({
        password: new_password.trim(),
        failed_login_attempts: 0,
        locked_until: null,
        updated_at: new Date().toISOString(),
        updated_by: session.userId,
      })
      .eq("id", id)
      .in("role", RESETTABLE_STAFF_ROLES);

    if (updateError) {
      console.error(
        "Lỗi khi đặt lại mật khẩu giáo viên trong Supabase:",
        updateError.message
      );
      return apiError("Không thể đặt lại mật khẩu. Vui lòng thử lại sau.", {
        cause: updateError,
      });
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Reset mật khẩu nhân sự",
      entityType: "users",
      entityId: id,
      description: `Đặt lại mật khẩu và mở khóa tài khoản cho "${targetUser.full_name}" (@${targetUser.username}).`,
      req,
    });

    return apiSuccess(
      null,
      `Đã đặt lại mật khẩu thành công cho "${targetUser.full_name}" (@${targetUser.username})!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/teachers/[id]/reset-password:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi đặt lại mật khẩu.", {
      cause: err,
    });
  }
}
