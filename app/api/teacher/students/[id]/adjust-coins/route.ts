import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import {
  HttpStatus,
  CoinTxType,
  formatCoinTxDescription,
} from "@/constants";
import { adjustStudentCoinsSchema } from "@/features/teacher/student-management/schemas/studentSchemas";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";
import { uuidParamSchema } from "@/features/teacher/student-roster/services/studentAccessServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface AdjustCoinsRpcItem {
  student_id: string;
  full_name: string;
  old_coins: number;
  new_coins: number;
  old_spins: number;
  new_spins: number;
  new_total_earned: number;
}

interface AdjustCoinsRpcResult {
  ok: boolean;
  error_code?: string;
  student_name?: string;
  current_coins?: number;
  current_spins?: number;
  results?: AdjustCoinsRpcItem[];
}

/**
 * POST /api/teacher/students/[id]/adjust-coins
 * Thưởng hoặc trừ xu Heo Đất & lượt quay may mắn nguyên tử qua 1 Postgres RPC (FOR UPDATE + chống IDOR)
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const parsedId = uuidParamSchema.safeParse(id);
    if (!parsedId.success) {
      return apiError("Mã học sinh không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền điều chỉnh số xu hoặc lượt quay của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, adjustStudentCoinsSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { type, amount, spins_change, reason, tx_type } = validation.data;
    const spinDelta = spins_change ?? 0;

    const access = await resolveAuthorizedClassIds(session);
    if (!access.authorized) {
      return apiError(
        "Bạn chưa được phân công phụ trách lớp học nào.",
        HttpStatus.FORBIDDEN
      );
    }

    const resolvedTxType =
      tx_type === CoinTxType.SPEAKING_REWARD
        ? CoinTxType.SPEAKING_REWARD
        : CoinTxType.MANUAL_ADJUST;
    const fullDescription = formatCoinTxDescription(reason, spinDelta);

    const { data, error: rpcError } = await supabase.rpc(
      "adjust_student_coins_atomic",
      {
        p_student_ids: [parsedId.data],
        p_actor_id: session.userId,
        p_allowed_class_ids: access.targetClassIds,
        p_type: type,
        p_amount: amount,
        p_spins_change: spinDelta,
        p_reason: reason,
        p_tx_type: resolvedTxType,
        p_tx_description: fullDescription,
      }
    );

    if (rpcError || !data) {
      console.error("Lỗi RPC adjust_student_coins_atomic:", rpcError?.message);
      return apiError(
        "Không thể cập nhật số dư của học sinh. Vui lòng thử lại.",
        { cause: rpcError }
      );
    }

    const rpcResult = data as AdjustCoinsRpcResult;
    if (!rpcResult.ok) {
      if (rpcResult.error_code === "NOT_FOUND") {
        return apiError(
          "Không tìm thấy hồ sơ học sinh yêu cầu.",
          HttpStatus.NOT_FOUND
        );
      }
      if (rpcResult.error_code === "FORBIDDEN") {
        return apiError(
          "Bạn không được phân công phụ trách lớp của học sinh này.",
          HttpStatus.FORBIDDEN
        );
      }
      if (rpcResult.error_code === "DELETED") {
        return apiError(
          "Học sinh này đang ở trong thùng rác, không thể điều chỉnh xu/lượt quay.",
          HttpStatus.BAD_REQUEST
        );
      }
      if (rpcResult.error_code === "INSUFFICIENT_COINS") {
        return apiError(
          `Số xu trừ (${amount.toLocaleString("vi-VN")} xu) vượt quá số dư hiện tại của bé (${(
            rpcResult.current_coins ?? 0
          ).toLocaleString("vi-VN")} xu).`,
          HttpStatus.BAD_REQUEST
        );
      }
      if (rpcResult.error_code === "INSUFFICIENT_SPINS") {
        return apiError(
          `Số lượt quay trừ (${Math.abs(spinDelta)} lượt) vượt quá số lượt hiện có của bé (${
            rpcResult.current_spins ?? 0
          } lượt).`,
          HttpStatus.BAD_REQUEST
        );
      }
      return apiError(
        "Yêu cầu điều chỉnh số xu hoặc lượt quay không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const item = rpcResult.results?.[0];
    if (!item) {
      return apiError("Không nhận được kết quả cập nhật số dư.");
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action:
        amount > 0
          ? type === "add"
            ? "Thưởng xu học sinh"
            : "Trừ xu học sinh"
          : "Điều chỉnh lượt quay học sinh",
      entityType: "coin_transactions",
      entityId: item.student_id,
      description: `Điều chỉnh cho học sinh "${item.full_name}": ${
        amount > 0
          ? `${type === "add" ? "+" : "-"}${amount.toLocaleString("vi-VN")} xu`
          : ""
      }${amount > 0 && spinDelta !== 0 ? ", " : ""}${
        spinDelta !== 0 ? `${spinDelta > 0 ? "+" : ""}${spinDelta} lượt quay` : ""
      }${reason?.trim() ? ` (Lý do: ${reason.trim()})` : ""}.`,
      oldValues: { current_coins: item.old_coins, free_spins: item.old_spins },
      newValues: { current_coins: item.new_coins, free_spins: item.new_spins },
      req,
    });

    return apiSuccess(
      {
        student_id: item.student_id,
        new_coins: item.new_coins,
        new_spins: item.new_spins,
        new_total_earned: item.new_total_earned,
      },
      amount > 0
        ? type === "add"
          ? `Đã thưởng +${amount.toLocaleString("vi-VN")} xu cho bé "${item.full_name}"!`
          : `Đã trừ ${amount.toLocaleString("vi-VN")} xu của bé "${item.full_name}".`
        : spinDelta > 0
          ? `Đã thưởng +${spinDelta} lượt quay cho bé "${item.full_name}"!`
          : `Đã trừ ${Math.abs(spinDelta)} lượt quay của bé "${item.full_name}".`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/students/[id]/adjust-coins:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi hệ thống khi điều chỉnh xu hoặc lượt quay.",
      { cause: err }
    );
  }
}
