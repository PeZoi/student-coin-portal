import { HttpStatus, UserRole } from "@/constants";
import { reportConfigUpsertSchema } from "@/features/teacher/report-config/schemas/reportConfigSchema";
import {
  dispatchReportRuleEmailServer,
  getReportConfigByIdServer,
} from "@/features/teacher/report-config/services/reportConfigServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { asRecord } from "@/lib/utils";

export const maxDuration = 60;

const REPORT_CONFIG_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const REPORT_CONFIG_FORBIDDEN_MSG =
  "Chỉ quản trị viên hoặc giáo viên trưởng mới có quyền gửi thử email báo cáo.";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/report-config/[id]/test
 * Gửi email test thật qua Gmail SMTP (có kèm file Excel nếu mẫu đang bật)
 * - Hỗ trợ gửi theo rule đã lưu trong DB (theo `id`)
 * - Hoặc gửi theo bản nháp (`{ draft: ... }`) khi bấm "Xem trước & Test" ngay trong Form Modal
 */
export async function POST(req: Request, context: RouteContext) {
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
    let rawBody: unknown = {};
    try {
      rawBody = await req.json();
    } catch {
      rawBody = {};
    }

    const bodyRecord = asRecord(rawBody);
    let targetRule: {
      id: string;
      reportName: string;
      emails: string[];
      classIds: string[];
      section: "submissions" | "rewards";
    } | null = null;

    if (bodyRecord.draft) {
      const parsedDraft = reportConfigUpsertSchema.safeParse(bodyRecord.draft);
      if (!parsedDraft.success) {
        return apiError(
          parsedDraft.error.issues[0]?.message ||
            "Dữ liệu báo cáo nháp không hợp lệ.",
          HttpStatus.BAD_REQUEST
        );
      }
      targetRule = {
        id: id || "preview-draft",
        reportName: parsedDraft.data.reportName,
        emails: parsedDraft.data.emails,
        classIds: parsedDraft.data.classIds,
        section: parsedDraft.data.section,
      };
    } else {
      const existing = await getReportConfigByIdServer(id);
      if (!existing) {
        return apiError(
          "Không tìm thấy cấu hình báo cáo.",
          HttpStatus.NOT_FOUND
        );
      }
      targetRule = existing;
    }

    const result = await dispatchReportRuleEmailServer(targetRule, {
      isTest: true,
      persistStatus: targetRule.id !== "preview-draft",
    });

    if (result.skippedEmpty) {
      return apiSuccess(
        result,
        result.reason || "Không có dữ liệu phù hợp để gửi email báo cáo."
      );
    }

    return apiSuccess(
      result,
      `Đã gửi email test "${result.reportName}" tới ${result.recipientsCount} địa chỉ email.`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi POST /api/teacher/report-config/[id]/test:",
      error.message
    );
    return apiError(
      error.message || "Không thể gửi email test qua Gmail SMTP.", { cause: err }
    );
  }
}
