import { unstable_rethrow } from "next/navigation";
import { HttpStatus } from "@/constants";
import { REPORT_CONFIG_ALLOWED_ROLES } from "@/features/teacher/report-config/constants";
import {
  reportConfigToggleSchema,
  reportConfigUpsertSchema,
} from "@/features/teacher/report-config/schemas/reportConfigSchema";
import {
  deleteReportConfigServer,
  getReportConfigAuditSnapshotServer,
  toggleReportConfigEnabledServer,
  updateReportConfigServer,
} from "@/features/teacher/report-config/services/reportConfigServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { asRecord } from "@/lib/utils";

const REPORT_CONFIG_FORBIDDEN_MSG =
  "Chỉ quản trị viên hoặc giáo viên trưởng mới có quyền chỉnh sửa cấu hình báo cáo.";

const SAFE_CONFIG_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/teacher/report-config/[id]
 * - Hỗ trợ bật/tắt nhanh `{ enabled: boolean }`
 * - Hoặc cập nhật toàn bộ cấu hình báo cáo
 */
export async function PATCH(req: Request, context: RouteContext) {
  try {
    const auth = await authorizeRequest(
      req,
      REPORT_CONFIG_ALLOWED_ROLES,
      REPORT_CONFIG_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const { id } = await context.params;
    if (!id || !SAFE_CONFIG_ID_REGEX.test(id)) {
      return apiError(
        "Mã cấu hình báo cáo không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return apiError("Dữ liệu JSON không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const bodyObj = asRecord(rawBody);
    const bodyKeys = Object.keys(bodyObj);

    // Chế độ bật/tắt nhanh
    if (bodyKeys.length === 1 && bodyKeys[0] === "enabled") {
      const toggleParsed = reportConfigToggleSchema.safeParse(rawBody);
      if (!toggleParsed.success) {
        return apiError(
          "Trạng thái bật/tắt không hợp lệ.",
          HttpStatus.BAD_REQUEST
        );
      }

      const updated = await toggleReportConfigEnabledServer(
        id,
        toggleParsed.data.enabled
      );
      if (!updated) {
        return apiError(
          "Không tìm thấy cấu hình báo cáo.",
          HttpStatus.NOT_FOUND
        );
      }

      scheduleAuditLog({
        userId: auth.session.userId,
        role: auth.session.role,
        action: updated.enabled
          ? "Bật lịch báo cáo email"
          : "Tắt lịch báo cáo email",
        entityType: "report_email_configs",
        entityId: id,
        description: `${updated.enabled ? "Bật" : "Tạm tắt"} lịch gửi báo cáo "${updated.reportName}".`,
        oldValues: { enabled: !updated.enabled },
        newValues: { enabled: updated.enabled },
        req,
      });

      return apiSuccess(
        updated,
        updated.enabled
          ? `Đã bật lịch gửi báo cáo "${updated.reportName}".`
          : `Đã tạm tắt lịch gửi báo cáo "${updated.reportName}".`
      );
    }

    // Cập nhật đầy đủ cấu hình
    const parsed = reportConfigUpsertSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message ||
          "Dữ liệu cấu hình báo cáo không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const previousSnapshot = await getReportConfigAuditSnapshotServer(id);
    if (!previousSnapshot) {
      return apiError(
        "Không tìm thấy cấu hình báo cáo cần cập nhật.",
        HttpStatus.NOT_FOUND
      );
    }

    const updated = await updateReportConfigServer(id, parsed.data);
    if (!updated) {
      return apiError(
        "Không tìm thấy cấu hình báo cáo cần cập nhật.",
        HttpStatus.NOT_FOUND
      );
    }

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Cập nhật cấu hình báo cáo email",
      entityType: "report_email_configs",
      entityId: id,
      description: `Cập nhật cấu hình báo cáo "${updated.reportName}" (${updated.emails.length} email, ${updated.classIds.length} lớp).`,
      oldValues: previousSnapshot,
      newValues: {
        reportName: updated.reportName,
        emails: updated.emails,
        classIds: updated.classIds,
        section: updated.section,
        frequency: updated.frequency,
        daysOfWeek: updated.daysOfWeek,
        daysOfMonth: updated.daysOfMonth,
        includeLastDayOfMonth: updated.includeLastDayOfMonth,
        sendHour: updated.sendHour,
        enabled: updated.enabled,
      },
      req,
    });

    return apiSuccess(
      updated,
      `Đã cập nhật cấu hình báo cáo "${updated.reportName}".`
    );
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi PATCH /api/teacher/report-config/[id]:", error.message);
    return apiError(
      "Không thể cập nhật cấu hình báo cáo.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      { cause: err }
    );
  }
}

/**
 * DELETE /api/teacher/report-config/[id]
 * Xóa một cấu hình báo cáo tự động trong 1 round-trip DB
 */
export async function DELETE(req: Request, context: RouteContext) {
  try {
    const auth = await authorizeRequest(
      req,
      REPORT_CONFIG_ALLOWED_ROLES,
      REPORT_CONFIG_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const { id } = await context.params;
    if (!id || !SAFE_CONFIG_ID_REGEX.test(id)) {
      return apiError(
        "Mã cấu hình báo cáo không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const deletedSnapshot = await deleteReportConfigServer(id);
    if (!deletedSnapshot) {
      return apiError(
        "Không tìm thấy cấu hình báo cáo cần xóa.",
        HttpStatus.NOT_FOUND
      );
    }

    const deletedName =
      typeof deletedSnapshot.reportName === "string"
        ? deletedSnapshot.reportName
        : id;

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Xóa cấu hình báo cáo email",
      entityType: "report_email_configs",
      entityId: id,
      description: `Xóa cấu hình báo cáo email "${deletedName}".`,
      oldValues: deletedSnapshot,
      req,
    });

    return apiSuccess({ deletedId: id }, "Đã xóa cấu hình báo cáo thành công.");
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi DELETE /api/teacher/report-config/[id]:", error.message);
    return apiError(
      "Không thể xóa cấu hình báo cáo.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      { cause: err }
    );
  }
}
