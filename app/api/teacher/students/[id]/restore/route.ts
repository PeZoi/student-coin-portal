import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants";
import { UserRole } from "@/constants/auth";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/students/[id]/restore
 * Khôi phục hồ sơ học sinh từ thùng rác (Chỉ Quản trị viên tối cao Admin)
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã học sinh không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      "Chỉ Quản trị viên tối cao (Admin) mới có quyền khôi phục hồ sơ học sinh từ thùng rác."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const { data: targetStudent, error: findError } = await supabase
      .from("users")
      .select("id, full_name, is_deleted")
      .eq("id", id)
      .eq("role", UserRole.STUDENT)
      .maybeSingle();

    if (findError || !targetStudent) {
      return apiError(
        "Không tìm thấy hồ sơ học sinh yêu cầu.",
        HttpStatus.NOT_FOUND
      );
    }

    if (!targetStudent.is_deleted) {
      return apiError(
        "Học sinh này đang hoạt động bình thường, không nằm trong thùng rác.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { error: restoreError } = await supabase
      .from("users")
      .update({
        is_deleted: false,
        is_active: true,
        deleted_at: null,
        deleted_by: null,
        updated_at: new Date().toISOString(),
        updated_by: session.userId,
      })
      .eq("id", id);

    if (restoreError) {
      console.error("Lỗi khi khôi phục học sinh:", restoreError.message);
      return apiError("Không thể khôi phục hồ sơ học sinh. Vui lòng thử lại.", {
        cause: restoreError,
      });
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Khôi phục học sinh",
      entityType: "users",
      entityId: id,
      description: `Khôi phục hồ sơ học sinh "${targetStudent.full_name}" từ thùng rác.`,
      oldValues: { is_deleted: true },
      newValues: { is_deleted: false, is_active: true },
      req,
    });

    return apiSuccess(
      null,
      `Đã khôi phục hồ sơ học sinh "${targetStudent.full_name}" thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/students/[id]/restore:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi khôi phục học sinh.", {
      cause: err,
    });
  }
}
