import { unstable_rethrow } from "next/navigation";
import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import {
  getWheelSettingConfig,
  invalidateSystemSettingCache,
} from "@/lib/system/serverConfig";
import { authorizeRequest } from "@/lib/auth/guard";
import {
  HttpStatus,
  UserRole,
  WHEEL_CONSTANTS,
  WHEEL_PRIZE_TYPES,
} from "@/constants";
import { getInitialWheelConfigServer } from "@/features/teacher/wheel-management/services/wheelServerService";
import {
  saveWheelSlotsSchema,
  wheelGeneralSettingsSchema,
} from "@/features/teacher/wheel-management/schemas/wheelSchemas";

const MANAGE_WHEEL_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];

/**
 * GET /api/teacher/wheel-config
 * Lấy cấu hình vòng quay, tham số kinh tế và thống kê thực tế (CHỈ ADMIN & SUPER_TEACHER)
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_WHEEL_ROLES,
      "Bạn không có quyền truy cập cấu hình vòng quay may mắn."
    );
    if (!auth.success) {
      return auth.response;
    }

    const config = await getInitialWheelConfigServer();
    const res = apiSuccess(config);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/teacher/wheel-config:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải cấu hình vòng quay.", {
      cause: err,
    });
  }
}

/**
 * POST /api/teacher/wheel-config
 * Lưu cơ cấu danh sách các ô phần thưởng trên vòng quay trong 1 Postgres transaction nguyên tử
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_WHEEL_ROLES,
      "Bạn không có quyền chỉnh sửa cấu hình vòng quay may mắn."
    );
    if (!auth.success) {
      return auth.response;
    }

    const validation = await validateRequestBody(req, saveWheelSlotsSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { slots } = validation.data;

    const normalizedSlots = slots.map((slot, idx) => ({
      id: slot.id,
      slot_order: idx + 1,
      label: slot.label.trim(),
      short_label: slot.short_label.trim(),
      prize_type: slot.prize_type,
      reward_coins:
        slot.prize_type === WHEEL_PRIZE_TYPES.DEDUCT_COIN
          ? -Math.abs(slot.reward_coins)
          : slot.prize_type === WHEEL_PRIZE_TYPES.COIN
          ? Math.abs(slot.reward_coins)
          : 0,
      reward_free_spins:
        slot.prize_type === WHEEL_PRIZE_TYPES.FREE_SPIN
          ? Math.max(1, slot.reward_free_spins)
          : 0,
      probability_weight: slot.probability_weight,
      is_active: slot.is_active,
      is_locked: Boolean(slot.is_locked),
    }));

    // Đọc snapshot cũ để ghi Audit Log đầy đủ (song song không chặn transaction)
    const { data: previousSlots } = await supabase
      .from("wheel_prizes")
      .select(
        "id, slot_order, label, prize_type, reward_coins, reward_free_spins, probability_weight, is_active"
      )
      .eq("is_deleted", false)
      .order("slot_order", { ascending: true });

    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "save_wheel_prizes_atomic",
      {
        p_slots: normalizedSlots,
        p_actor_id: auth.session.userId,
      }
    );

    if (rpcError) {
      if (rpcError.message.includes("DUPLICATE_SLOT_IDS")) {
        return apiError(
          "Danh sách ô giải thưởng chứa mã ID bị trùng lặp.",
          HttpStatus.BAD_REQUEST
        );
      }
      if (rpcError.message.includes("MIN_ACTIVE_SLOTS_REQUIRED")) {
        return apiError(
          `Vòng quay cần tối thiểu ${WHEEL_CONSTANTS.MIN_SLOTS} ô đang kích hoạt.`,
          HttpStatus.BAD_REQUEST
        );
      }
      if (rpcError.message.includes("INVALID_TOTAL_WEIGHT")) {
        return apiError(
          `Tổng xác suất các ô kích hoạt phải đúng ${WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT}%.`,
          HttpStatus.BAD_REQUEST
        );
      }
      console.error(
        "Lỗi RPC save_wheel_prizes_atomic:",
        rpcError.message
      );
      return apiError(
        "Không thể lưu cơ cấu ô giải thưởng vòng quay. Vui lòng thử lại.",
        { cause: rpcError }
      );
    }

    const result = (rpcData as {
      updated_count?: number;
      deleted_count?: number;
    } | null) ?? { updated_count: normalizedSlots.length, deleted_count: 0 };

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Cập nhật ô giải thưởng vòng quay",
      entityType: "wheel_prizes",
      description: `Lưu cấu hình ${normalizedSlots.length} ô giải thưởng vòng quay may mắn (ẩn ${result.deleted_count ?? 0} ô cũ).`,
      oldValues: { slots: previousSlots ?? [] },
      newValues: {
        updated_count: normalizedSlots.length,
        deleted_count: result.deleted_count ?? 0,
        slots: normalizedSlots.map((s) => ({
          id: s.id,
          slot_order: s.slot_order,
          label: s.label,
          prize_type: s.prize_type,
          reward_coins: s.reward_coins,
          reward_free_spins: s.reward_free_spins,
          probability_weight: s.probability_weight,
          is_active: s.is_active,
        })),
      },
      req,
    });

    return apiSuccess(
      null,
      "Đã lưu thành công cơ cấu ô phần thưởng vòng quay!"
    );
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại POST /api/teacher/wheel-config:", error.message);
    return apiError(
      "Đã xảy ra lỗi hệ thống khi lưu cấu hình các ô phần thưởng.",
      { cause: err }
    );
  }
}

/**
 * PUT /api/teacher/wheel-config
 * Lưu thiết lập kinh tế vòng quay (spin_cost, allow_free_spin, is_maintenance)
 */
export async function PUT(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_WHEEL_ROLES,
      "Bạn không có quyền chỉnh sửa thiết lập kinh tế vòng quay."
    );
    if (!auth.success) {
      return auth.response;
    }

    const validation = await validateRequestBody(
      req,
      wheelGeneralSettingsSchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const newSettingValue = validation.data;
    const previousSetting = await getWheelSettingConfig();

    const { error } = await supabase.from("system_settings").upsert(
      {
        key: WHEEL_CONSTANTS.SYSTEM_SETTING_KEY,
        value: newSettingValue,
        description:
          "Cấu hình chi phí 1 lượt quay và quyền quay miễn phí vòng quay may mắn",
        is_public: true,
        updated_by: auth.session.userId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    if (error) {
      console.error("Lỗi khi lưu cấu hình kinh tế vòng quay:", error.message);
      return apiError(
        "Không thể lưu thiết lập kinh tế vòng quay. Vui lòng thử lại.",
        { cause: error }
      );
    }

    invalidateSystemSettingCache(WHEEL_CONSTANTS.SYSTEM_SETTING_KEY);
    invalidateSystemSettingCache("__all_public_configs__");

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Cập nhật thiết lập vòng quay",
      entityType: "wheel_configs",
      description: `Cập nhật thiết lập vòng quay (phí: ${newSettingValue.spin_cost} xu/lượt, miễn phí: ${newSettingValue.allow_free_spin ? "Bật" : "Tắt"}, bảo trì: ${newSettingValue.is_maintenance ? "Bật" : "Tắt"}).`,
      oldValues: previousSetting as unknown as Record<string, unknown>,
      newValues: newSettingValue as unknown as Record<string, unknown>,
      req,
    });

    return apiSuccess(
      null,
      "Đã lưu thành công thiết lập kinh tế vòng quay!"
    );
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại PUT /api/teacher/wheel-config:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi lưu thiết lập kinh tế.", {
      cause: err,
    });
  }
}
