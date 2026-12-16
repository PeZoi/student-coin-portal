import { HttpStatus, UserRole } from "@/constants";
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

const REPORT_CONFIG_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const REPORT_CONFIG_FORBIDDEN_MSG =
  "Chỉ quản trị viên hoặc giáo viên trưởng mới có quyền chỉnh sửa cấu hình báo cáo.";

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
      REPORT_CONFIG_ROLES,
      REPORT_CONFIG_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const { id } = await context.params;
    if (!id?.trim()) {
      return apiError("Thiếu mã cấu hình báo cáo.", HttpStatus.BAD_REQUEST);
    }

    const rawBody: unknown = await req.json();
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
        parsed.error.issues[0]?.message || "Dữ liệu cấu hình báo cáo không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const previousSnapshot = await getReportConfigAuditSnapshotServer(id);
    const updated = await updateReportConfigServer(id, parsed.data);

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
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi PATCH /api/teacher/report-config/[id]:", error.message);
    return apiError(
      error.message || "Không thể cập nhật cấu hình báo cáo.", { cause: err }
    );
  }
}

/**
 * DELETE /api/teacher/report-config/[id]
 * Xóa một cấu hình báo cáo tự động
 */
export async function DELETE(req: Request, context: RouteContext) {
  try {
    const auth = await authorizeRequest(
      req,
      REPORT_CONFIG_ROLES,
      REPORT_CONFIG_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const { id } = await context.params;
    if (!id?.trim()) {
      return apiError("Thiếu mã cấu hình báo cáo.", HttpStatus.BAD_REQUEST);
    }

    const previousSnapshot = await getReportConfigAuditSnapshotServer(id);
    await deleteReportConfigServer(id);

    const deletedName =
      typeof previousSnapshot?.reportName === "string"
        ? previousSnapshot.reportName
        : id;

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Xóa cấu hình báo cáo email",
      entityType: "report_email_configs",
      entityId: id,
      description: `Xóa cấu hình báo cáo email "${deletedName}".`,
      oldValues: previousSnapshot,
      req,
    });

    return apiSuccess({ deletedId: id }, "Đã xóa cấu hình báo cáo thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi DELETE /api/teacher/report-config/[id]:", error.message);
    return apiError(error.message || "Không thể xóa cấu hình báo cáo.", { cause: err });
  }
}
