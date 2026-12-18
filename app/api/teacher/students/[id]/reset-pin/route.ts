import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants";
import { resetStudentPinSchema } from "@/features/teacher/student-management/schemas/studentSchemas";
import { assertTeacherCanAccessStudentServer } from "@/features/teacher/student-roster/services/studentAccessServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/students/[id]/reset-pin
 * Đặt lại mã PIN 4 chữ số cho học sinh và mở khóa tài khoản tức thì (có kiểm tra phân quyền lớp)
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền đặt lại mã PIN cho học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, resetStudentPinSchema);
    if (!validation.success) {
      return validation.response;
    }

    const access = await assertTeacherCanAccessStudentServer(session, id);
    if (!access.ok) {
      return access.response;
    }
    const studentRecord = access.student;

    if (studentRecord.is_deleted) {
      return apiError(
        "Học sinh này đang ở trong thùng rác, không thể đổi mã PIN.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { error: updateError } = await supabase
      .from("users")
      .update({
        pin_number: validation.data.new_pin,
        failed_login_attempts: 0,
        locked_until: null,
        updated_at: new Date().toISOString(),
        updated_by: session.userId,
      })
      .eq("id", studentRecord.id);

    if (updateError) {
      console.error("Lỗi khi đặt lại mã PIN:", updateError.message);
      return apiError(
        "Không thể đặt lại mã PIN cho học sinh. Vui lòng thử lại.",
        { cause: updateError }
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Reset mã PIN học sinh",
      entityType: "users",
      entityId: studentRecord.id,
      description: `Đặt lại mã PIN mới và mở khóa tài khoản cho học sinh "${studentRecord.full_name}".`,
      req,
    });

    return apiSuccess(
      { student_id: studentRecord.id },
      `Đã cập nhật mã PIN mới và mở khóa thành công cho bé "${studentRecord.full_name}"!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/students/[id]/reset-pin:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi đặt lại mã PIN.", { cause: err });
  }
}
