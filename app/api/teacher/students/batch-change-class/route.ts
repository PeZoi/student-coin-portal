import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { batchChangeStudentClassSchema } from "@/features/teacher/student-management/schemas/studentSchemas";

interface ChangeClassRpcResult {
  ok: boolean;
  error?: string;
  updated_count?: number;
  new_class_id?: string | null;
  class_name?: string;
}

const ALLOWED_MANAGE_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];

/**
 * POST /api/teacher/students/batch-change-class
 * Chuyển lớp học hàng loạt cho nhiều học sinh (qua Postgres RPC nguyên tử `change_students_class_atomic`)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      ALLOWED_MANAGE_ROLES,
      "Chỉ Quản trị viên hoặc Tổ trưởng chuyên môn mới có quyền chuyển lớp hàng loạt."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(
      req,
      batchChangeStudentClassSchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const { student_ids, new_class_id, reset_progress = false } =
      validation.data;
    const targetClassId =
      new_class_id && new_class_id.trim() !== "" ? new_class_id.trim() : null;

    const { data, error: rpcError } = await supabase.rpc(
      "change_students_class_atomic",
      {
        p_student_ids: student_ids,
        p_new_class_id: targetClassId,
        p_reset_progress: reset_progress,
        p_actor_id: session.userId,
      }
    );

    if (rpcError || !data) {
      console.error(
        "Lỗi RPC change_students_class_atomic (batch):",
        rpcError?.message
      );
      return apiError(
        "Không thể thực hiện chuyển lớp hàng loạt. Vui lòng thử lại.",
        { cause: rpcError }
      );
    }

    const rpcResult = data as ChangeClassRpcResult;
    if (!rpcResult.ok) {
      return apiError(
        rpcResult.error || "Không thể chuyển lớp hàng loạt.",
        HttpStatus.BAD_REQUEST
      );
    }

    const updatedCount = Number(rpcResult.updated_count) || student_ids.length;
    const targetClassName = rpcResult.class_name || "Chưa phân lớp";

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: reset_progress
        ? "Chuyển lớp hàng loạt & reset dữ liệu"
        : "Chuyển lớp hàng loạt",
      entityType: "users",
      description: `Chuyển ${updatedCount} học sinh sang "${targetClassName}"${reset_progress ? " (đã làm mới tiến độ & xu)" : ""}.`,
      newValues: {
        student_count: updatedCount,
        new_class_id: targetClassId,
        reset_progress,
      },
      req,
    });

    return apiSuccess(
      {
        updated_count: updatedCount,
        new_class_id: targetClassId,
        class_name: targetClassName,
      },
      reset_progress
        ? `Đã chuyển ${updatedCount} học sinh sang "${targetClassName}" và làm mới toàn bộ dữ liệu bài tập & số xu thành công!`
        : `Đã chuyển ${updatedCount} học sinh sang "${targetClassName}" thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/students/batch-change-class:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi chuyển lớp hàng loạt.", {
      cause: err,
    });
  }
}
