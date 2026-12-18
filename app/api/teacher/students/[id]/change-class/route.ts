import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { changeStudentClassSchema } from "@/features/teacher/student-management/schemas/studentSchemas";

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface ChangeClassRpcResult {
  ok: boolean;
  error?: string;
  updated_count?: number;
  new_class_id?: string | null;
  class_name?: string;
  student_names?: string[];
}

const ALLOWED_MANAGE_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];

/**
 * POST /api/teacher/students/[id]/change-class
 * Chuyển lớp học cho 1 học sinh (qua Postgres RPC nguyên tử `change_students_class_atomic`)
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã học sinh không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      ALLOWED_MANAGE_ROLES,
      "Chỉ Quản trị viên hoặc Tổ trưởng chuyên môn mới có quyền chuyển lớp học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, changeStudentClassSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { new_class_id, reset_progress = false } = validation.data;
    const targetClassId =
      new_class_id && new_class_id.trim() !== "" ? new_class_id.trim() : null;

    const { data, error: rpcError } = await supabase.rpc(
      "change_students_class_atomic",
      {
        p_student_ids: [id],
        p_new_class_id: targetClassId,
        p_reset_progress: reset_progress,
        p_actor_id: session.userId,
      }
    );

    if (rpcError || !data) {
      console.error(
        "Lỗi RPC change_students_class_atomic (single):",
        rpcError?.message
      );
      return apiError("Không thể chuyển lớp học sinh. Vui lòng thử lại.", {
        cause: rpcError,
      });
    }

    const rpcResult = data as ChangeClassRpcResult;
    if (!rpcResult.ok) {
      return apiError(
        rpcResult.error || "Không thể chuyển lớp học sinh.",
        HttpStatus.BAD_REQUEST
      );
    }

    const studentName = rpcResult.student_names?.[0] || "Học sinh";
    const targetClassName = rpcResult.class_name || "Chưa phân lớp";

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: reset_progress
        ? "Chuyển lớp & reset dữ liệu học sinh"
        : "Chuyển lớp học sinh",
      entityType: "users",
      entityId: id,
      description: `Chuyển học sinh "${studentName}" sang "${targetClassName}"${reset_progress ? " (đã làm mới tiến độ & xu)" : ""}.`,
      newValues: { class_id: targetClassId, reset_progress },
      req,
    });

    return apiSuccess(
      {
        new_class_id: targetClassId,
        class_name: targetClassName,
      },
      reset_progress
        ? `Đã chuyển học sinh "${studentName}" sang "${targetClassName}" và làm mới toàn bộ dữ liệu bài tập & số xu thành công!`
        : `Đã chuyển học sinh "${studentName}" sang "${targetClassName}" thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/students/[id]/change-class:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi chuyển lớp học sinh.", {
      cause: err,
    });
  }
}
