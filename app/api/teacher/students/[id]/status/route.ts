import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants";
import { UserRole } from "@/constants/auth";
import { updateStudentStatusSchema } from "@/features/teacher/student-management/schemas/studentSchemas";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const ALLOWED_MANAGE_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];

/**
 * PATCH /api/teacher/students/[id]/status
 * Thay đổi trạng thái hoạt động học sinh (Tạm ngưng / Hoạt động)
 */
export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã học sinh không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      ALLOWED_MANAGE_ROLES,
      "Chỉ Quản trị viên hoặc Tổ trưởng chuyên môn mới có quyền đổi trạng thái học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(
      req,
      updateStudentStatusSchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const { is_active } = validation.data;

    const { data: studentRecord, error: findError } = await supabase
      .from("users")
      .select("id, full_name, is_active, is_deleted")
      .eq("id", id)
      .eq("role", UserRole.STUDENT)
      .maybeSingle();

    if (findError || !studentRecord) {
      return apiError(
        "Không tìm thấy hồ sơ học sinh yêu cầu.",
        HttpStatus.NOT_FOUND
      );
    }

    if (studentRecord.is_deleted) {
      return apiError(
        "Học sinh này đang ở trong thùng rác, không thể đổi trạng thái.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { error: updateError } = await supabase
      .from("users")
      .update({
        is_active,
        updated_at: new Date().toISOString(),
        updated_by: session.userId,
      })
      .eq("id", id);

    if (updateError) {
      console.error(
        "Lỗi khi cập nhật trạng thái học sinh:",
        updateError.message
      );
      return apiError(
        "Không thể cập nhật trạng thái học sinh. Vui lòng thử lại.",
        { cause: updateError }
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: is_active ? "Kích hoạt học sinh" : "Tạm ngưng học sinh",
      entityType: "users",
      entityId: id,
      description: is_active
        ? `Kích hoạt lại tài khoản học sinh "${studentRecord.full_name}".`
        : `Tạm ngưng tài khoản học sinh "${studentRecord.full_name}".`,
      oldValues: { is_active: studentRecord.is_active },
      newValues: { is_active },
      req,
    });

    return apiSuccess(
      null,
      is_active
        ? `Đã kích hoạt lại tài khoản cho bé "${studentRecord.full_name}"!`
        : `Đã tạm ngưng tài khoản của bé "${studentRecord.full_name}".`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PATCH /api/teacher/students/[id]/status:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi cập nhật trạng thái.", {
      cause: err,
    });
  }
}
