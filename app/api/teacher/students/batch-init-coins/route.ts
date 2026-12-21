import { z } from "zod";
import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import {
  COIN_TX_DESCRIPTIONS,
  CoinTxType,
  HttpStatus,
} from "@/constants";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";

const batchInitCoinsSchema = z.object({
  items: z
    .array(
      z.object({
        student_id: z.string().min(1, "ID học sinh không hợp lệ."),
        target_coins: z
          .number()
          .int("Số xu phải là số nguyên.")
          .min(0, "Số xu không được âm.")
          .max(10_000_000, "Số xu vượt quá giới hạn cho phép."),
      })
    )
    .min(1, "Vui lòng nhập ít nhất 1 học sinh cần cập nhật.")
    .max(200, "Chỉ hỗ trợ cập nhật tối đa 200 học sinh mỗi lần."),
});

interface AdjustRpcResultItem {
  student_id: string;
  full_name: string;
  old_coins: number;
  new_coins: number;
  old_spins: number;
  new_spins: number;
  new_total_earned: number;
}

interface AdjustRpcResponse {
  ok: boolean;
  error_code?: string;
  student_name?: string;
  results?: AdjustRpcResultItem[];
}

/**
 * POST /api/teacher/students/batch-init-coins
 * Khởi tạo / cập nhật nhanh số dư xu cho từng học sinh với mức xu riêng biệt
 * - Chạy song song qua RPC nguyên tử `adjust_student_coins_atomic`
 * - Bỏ qua các học sinh có số xu không thay đổi
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền khởi tạo số xu cho học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, batchInitCoinsSchema);
    if (!validation.success) {
      return validation.response;
    }

    const access = await resolveAuthorizedClassIds(session);
    if (!access.authorized) {
      return apiError(
        "Bạn chưa được phân công phụ trách lớp học nào.",
        HttpStatus.FORBIDDEN
      );
    }

    // Lọc trùng student_id (ưu tiên giá trị sau cùng)
    const targetMap = new Map<string, number>();
    for (const item of validation.data.items) {
      targetMap.set(item.student_id, item.target_coins);
    }

    const studentIds = Array.from(targetMap.keys());
    const { data: currentRows, error: fetchError } = await supabase
      .from("users")
      .select("id, full_name, phone_zalo, current_coins, is_deleted")
      .in("id", studentIds);

    if (fetchError || !currentRows) {
      console.error(
        "Lỗi truy vấn số dư hiện tại (batch-init-coins):",
        fetchError?.message
      );
      return apiError("Không thể kiểm tra số dư hiện tại của học sinh.", {
        cause: fetchError,
      });
    }

    const phoneMap = new Map<string, string>();
    const tasks: Array<{
      student_id: string;
      type: "add" | "deduct";
      amount: number;
    }> = [];

    for (const row of currentRows) {
      if (row.is_deleted) continue;
      if (row.phone_zalo) {
        phoneMap.set(row.id, row.phone_zalo);
      }
      const target = targetMap.get(row.id);
      if (target === undefined) continue;
      const current = Number(row.current_coins ?? 0);
      const delta = target - current;
      if (delta === 0) continue;

      tasks.push({
        student_id: row.id,
        type: delta > 0 ? "add" : "deduct",
        amount: Math.abs(delta),
      });
    }

    if (tasks.length === 0) {
      return apiSuccess(
        { items: [] },
        "Không có học sinh nào thay đổi số dư xu."
      );
    }

    const reason = COIN_TX_DESCRIPTIONS.INITIAL_GRANT;
    const rpcResponses = await Promise.all(
      tasks.map((task) =>
        supabase.rpc("adjust_student_coins_atomic", {
          p_student_ids: [task.student_id],
          p_actor_id: session.userId,
          p_allowed_class_ids: access.targetClassIds,
          p_type: task.type,
          p_amount: task.amount,
          p_spins_change: 0,
          p_reason: reason,
          p_tx_type: CoinTxType.MANUAL_ADJUST,
          p_tx_description: reason,
        })
      )
    );

    const updatedItems: Array<{
      student_id: string;
      new_coins: number;
      new_spins: number;
      new_total_earned: number;
    }> = [];
    const oldValues: Record<string, unknown> = {};
    const newValues: Record<string, unknown> = {};
    const detailSummaries: string[] = [];
    const failedNames: string[] = [];
    const usedLabels = new Map<string, number>();

    for (const res of rpcResponses) {
      if (res.error || !res.data) {
        failedNames.push("1 học sinh");
        continue;
      }
      const rpcResult = res.data as AdjustRpcResponse;
      if (!rpcResult.ok) {
        failedNames.push(rpcResult.student_name ?? "1 học sinh");
        continue;
      }
      const first = rpcResult.results?.[0];
      if (first) {
        updatedItems.push({
          student_id: first.student_id,
          new_coins: first.new_coins,
          new_spins: first.new_spins,
          new_total_earned: first.new_total_earned,
        });

        const baseName = first.full_name || "Học sinh";
        const phone = phoneMap.get(first.student_id);
        const nameWithPhone = phone ? `${baseName} - ${phone}` : baseName;
        const count = (usedLabels.get(nameWithPhone) ?? 0) + 1;
        usedLabels.set(nameWithPhone, count);
        const label =
          count > 1 ? `${nameWithPhone} (#${count})` : nameWithPhone;

        const oldFormatted = first.old_coins.toLocaleString("vi-VN");
        const newFormatted = first.new_coins.toLocaleString("vi-VN");
        const delta = first.new_coins - first.old_coins;
        const deltaText = `${delta >= 0 ? "+" : ""}${delta.toLocaleString("vi-VN")}`;

        oldValues[label] = `${oldFormatted} xu`;
        newValues[label] = `${newFormatted} xu (${deltaText})`;
        detailSummaries.push(`${label}: ${oldFormatted} → ${newFormatted} xu`);
      }
    }

    if (updatedItems.length === 0) {
      return apiError(
        "Không thể cập nhật số dư xu. Vui lòng kiểm tra lại quyền phụ trách lớp.",
        HttpStatus.BAD_REQUEST
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Khởi tạo xu hàng loạt",
      entityType: "coin_transactions",
      description: `Khởi tạo số dư xu cho ${updatedItems.length} học sinh${
        failedNames.length > 0 ? ` (${failedNames.length} lỗi)` : ""
      }: ${detailSummaries.join(", ")}.`,
      oldValues,
      newValues,
      req,
    });

    const msg =
      failedNames.length > 0
        ? `Đã cập nhật xu cho ${updatedItems.length} học sinh (${failedNames.length} học sinh không thể cập nhật).`
        : `Đã khởi tạo số dư xu cho ${updatedItems.length} học sinh!`;

    return apiSuccess({ items: updatedItems }, msg);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/students/batch-init-coins:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi khởi tạo xu cho học sinh.", {
      cause: err,
    });
  }
}
