import { unstable_rethrow } from "next/navigation";
import { HttpStatus } from "@/constants";
import { REPORT_CONFIG_ALLOWED_ROLES } from "@/features/teacher/report-config/constants";
import { reportConfigUpsertSchema } from "@/features/teacher/report-config/schemas/reportConfigSchema";
import {
  createReportConfigServer,
  getReportConfigsServer,
} from "@/features/teacher/report-config/services/reportConfigServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";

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
      REPORT_CONFIG_ALLOWED_ROLES,
      REPORT_CONFIG_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const rules = await getReportConfigsServer(auth.session);
    const res = apiSuccess(rules, "Tải danh sách cấu hình báo cáo thành công.");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi GET /api/teacher/report-config:", error.message);
    return apiError(
      "Không thể tải danh sách cấu hình báo cáo.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      { cause: err }
    );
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
      REPORT_CONFIG_ALLOWED_ROLES,
      REPORT_CONFIG_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const bodyResult = await validateRequestBody(req, reportConfigUpsertSchema);
    if (!bodyResult.success) {
      return bodyResult.response;
    }

    const created = await createReportConfigServer(
      auth.session,
      bodyResult.data
    );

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
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi POST /api/teacher/report-config:", error.message);
    return apiError(
      "Không thể tạo cấu hình báo cáo tự động.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      { cause: err }
    );
  }
}
