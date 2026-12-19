import { randomInt } from "node:crypto";
import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { getWheelSettingConfig } from "@/lib/system/serverConfig";
import {
  HttpStatus,
  COIN_TX_DESCRIPTIONS,
  formatWheelPrizeTxDescription,
  WHEEL_CONSTANTS,
  WHEEL_PRIZE_TYPES,
} from "@/constants";
import { studentSpinRequestSchema } from "@/features/teacher/wheel-management/schemas/wheelSchemas";
import { getStudentWheelInitialDataServer } from "@/features/student/lucky-wheel/services/luckyWheelServerService";
import { PrizeType, WheelPrize } from "@/features/student/lucky-wheel/types";

function buildWheelFingerprint(
  spinCost: number,
  allowFreeSpin: boolean,
  prizes: { id: string; prize_type: string; reward_coins: number; short_label: string }[]
): string {
  const slotsSig = prizes
    .map((p) => `${p.id}:${p.prize_type}:${p.reward_coins}:${p.short_label}`)
    .join("|");
  return `${spinCost}|${allowFreeSpin ? 1 : 0}|${slotsSig}`;
}

interface ExecuteWheelSpinRpcResult {
  spin_id: string;
  created_at: string;
  is_free_spin: boolean;
  spin_cost: number;
  actual_reward_coins: number;
  actual_reward_free_spins: number;
  current_coins: number;
  total_earned_coins: number;
  free_spins: number;
  unclaimed_gifts?: number;
}

/**
 * POST /api/student/wheel/spin
 * Thực hiện quay Vòng Quay May Mắn bảo mật trên Server:
 * - Chống gian lận Client-side (Server-authoritative RNG)
 * - Chống lệch kim chỉ khi giáo viên vừa đổi ô (Desync Animation Guard qua client_slot_ids)
 * - Chuẩn hóa tổng xác suất động (Dynamic Normalization)
 * - Khóa dòng FOR UPDATE & thực thi ACID Transaction qua RPC execute_wheel_spin
 * - Lưu Immutable Snapshot vào wheel_spins và ghi sổ cái coin_transactions
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(
      req,
      "Chỉ học sinh mới có thể quay Vòng Quay May Mắn."
    );
    if (!auth.success) {
      return auth.response;
    }

    const rawBody: unknown = await req.json().catch(() => ({}));
    const validation = studentSpinRequestSchema.safeParse(rawBody);
    const clientSlotIds = validation.success
      ? validation.data.client_slot_ids
      : undefined;
    const clientConfigFingerprint = validation.success
      ? validation.data.client_config_fingerprint
      : undefined;

    // 1. Tải danh sách ô đang kích hoạt và thiết lập kinh tế (RAM cache)
    const [prizesRes, wheelSettings] = await Promise.all([
      supabase
        .from("wheel_prizes")
        .select(
          "id, slot_order, label, short_label, prize_type, reward_coins, reward_free_spins, probability_weight"
        )
        .eq("is_deleted", false)
        .eq("is_active", true)
        .order("slot_order", { ascending: true }),

      getWheelSettingConfig(),
    ]);

    if (prizesRes.error) {
      return apiError(
        "Lỗi truy xuất danh sách giải thưởng. Vui lòng thử lại sau.",
        HttpStatus.INTERNAL_SERVER_ERROR,
        { cause: prizesRes.error }
      );
    }

    const activePrizes = prizesRes.data || [];
    if (activePrizes.length < WHEEL_CONSTANTS.MIN_SLOTS) {
      return apiError(
        "Vòng quay hiện đang được giáo viên cập nhật cơ cấu giải thưởng. Bé vui lòng thử lại sau ít phút nhé!",
        HttpStatus.BAD_REQUEST
      );
    }

    const spinCost = wheelSettings.spin_cost;
    const allowFreeSpin = wheelSettings.allow_free_spin;
    const isMaintenance = wheelSettings.is_maintenance;

    if (isMaintenance) {
      return apiError(
        "Vòng quay may mắn hiện đang tạm dừng bảo trì để nâng cấp phần thưởng. Bé vui lòng quay lại sau nhé!",
        HttpStatus.FORBIDDEN
      );
    }

    // 2. Chống lệch kim chỉ & lệch cấu hình (Desync Animation & Config Guard):
    const serverSlotIds = activePrizes.map((p) => p.id);
    const serverFingerprint = buildWheelFingerprint(
      spinCost,
      allowFreeSpin,
      activePrizes.map((p) => ({
        id: p.id,
        prize_type: p.prize_type,
        reward_coins: Number(p.reward_coins) || 0,
        short_label: p.short_label,
      }))
    );

    const isSlotOrderChanged =
      Array.isArray(clientSlotIds) &&
      clientSlotIds.length > 0 &&
      clientSlotIds.join("|") !== serverSlotIds.join("|");
    const isFingerprintChanged =
      Boolean(clientConfigFingerprint) &&
      clientConfigFingerprint !== serverFingerprint;

    if (isSlotOrderChanged || isFingerprintChanged) {
      const latestData = await getStudentWheelInitialDataServer(auth.session);
      return apiSuccess(
        {
          config_changed: true,
          updated_data: latestData,
        },
        "Giáo viên vừa cập nhật cơ cấu giải thưởng mới! Đĩa quay đã được làm mới, bé hãy bấm quay lại nhé!"
      );
    }

    // 3. Thuật toán bốc thăm ngẫu nhiên bảo mật (CSPRNG crypto.randomInt)
    const normalizedWeights = activePrizes.map((p) =>
      Math.max(
        WHEEL_CONSTANTS.MIN_SLOT_WEIGHT,
        Math.round(Number(p.probability_weight) || WHEEL_CONSTANTS.MIN_SLOT_WEIGHT)
      )
    );
    const totalWeight = normalizedWeights.reduce((sum, w) => sum + w, 0);

    let randomNum = randomInt(0, Math.max(1, totalWeight));
    let winningIndex = 0;

    for (let i = 0; i < normalizedWeights.length; i++) {
      const weight = normalizedWeights[i];
      if (randomNum < weight) {
        winningIndex = i;
        break;
      }
      randomNum -= weight;
    }

    const selectedRow = activePrizes[winningIndex];
    const rawRewardCoins =
      selectedRow.prize_type === WHEEL_PRIZE_TYPES.DEDUCT_COIN
        ? -Math.abs(Number(selectedRow.reward_coins) || 0)
        : selectedRow.prize_type === WHEEL_PRIZE_TYPES.COIN
          ? Math.abs(Number(selectedRow.reward_coins) || 0)
          : 0;
    const rawRewardFreeSpins =
      selectedRow.prize_type === WHEEL_PRIZE_TYPES.FREE_SPIN
        ? Math.max(1, Number(selectedRow.reward_free_spins) || 1)
        : 0;

    const feeDescription = COIN_TX_DESCRIPTIONS.WHEEL_SPIN_FEE;
    const prizeDescription = formatWheelPrizeTxDescription(
      selectedRow.label,
      rawRewardCoins
    );

    // 4. Gọi Postgres Atomic RPC để khóa dòng FOR UPDATE, trừ phí, cộng thưởng và lưu Snapshot lịch sử
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "execute_wheel_spin",
      {
        p_student_id: auth.session.userId,
        p_prize_id: selectedRow.id,
        p_prize_label: selectedRow.label,
        p_prize_short_label: selectedRow.short_label,
        p_prize_type: selectedRow.prize_type,
        p_reward_coins: rawRewardCoins,
        p_reward_free_spins: rawRewardFreeSpins,
        p_spin_cost: spinCost,
        p_allow_free_spin: allowFreeSpin,
        p_fee_description: feeDescription,
        p_prize_description: prizeDescription,
      }
    );

    if (rpcError) {
      if (rpcError.message.includes("INSUFFICIENT_COINS")) {
        return apiError(
          `Bé cần ít nhất ${spinCost.toLocaleString("vi-VN")} xu để quay lượt này! Hãy làm bài tập để tích lũy thêm xu nhé!`,
          HttpStatus.BAD_REQUEST
        );
      }
      if (rpcError.message.includes("STUDENT_NOT_ACTIVE")) {
        return apiError(
          "Tài khoản học sinh hiện không hoạt động.",
          HttpStatus.FORBIDDEN
        );
      }
      console.error("Lỗi RPC execute_wheel_spin:", rpcError.message);
      return apiError(`Không thể thực hiện lượt quay: ${rpcError.message}`, { cause: rpcError });
    }

    const spinResult = rpcData as ExecuteWheelSpinRpcResult;

    const winningPrize: WheelPrize = {
      id: selectedRow.id,
      slot_order: Number(selectedRow.slot_order) || winningIndex + 1,
      label: selectedRow.label,
      short_label: selectedRow.short_label,
      prize_type:
        (selectedRow.prize_type as PrizeType) || WHEEL_PRIZE_TYPES.COIN,
      reward_coins: spinResult.actual_reward_coins,
      reward_free_spins: spinResult.actual_reward_free_spins,
      probability_weight:
        Number(selectedRow.probability_weight) || WHEEL_CONSTANTS.MIN_SLOT_WEIGHT,
    };

    return apiSuccess({
      config_changed: false,
      prize_index: winningIndex,
      winning_prize: winningPrize,
      spin_result: spinResult,
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại POST /api/student/wheel/spin:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi thực hiện lượt quay.", { cause: err });
  }
}
