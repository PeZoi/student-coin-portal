import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants/http";
import { ExchangeChoiceType, ExchangeRequestStatus } from "@/constants/rewards";
import { rewardIdParamSchema } from "@/features/teacher/reward-management/schemas/rewardSchemas";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface ApproveRpcApprovedItem {
  id: string;
  student_name: string;
  choice_type: string;
  coins_to_exchange: number;
  amount_vnd: number;
}

interface ApproveRpcResult {
  ok: boolean;
  error_code?: string;
  approved_count?: number;
  approved_ids?: string[];
  processed_at?: string;
  processor_name?: string | null;
  items?: ApproveRpcApprovedItem[];
}

/**
 * POST /api/teacher/rewards/[id]/approve
 * Duyệt yêu cầu đổi quà của học sinh qua 1 Postgres RPC nguyên tử (FOR UPDATE)
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const parsedId = rewardIdParamSchema.safeParse(id);
    if (!parsedId.success) {
      return apiError(
        parsedId.error.issues[0]?.message || "Mã yêu cầu đổi quà không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền duyệt yêu cầu đổi quà."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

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
        p_request_ids: [parsedId.data],
        p_actor_id: session.userId,
        p_allowed_class_ids: access.targetClassIds,
      }
    );

    if (rpcError || !data) {
      console.error("Lỗi RPC approve_teacher_reward_requests:", rpcError?.message);
      return apiError("Không thể duyệt yêu cầu đổi quà. Vui lòng thử lại.", {
        cause: rpcError,
      });
    }

    const rpcResult = data as ApproveRpcResult;
    if (!rpcResult.ok) {
      if (rpcResult.error_code === "NOT_FOUND") {
        return apiError("Không tìm thấy yêu cầu đổi quà.", HttpStatus.NOT_FOUND);
      }
      if (rpcResult.error_code === "FORBIDDEN") {
        return apiError(
          "Bạn không được phân công phụ trách lớp của học sinh này.",
          HttpStatus.FORBIDDEN
        );
      }
      return apiError(
        "Chỉ có thể duyệt các yêu cầu đang ở trạng thái 'Chờ cô duyệt'.",
        HttpStatus.BAD_REQUEST
      );
    }

    const approvedItem = rpcResult.items?.[0];
    const studentName = approvedItem?.student_name || "Học sinh";
    const coinsToExchange = approvedItem?.coins_to_exchange ?? 0;
    const amountVnd = approvedItem?.amount_vnd ?? 0;
    const rewardDescription =
      approvedItem?.choice_type === ExchangeChoiceType.CASH
        ? `tiền mặt ${amountVnd.toLocaleString("vi-VN")} đ`
        : approvedItem?.choice_type === ExchangeChoiceType.SPIN_GIFT
          ? "món quà trúng thưởng vòng quay"
          : "món quà tặng tự chọn";

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Duyệt đơn đổi quà",
      entityType: "monthly_exchange_requests",
      entityId: parsedId.data,
      description: `Duyệt đơn đổi ${rewardDescription} cho học sinh "${studentName}" (${coinsToExchange.toLocaleString("vi-VN")} xu).`,
      oldValues: { status: ExchangeRequestStatus.PENDING },
      newValues: { status: ExchangeRequestStatus.COMPLETED },
      req,
    });

    return apiSuccess(
      {
        processed_at: rpcResult.processed_at ?? new Date().toISOString(),
        processor_name: rpcResult.processor_name ?? null,
      },
      `Đã duyệt thành công yêu cầu ${rewardDescription} của học sinh ${studentName}!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại POST /api/teacher/rewards/[id]/approve:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi duyệt yêu cầu đổi quà.", {
      cause: err,
    });
  }
}
