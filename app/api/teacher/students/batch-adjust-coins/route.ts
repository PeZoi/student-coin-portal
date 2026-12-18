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
import { batchAdjustStudentCoinsSchema } from "@/features/teacher/student-management/schemas/studentSchemas";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";

interface BatchAdjustRpcItem {
  student_id: string;
  full_name: string;
  old_coins: number;
  new_coins: number;
  old_spins: number;
  new_spins: number;
  new_total_earned: number;
}

interface BatchAdjustRpcResult {
  ok: boolean;
  error_code?: string;
  student_name?: string;
  current_coins?: number;
  current_spins?: number;
  results?: BatchAdjustRpcItem[];
}

/**
 * POST /api/teacher/students/batch-adjust-coins
 * Thưởng hoặc trừ xu & lượt quay cho nhiều học sinh cùng lúc trong 1 transaction nguyên tử
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền điều chỉnh số xu hoặc lượt quay của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(
      req,
      batchAdjustStudentCoinsSchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const { student_ids, type, amount, spins_change, reason, tx_type } =
      validation.data;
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
        p_student_ids: student_ids,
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
      console.error(
        "Lỗi RPC adjust_student_coins_atomic (batch):",
        rpcError?.message
      );
      return apiError(
        "Không thể điều chỉnh hàng loạt cho học sinh. Vui lòng thử lại.",
        { cause: rpcError }
      );
    }

    const rpcResult = data as BatchAdjustRpcResult;
    if (!rpcResult.ok) {
      if (rpcResult.error_code === "NOT_FOUND") {
        return apiError(
          "Một hoặc nhiều học sinh được chọn không tồn tại.",
          HttpStatus.NOT_FOUND
        );
      }
      if (rpcResult.error_code === "FORBIDDEN") {
        return apiError(
          `Bạn không được phân công phụ trách lớp của học sinh "${rpcResult.student_name ?? ""}".`,
          HttpStatus.FORBIDDEN
        );
      }
      if (rpcResult.error_code === "DELETED") {
        return apiError(
          `Học sinh "${rpcResult.student_name ?? ""}" đang ở trong thùng rác.`,
          HttpStatus.BAD_REQUEST
        );
      }
      if (rpcResult.error_code === "INSUFFICIENT_COINS") {
        return apiError(
          `Học sinh "${rpcResult.student_name ?? ""}" chỉ còn ${(
            rpcResult.current_coins ?? 0
          ).toLocaleString("vi-VN")} xu, không đủ để trừ ${amount.toLocaleString("vi-VN")} xu.`,
          HttpStatus.BAD_REQUEST
        );
      }
      if (rpcResult.error_code === "INSUFFICIENT_SPINS") {
        return apiError(
          `Học sinh "${rpcResult.student_name ?? ""}" chỉ còn ${
            rpcResult.current_spins ?? 0
          } lượt quay, không đủ để trừ ${Math.abs(spinDelta)} lượt.`,
          HttpStatus.BAD_REQUEST
        );
      }
      return apiError(
        "Yêu cầu điều chỉnh hàng loạt không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const updatedItems = (rpcResult.results ?? []).map((item) => ({
      student_id: item.student_id,
      new_coins: item.new_coins,
      new_spins: item.new_spins,
      new_total_earned: item.new_total_earned,
    }));

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action:
        amount > 0
          ? type === "add"
            ? "Thưởng xu hàng loạt"
            : "Trừ xu hàng loạt"
          : "Điều chỉnh lượt quay hàng loạt",
      entityType: "coin_transactions",
      description: `Điều chỉnh hàng loạt cho ${updatedItems.length} học sinh: ${
        amount > 0
          ? `${type === "add" ? "+" : "-"}${amount.toLocaleString("vi-VN")} xu`
          : ""
      }${amount > 0 && spinDelta !== 0 ? ", " : ""}${
        spinDelta !== 0 ? `${spinDelta > 0 ? "+" : ""}${spinDelta} lượt quay` : ""
      }${reason?.trim() ? ` (Lý do: ${reason.trim()})` : ""}.`,
      newValues: { count: updatedItems.length, type, amount, spins_change: spinDelta },
      req,
    });

    return apiSuccess(
      { items: updatedItems },
      amount > 0
        ? type === "add"
          ? `Đã thưởng +${amount.toLocaleString("vi-VN")} xu cho ${updatedItems.length} học sinh!`
          : `Đã trừ ${amount.toLocaleString("vi-VN")} xu cho ${updatedItems.length} học sinh.`
        : spinDelta > 0
          ? `Đã tặng +${spinDelta} lượt quay cho ${updatedItems.length} học sinh!`
          : `Đã trừ ${Math.abs(spinDelta)} lượt quay cho ${updatedItems.length} học sinh.`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/students/batch-adjust-coins:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi hệ thống khi điều chỉnh xu/lượt quay hàng loạt.",
      { cause: err }
    );
  }
}
