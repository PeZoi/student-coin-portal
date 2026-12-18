import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { batchManageStudentsSchema } from "@/features/teacher/student-management/schemas/studentSchemas";
import { StudentBatchAction } from "@/features/teacher/student-management/types";

const ALLOWED_MANAGE_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const FORBIDDEN_MSG =
  "Chỉ Quản trị viên hoặc Tổ trưởng chuyên môn mới có quyền thao tác hàng loạt trên học sinh.";

interface BatchRpcResult {
  ok: boolean;
  status?: number;
  error?: string;
  affected_count?: number;
}

const ACTION_LABELS: Record<
  StudentBatchAction,
  { auditAction: string; pastTense: string }
> = {
  activate: {
    auditAction: "Kích hoạt hàng loạt học sinh",
    pastTense: "kích hoạt",
  },
  deactivate: {
    auditAction: "Tạm ngưng hàng loạt học sinh",
    pastTense: "tạm ngưng",
  },
  soft_delete: {
    auditAction: "Xóa mềm hàng loạt học sinh",
    pastTense: "chuyển vào thùng rác",
  },
  restore: {
    auditAction: "Khôi phục hàng loạt học sinh",
    pastTense: "khôi phục từ thùng rác",
  },
  permanent_delete: {
    auditAction: "Xóa vĩnh viễn hàng loạt học sinh",
    pastTense: "xóa vĩnh viễn",
  },
  unlock_pin: {
    auditAction: "Mở khóa PIN hàng loạt học sinh",
    pastTense: "mở khóa PIN",
  },
};

/**
 * POST /api/teacher/students/batch
 * Thực thi thao tác hàng loạt trên học sinh qua 1 Postgres RPC nguyên tử
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      ALLOWED_MANAGE_ROLES,
      FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(
      req,
      batchManageStudentsSchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const { student_ids, action } = validation.data;

    const { data, error: rpcError } = await supabase.rpc(
      "batch_manage_students_action",
      {
        p_student_ids: student_ids,
        p_action: action,
        p_actor_id: session.userId,
        p_actor_role: session.role,
      }
    );

    if (rpcError || !data) {
      console.error(
        "Lỗi RPC batch_manage_students_action:",
        rpcError?.message
      );
      return apiError(
        "Không thể thực hiện thao tác hàng loạt lúc này. Vui lòng thử lại.",
        { cause: rpcError }
      );
    }

    const rpcResult = data as BatchRpcResult;
    if (!rpcResult.ok) {
      return apiError(
        rpcResult.error || "Thao tác hàng loạt không hợp lệ.",
        rpcResult.status === 403 ? HttpStatus.FORBIDDEN : HttpStatus.BAD_REQUEST
      );
    }

    const affectedCount = Number(rpcResult.affected_count) || 0;
    const label = ACTION_LABELS[action];

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: label.auditAction,
      entityType: "users",
      description: `Đã ${label.pastTense} ${affectedCount} học sinh (từ ${student_ids.length} hồ sơ được chọn).`,
      newValues: {
        action,
        requested_count: student_ids.length,
        affected_count: affectedCount,
      },
      req,
    });

    return apiSuccess<{ affected_count: number }>(
      { affected_count: affectedCount },
      `Đã ${label.pastTense} ${affectedCount} học sinh thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/students/batch:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi thao tác hàng loạt.", {
      cause: err,
    });
  }
}
