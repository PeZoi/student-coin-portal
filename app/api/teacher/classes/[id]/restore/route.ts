import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, PostgresErrorCode, UserRole } from "@/constants";
import { escapeSqlWildcards } from "@/lib/utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/classes/[id]/restore
 * Khôi phục lớp học từ thùng rác về trạng thái hoạt động (CHỈ ADMIN)
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã lớp học không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      "Chỉ Quản trị viên tối cao (Admin) mới có quyền khôi phục lớp học."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const { data: targetClass, error: findError } = await supabase
      .from("classes")
      .select("id, class_name, is_deleted")
      .eq("id", id)
      .maybeSingle();

    if (findError || !targetClass) {
      return apiError("Không tìm thấy lớp học yêu cầu.", HttpStatus.NOT_FOUND);
    }

    if (!targetClass.is_deleted) {
      return apiError(
        "Lớp học này hiện không nằm trong thùng rác.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { data: duplicateClass } = await supabase
      .from("classes")
      .select("id, class_name")
      .eq("is_deleted", false)
      .ilike("class_name", escapeSqlWildcards(targetClass.class_name.trim()))
      .maybeSingle();

    if (duplicateClass) {
      return apiError(
        `Không thể khôi phục vì đã có lớp học "${duplicateClass.class_name}" đang hoạt động cùng tên. Vui lòng đổi tên lớp học trước khi khôi phục.`,
        HttpStatus.CONFLICT
      );
    }

    const { data: restoredClass, error: restoreError } = await supabase
      .from("classes")
      .update({
        is_deleted: false,
        is_active: true,
        deleted_at: null,
        deleted_by: null,
        updated_at: new Date().toISOString(),
        updated_by: session.userId,
      })
      .eq("id", id)
      .eq("is_deleted", true)
      .select("id, class_name")
      .maybeSingle();

    if (restoreError || !restoredClass) {
      if (restoreError?.code === PostgresErrorCode.UNIQUE_VIOLATION) {
        return apiError(
          "Tên lớp học này bị trùng lặp với một lớp học khác đang hoạt động.",
          HttpStatus.CONFLICT
        );
      }
      console.error("Lỗi khi khôi phục lớp học:", restoreError?.message);
      return apiError("Không thể khôi phục lớp học. Vui lòng thử lại sau.", {
        cause: restoreError,
      });
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Khôi phục lớp học",
      entityType: "classes",
      entityId: restoredClass.id,
      description: `Khôi phục lớp học "${restoredClass.class_name}" từ thùng rác.`,
      oldValues: { is_deleted: true },
      newValues: { is_deleted: false, is_active: true },
      req,
    });

    return apiSuccess(
      null,
      `Đã khôi phục lớp học "${restoredClass.class_name}" thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/classes/[id]/restore:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi khôi phục lớp học.", {
      cause: err,
    });
  }
}
