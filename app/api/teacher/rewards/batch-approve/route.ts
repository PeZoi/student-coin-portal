import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants/http";
import { batchApproveRewardsSchema } from "@/features/teacher/reward-management/schemas/rewardSchemas";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";

interface BatchApproveRpcResult {
  ok: boolean;
  error_code?: string;
  approved_count?: number;
  approved_ids?: string[];
  processed_at?: string;
  processor_name?: string | null;
}

/**
 * POST /api/teacher/rewards/batch-approve
 * Duyệt và trao quà hàng loạt qua 1 Postgres RPC nguyên tử (FOR UPDATE)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền duyệt yêu cầu đổi quà."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, batchApproveRewardsSchema);
    if (!validation.success) {
      return validation.response;
    }

    const uniqueIds = Array.from(new Set(validation.data.requestIds));
    const access = await resolveAuthorizedClassIds(session);
    if (!access.authorized) {
      return apiError(
        "Bạn chưa được phân công phụ trách lớp học nào.",
        HttpStatus.FORBIDDEN
      );
    }

    const { data, error: rpcError } = await supabase.rpc(
      "approve_teacher_reward_requests",
      {
        p_request_ids: uniqueIds,
        p_actor_id: session.userId,
        p_allowed_class_ids: access.targetClassIds,
      }
    );

    if (rpcError || !data) {
      console.error("Lỗi RPC approve_teacher_reward_requests (batch):", rpcError?.message);
      return apiError("Không thể duyệt các yêu cầu đã chọn. Vui lòng thử lại.", {
        cause: rpcError,
      });
    }

    const rpcResult = data as BatchApproveRpcResult;
    if (!rpcResult.ok) {
      if (rpcResult.error_code === "FORBIDDEN") {
        return apiError(
          "Bạn không có quyền duyệt học sinh thuộc các lớp này.",
          HttpStatus.FORBIDDEN
        );
      }
      return apiError(
        "Không tìm thấy yêu cầu hợp lệ nào ở trạng thái 'Chờ cô duyệt'.",
        HttpStatus.BAD_REQUEST
      );
    }

    const approvedIds = rpcResult.approved_ids ?? [];
    const approvedCount = rpcResult.approved_count ?? approvedIds.length;

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Duyệt hàng loạt đơn đổi quà",
      entityType: "monthly_exchange_requests",
      description: `Duyệt hàng loạt ${approvedCount} đơn đổi quà Heo Đất.`,
      newValues: { approved_count: approvedCount, approved_ids: approvedIds },
      req,
    });

    return apiSuccess(
      {
        approved_ids: approvedIds,
        processed_at: rpcResult.processed_at ?? new Date().toISOString(),
        processor_name: rpcResult.processor_name ?? null,
      },
      `Đã duyệt và trao quà thành công cho ${approvedCount} học sinh!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại POST /api/teacher/rewards/batch-approve:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi duyệt hàng loạt.", {
      cause: err,
    });
  }
}
