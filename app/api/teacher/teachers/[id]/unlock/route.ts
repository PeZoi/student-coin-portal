import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";

const MANAGE_STAFF_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];
const TARGET_STAFF_ROLES = [UserRole.TEACHER, UserRole.SUPER_TEACHER];

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/teachers/[id]/unlock
 * Mở khóa đăng nhập nhanh cho tài khoản giáo viên / tổ trưởng bị khóa do nhập sai mật khẩu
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
      "Bạn không có quyền mở khóa đăng nhập cho giáo viên."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const { data: updated, error: updateError } = await supabase
      .from("users")
      .update({
        failed_login_attempts: 0,
        locked_until: null,
        updated_at: new Date().toISOString(),
        updated_by: session.userId,
      })
      .eq("id", id)
      .in("role", TARGET_STAFF_ROLES)
      .eq("is_deleted", false)
      .select("id, full_name, username")
      .maybeSingle();

    if (updateError) {
      console.error("Lỗi khi mở khóa đăng nhập giáo viên:", updateError.message);
      return apiError("Không thể mở khóa đăng nhập. Vui lòng thử lại sau.", {
        cause: updateError,
      });
    }

    if (!updated) {
      return apiError(
        "Không tìm thấy tài khoản giáo viên hợp lệ.",
        HttpStatus.NOT_FOUND
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Mở khóa đăng nhập nhân sự",
      entityType: "users",
      entityId: id,
      description: `Mở khóa đăng nhập và đặt lại số lần sai mật khẩu cho "${updated.full_name}" (@${updated.username}).`,
      req,
    });

    return apiSuccess(
      null,
      `Đã mở khóa đăng nhập cho "${updated.full_name}"!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/teachers/[id]/unlock:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi mở khóa đăng nhập.", {
      cause: err,
    });
  }
}
