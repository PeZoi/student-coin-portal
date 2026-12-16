import { HttpStatus, UserRole } from "@/constants";
import { reportConfigUpsertSchema } from "@/features/teacher/report-config/schemas/reportConfigSchema";
import {
  createReportConfigServer,
  getReportConfigsServer,
} from "@/features/teacher/report-config/services/reportConfigServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";

const REPORT_CONFIG_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const REPORT_CONFIG_FORBIDDEN_MSG =
  "Chỉ quản trị viên hoặc giáo viên trưởng mới có quyền cấu hình báo cáo tự động.";

/**
 * GET /api/teacher/report-config
 * Lấy danh sách cấu hình báo cáo tự động qua Email
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      REPORT_CONFIG_ROLES,
      REPORT_CONFIG_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const rules = await getReportConfigsServer(auth.session);
    return apiSuccess(rules, "Tải danh sách cấu hình báo cáo thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi GET /api/teacher/report-config:", error.message);
    return apiError("Không thể tải danh sách cấu hình báo cáo.", { cause: err });
  }
}

/**
 * POST /api/teacher/report-config
 * Tạo mới một cấu hình báo cáo tự động
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      REPORT_CONFIG_ROLES,
      REPORT_CONFIG_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const rawBody: unknown = await req.json();
    const parsed = reportConfigUpsertSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(
        parsed.error.issues[0]?.message || "Dữ liệu cấu hình báo cáo không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const created = await createReportConfigServer(auth.session, parsed.data);

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Tạo cấu hình báo cáo email",
      entityType: "report_email_configs",
      entityId: created.id,
      description: `Tạo lịch gửi báo cáo tự động "${created.reportName}" (${created.emails.length} email, ${created.classIds.length} lớp).`,
      newValues: {
        reportName: created.reportName,
        emails: created.emails,
        classIds: created.classIds,
        section: created.section,
        frequency: created.frequency,
        sendHour: created.sendHour,
        enabled: created.enabled,
      },
      req,
    });

    return apiSuccess(
      created,
      `Đã tạo cấu hình báo cáo "${created.reportName}".`,
      HttpStatus.CREATED
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi POST /api/teacher/report-config:", error.message);
    return apiError(
      error.message || "Không thể tạo cấu hình báo cáo tự động.", { cause: err }
    );
  }
}
