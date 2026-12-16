import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { systemSettingsUpdateSchema } from "@/features/admin/system-settings/schemas/systemSettingsSchema";
import {
  getAdminSystemSettingsServer,
  updateAdminSystemSettingsServer,
} from "@/features/admin/system-settings/services/systemSettingsServerService";

const ADMIN_FORBIDDEN_MSG =
  "Chỉ quản trị viên mới có quyền truy cập và thay đổi cài đặt hệ thống.";

/**
 * GET /api/admin/system-settings
 * Lấy toàn bộ 6 nhóm cấu hình hệ thống cho trang quản trị
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const payload = await getAdminSystemSettingsServer();
    return apiSuccess(payload, "Tải cài đặt hệ thống thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại GET /api/admin/system-settings:",
      error.message
    );
    return apiError("Đã xảy ra lỗi máy chủ khi tải cài đặt hệ thống.", { cause: err });
  }
}

/**
 * PUT /api/admin/system-settings
 * Validate bằng Zod và cập nhật đồng bộ toàn bộ 6 nhóm cấu hình vào `system_settings`
 */
export async function PUT(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      ADMIN_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const rawBody: unknown = await req.json();
    const parsed = systemSettingsUpdateSchema.safeParse(rawBody);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return apiError(
        firstIssue?.message || "Dữ liệu cài đặt không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const previousPayload = await getAdminSystemSettingsServer();
    const updatedPayload = await updateAdminSystemSettingsServer(
      parsed.data,
      auth.session.userId
    );

    const updatedKeys = Object.keys(parsed.data) as Array<
      keyof typeof parsed.data
    >;
    const oldSections: Record<string, unknown> = {};
    const newSections: Record<string, unknown> = {};
    const changedKeys: string[] = [];
    const didRotateAiApiKey = parsed.data.aiGrading.apiKey.trim().length > 0;

    for (const key of updatedKeys) {
      const prevRaw = previousPayload.settings[key];
      const nextRaw = updatedPayload.settings[key];

      if (key === "aiGrading") {
        const { apiKey: _prevApiKey, ...prevRest } =
          previousPayload.settings.aiGrading;
        const { apiKey: _nextApiKey, ...nextRest } =
          updatedPayload.settings.aiGrading;
        void _prevApiKey;
        void _nextApiKey;

        const prevSafe = {
          ...prevRest,
          hasStoredAiApiKey: previousPayload.hasStoredAiApiKey,
        };
        const nextSafe = {
          ...nextRest,
          hasStoredAiApiKey: updatedPayload.hasStoredAiApiKey,
          ...(didRotateAiApiKey ? { apiKeyUpdated: true } : {}),
        };

        if (
          didRotateAiApiKey ||
          JSON.stringify(prevSafe) !== JSON.stringify(nextSafe)
        ) {
          oldSections[key] = prevSafe;
          newSections[key] = nextSafe;
          changedKeys.push(key);
        }
        continue;
      }

      if (JSON.stringify(prevRaw) !== JSON.stringify(nextRaw)) {
        oldSections[key] = prevRaw;
        newSections[key] = nextRaw;
        changedKeys.push(key);
      }
    }

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Cập nhật cài đặt hệ thống",
      entityType: "system_settings",
      description:
        changedKeys.length > 0
          ? `Cập nhật cấu hình hệ thống (${changedKeys.join(", ")}).`
          : "Lưu lại cài đặt hệ thống (không có thay đổi giá trị).",
      oldValues: changedKeys.length > 0 ? oldSections : null,
      newValues: changedKeys.length > 0 ? newSections : null,
      req,
    });

    return apiSuccess(updatedPayload, "Đã lưu cài đặt hệ thống thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PUT /api/admin/system-settings:",
      error.message
    );
    return apiError(
      error.message || "Đã xảy ra lỗi máy chủ khi lưu cài đặt hệ thống.", { cause: err }
    );
  }
}
