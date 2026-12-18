import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants";
import { assertTeacherCanAccessStudentServer } from "@/features/teacher/student-roster/services/studentAccessServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/students/[id]/unlock
 * Mở khóa tức thì tài khoản học sinh bị tạm khóa mã PIN (có kiểm tra phân quyền lớp)
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền mở khóa tài khoản học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const access = await assertTeacherCanAccessStudentServer(session, id);
    if (!access.ok) {
      return access.response;
    }
    const studentRecord = access.student;

    if (studentRecord.is_deleted) {
      return apiError(
        "Học sinh này đang ở trong thùng rác, không thể mở khóa.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { error: unlockError } = await supabase
      .from("users")
      .update({
        failed_login_attempts: 0,
        locked_until: null,
        updated_at: new Date().toISOString(),
        updated_by: session.userId,
      })
      .eq("id", studentRecord.id);

    if (unlockError) {
      console.error("Lỗi khi mở khóa học sinh:", unlockError.message);
      return apiError(
        "Không thể mở khóa tài khoản học sinh. Vui lòng thử lại.",
        { cause: unlockError }
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Mở khóa học sinh",
      entityType: "users",
      entityId: studentRecord.id,
      description: `Mở khóa tài khoản bị khóa mã PIN cho học sinh "${studentRecord.full_name}".`,
      oldValues: {
        failed_login_attempts: studentRecord.failed_login_attempts,
        locked_until: studentRecord.locked_until,
      },
      newValues: { failed_login_attempts: 0, locked_until: null },
      req,
    });

    return apiSuccess(
      { student_id: studentRecord.id, unlocked: true },
      `Đã mở khóa tài khoản thành công cho bé "${studentRecord.full_name}"!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/students/[id]/unlock:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi mở khóa tài khoản.", {
      cause: err,
    });
  }
}
