import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { invalidateSystemSettingCache } from "@/lib/system/serverConfig";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus, WHEEL_CONSTANTS } from "@/constants";
import { getInitialWheelConfigServer } from "@/features/teacher/wheel-management/services/wheelServerService";
import {
  saveWheelSlotsSchema,
  wheelGeneralSettingsSchema,
} from "@/features/teacher/wheel-management/schemas/wheelSchemas";

/**
 * GET /api/teacher/wheel-config
 * Lấy toàn bộ thông tin cấu hình vòng quay, bao gồm danh sách ô (chưa xóa mềm), tham số kinh tế và thống kê thực tế
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền truy cập cấu hình vòng quay may mắn."
    );
    if (!auth.success) {
      return auth.response;
    }

    const config = await getInitialWheelConfigServer(auth.session);
    return apiSuccess(config);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/teacher/wheel-config:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải cấu hình vòng quay.", { cause: err });
  }
}

/**
 * POST /api/teacher/wheel-config
 * Lưu cơ cấu danh sách các ô phần thưởng trên vòng quay (Hỗ trợ Soft Delete với is_deleted, deleted_by, deleted_at)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền chỉnh sửa cấu hình vòng quay may mắn."
    );
    if (!auth.success) {
      return auth.response;
    }

    const rawBody: unknown = await req.json();
    const validation = saveWheelSlotsSchema.safeParse(rawBody);

    if (!validation.success) {
      const firstIssue = validation.error.issues[0];
      return apiError(
        firstIssue?.message || "Dữ liệu cơ cấu ô giải thưởng không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { slots } = validation.data;
    const nowIso = new Date().toISOString();

    // 1. Chuẩn bị payload để Upsert vào bảng wheel_prizes (khôi phục trạng thái is_deleted = false)
    const upsertData = slots.map((slot, idx) => ({
      id: slot.id,
      slot_order: idx + 1,
      label: slot.label.trim(),
      short_label: slot.short_label.trim(),
      prize_type: slot.prize_type,
      reward_coins:
        slot.prize_type === "deduct_coin"
          ? -Math.abs(slot.reward_coins)
          : slot.prize_type === "coin"
          ? Math.abs(slot.reward_coins)
          : 0,
      reward_free_spins:
        slot.prize_type === "free_spin"
          ? Math.max(1, slot.reward_free_spins)
          : 0,
      probability_weight: slot.probability_weight,
      is_active: slot.is_active,
      is_locked: slot.is_locked || false,
      is_deleted: false,
      deleted_by: null,
      deleted_at: null,
      updated_by: auth.session.userId,
      updated_at: nowIso,
    }));

    const currentSlotIds = slots.map((s) => s.id);
    const notInFilter = `(${currentSlotIds.map((id) => `"${id}"`).join(",")})`;

    // 2. Thực thi song song (1 round-trip duy nhất): Upsert các ô hiện tại VÀ Soft Delete các ô bị gỡ bỏ
    const [upsertRes, softDeleteRes] = await Promise.all([
      supabase.from("wheel_prizes").upsert(upsertData, { onConflict: "id" }),
      supabase
        .from("wheel_prizes")
        .update({
          is_deleted: true,
          is_active: false,
          deleted_by: auth.session.userId,
          deleted_at: nowIso,
          updated_by: auth.session.userId,
          updated_at: nowIso,
        })
        .eq("is_deleted", false)
        .not("id", "in", notInFilter)
        .select("id"),
    ]);

    if (upsertRes.error) {
      console.error(
        "Lỗi khi lưu các ô giải thưởng vào DB:",
        upsertRes.error.message
      );
      return apiError(`Lỗi lưu CSDL: ${upsertRes.error.message}`, { cause: upsertRes.error });
    }

    if (softDeleteRes.error) {
      console.error(
        "Lỗi khi xóa mềm các ô giải thưởng:",
        softDeleteRes.error.message
      );
    }

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Cập nhật ô giải thưởng vòng quay",
      entityType: "wheel_prizes",
      description: `Lưu cấu hình ${slots.length} ô giải thưởng vòng quay may mắn (ẩn ${softDeleteRes.data?.length ?? 0} ô cũ).`,
      newValues: {
        updated_count: slots.length,
        deleted_count: softDeleteRes.data?.length ?? 0,
      },
      req,
    });

    return apiSuccess(
      {
        updated_count: slots.length,
        deleted_count: softDeleteRes.data?.length ?? 0,
      },
      "Đã lưu thành công cơ cấu ô phần thưởng vòng quay!"
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại POST /api/teacher/wheel-config:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi lưu cấu hình các ô phần thưởng.", { cause: err });
  }
}

/**
 * PUT /api/teacher/wheel-config
 * Lưu thiết lập kinh tế vòng quay (spin_cost, allow_free_spin, is_maintenance)
 */
export async function PUT(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền chỉnh sửa thiết lập kinh tế vòng quay."
    );
    if (!auth.success) {
      return auth.response;
    }

    const rawBody: unknown = await req.json();
    const validation = wheelGeneralSettingsSchema.safeParse(rawBody);

    if (!validation.success) {
      const firstIssue = validation.error.issues[0];
      return apiError(
        firstIssue?.message || "Thiết lập kinh tế vòng quay không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const newSettingValue = validation.data;

    const { data: existingSetting } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", WHEEL_CONSTANTS.SYSTEM_SETTING_KEY)
      .maybeSingle();

    const { error } = await supabase
      .from("system_settings")
      .upsert(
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
      return apiError(`Lỗi lưu thiết lập kinh tế: ${error.message}`, { cause: error });
    }

    invalidateSystemSettingCache(WHEEL_CONSTANTS.SYSTEM_SETTING_KEY);
    invalidateSystemSettingCache("__all_public_configs__");

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Cập nhật thiết lập vòng quay",
      entityType: "wheel_configs",
      description: `Cập nhật thiết lập kinh tế vòng quay (chi phí: ${newSettingValue.spin_cost} xu/lượt, bảo trì: ${newSettingValue.is_maintenance ? "Bật" : "Tắt"}).`,
      oldValues:
        existingSetting?.value && typeof existingSetting.value === "object"
          ? (existingSetting.value as Record<string, unknown>)
          : null,
      newValues: newSettingValue as unknown as Record<string, unknown>,
      req,
    });

    return apiSuccess(
      newSettingValue,
      "Đã lưu thành công thiết lập kinh tế vòng quay!"
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại PUT /api/teacher/wheel-config:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi lưu thiết lập kinh tế.", { cause: err });
  }
}
