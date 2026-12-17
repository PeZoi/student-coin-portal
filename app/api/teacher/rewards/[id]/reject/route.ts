import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants/http";
import {
  ExchangeChoiceType,
  ExchangeRequestStatus,
  REWARD_REJECT_QUICK_REASONS,
} from "@/constants/rewards";
import {
  rejectRewardSchema,
  rewardIdParamSchema,
} from "@/features/teacher/reward-management/schemas/rewardSchemas";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface RejectRpcResult {
  ok: boolean;
  error_code?: string;
  student_name?: string;
  choice_type?: string;
  rejection_reason?: string;
  refunded_coins?: number;
  refunded_gifts?: number;
  processed_at?: string;
  processor_name?: string | null;
}

/**
 * POST /api/teacher/rewards/[id]/reject
 * Từ chối yêu cầu đổi quà & hoàn xu / hộp quà qua 1 Postgres RPC nguyên tử
 * - Khóa dòng FOR UPDATE trên cả monthly_exchange_requests và users
 * - Triệt tiêu hoàn toàn Race Condition Double-Refund & Lost Update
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
      "Bạn không có quyền từ chối yêu cầu đổi quà."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    // Đọc & xác thực lý do từ chối (cho phép body rỗng để fallback lý do mặc định)
    let reason: string = REWARD_REJECT_QUICK_REASONS.DEFAULT_REASON;
    const rawBody = await req.text();
    if (rawBody.trim()) {
      let jsonBody: unknown = null;
      try {
        jsonBody = JSON.parse(rawBody);
      } catch {
        return apiError(
          "Dữ liệu gửi lên không đúng định dạng JSON.",
          HttpStatus.BAD_REQUEST
        );
      }
      const parsedBody = rejectRewardSchema.safeParse(jsonBody);
      if (!parsedBody.success) {
        return apiError(
          parsedBody.error.issues[0]?.message || "Lý do từ chối không hợp lệ.",
          HttpStatus.BAD_REQUEST
        );
      }
      if (parsedBody.data.reason && parsedBody.data.reason.trim()) {
        reason = parsedBody.data.reason.trim();
      }
    }

    const access = await resolveAuthorizedClassIds(session);
    if (!access.authorized) {
      return apiError(
        "Bạn chưa được phân công phụ trách lớp học nào.",
        HttpStatus.FORBIDDEN
      );
    }

    const { data, error: rpcError } = await supabase.rpc(
      "reject_teacher_reward_request",
      {
        p_request_id: parsedId.data,
        p_actor_id: session.userId,
        p_reason: reason,
        p_allowed_class_ids: access.targetClassIds,
      }
    );

    if (rpcError || !data) {
      console.error("Lỗi RPC reject_teacher_reward_request:", rpcError?.message);
      return apiError("Không thể từ chối yêu cầu đổi quà. Vui lòng thử lại.", {
        cause: rpcError,
      });
    }

    const rpcResult = data as RejectRpcResult;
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
      if (rpcResult.error_code === "STUDENT_NOT_FOUND") {
        return apiError("Không tìm thấy hồ sơ học sinh.", HttpStatus.NOT_FOUND);
      }
      return apiError(
        "Chỉ có thể từ chối các yêu cầu đang ở trạng thái 'Chờ cô duyệt'.",
        HttpStatus.BAD_REQUEST
      );
    }

    const studentName = rpcResult.student_name || "Học sinh";
    const finalReason = rpcResult.rejection_reason || reason;
    const isSpinGift = rpcResult.choice_type === ExchangeChoiceType.SPIN_GIFT;
    const refundedCoins = rpcResult.refunded_coins ?? 0;

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: isSpinGift ? "Từ chối đơn quà vòng quay" : "Từ chối đơn đổi quà",
      entityType: "monthly_exchange_requests",
      entityId: parsedId.data,
      description: isSpinGift
        ? `Từ chối đơn quà vòng quay của "${studentName}" (hoàn 1 hộp quà). Lý do: ${finalReason}.`
        : `Từ chối đơn đổi quà của "${studentName}" và hoàn ${refundedCoins.toLocaleString("vi-VN")} xu. Lý do: ${finalReason}.`,
      oldValues: { status: ExchangeRequestStatus.PENDING },
      newValues: isSpinGift
        ? { status: ExchangeRequestStatus.REJECTED, reason: finalReason }
        : {
            status: ExchangeRequestStatus.REJECTED,
            refunded_coins: refundedCoins,
            reason: finalReason,
          },
      req,
    });

    return apiSuccess(
      {
        processed_at: rpcResult.processed_at ?? new Date().toISOString(),
        processor_name: rpcResult.processor_name ?? null,
      },
      isSpinGift
        ? `Đã từ chối yêu cầu của học sinh ${studentName} và hoàn lại 1 lượt mở Hộp quà (Spin)!`
        : `Đã từ chối yêu cầu của học sinh ${studentName} và hoàn lại ${refundedCoins.toLocaleString("vi-VN")} xu vào Heo Đất!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại POST /api/teacher/rewards/[id]/reject:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi từ chối yêu cầu đổi quà.", {
      cause: err,
    });
  }
}
