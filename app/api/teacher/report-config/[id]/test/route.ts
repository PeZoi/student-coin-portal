import { unstable_rethrow } from "next/navigation";
import { HttpStatus } from "@/constants";
import {
  PREVIEW_DRAFT_RULE_ID,
  REPORT_CONFIG_ALLOWED_ROLES,
} from "@/features/teacher/report-config/constants";
import { reportConfigTestSchema } from "@/features/teacher/report-config/schemas/reportConfigSchema";
import {
  dispatchReportRuleEmailServer,
  getReportConfigByIdServer,
} from "@/features/teacher/report-config/services/reportConfigServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";

export const maxDuration = 60;

const REPORT_CONFIG_FORBIDDEN_MSG =
  "Chỉ quản trị viên hoặc giáo viên trưởng mới có quyền gửi thử email báo cáo.";

const TEST_EMAIL_COOLDOWN_MS = 30_000;
const lastTestSentByUser = new Map<string, number>();

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/report-config/[id]/test
 * Gửi email test thật qua Gmail SMTP (có kèm file Excel nếu mẫu đang bật)
 * - Chống spam SMTP bằng cooldown 30 giây / người dùng
 * - Hỗ trợ `overrideTestEmail` để chỉ gửi thử tới 1 email cá nhân
 * - Bản nháp (`draft`) KHÔNG bao giờ ghi đè `last_sent_at`/`last_error` của rule gốc
 */
export async function POST(req: Request, context: RouteContext) {
  try {
    const auth = await authorizeRequest(
      req,
      REPORT_CONFIG_ALLOWED_ROLES,
      REPORT_CONFIG_FORBIDDEN_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const nowMs = Date.now();
    const lastSentMs = lastTestSentByUser.get(auth.session.userId) ?? 0;
    const remainingMs = TEST_EMAIL_COOLDOWN_MS - (nowMs - lastSentMs);
    if (remainingMs > 0) {
      const remainingSec = Math.ceil(remainingMs / 1000);
      return apiError(
        `Vui lòng chờ ${remainingSec} giây trước khi gửi thử email tiếp theo.`,
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    const { id } = await context.params;
    let rawBody: unknown = {};
    try {
      rawBody = await req.json();
    } catch {
      rawBody = {};
    }

    const parsedBody = reportConfigTestSchema.safeParse(rawBody ?? {});
    if (!parsedBody.success) {
      return apiError(
        parsedBody.error.issues[0]?.message ||
          "Dữ liệu gửi thử email báo cáo không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const isDraft = Boolean(parsedBody.data.draft);
    const overrideEmails = parsedBody.data.overrideTestEmail
      ? [parsedBody.data.overrideTestEmail]
      : undefined;

    let targetRule: {
      id: string;
      reportName: string;
      emails: string[];
      classIds: string[];
      section: "submissions" | "rewards";
    };

    if (parsedBody.data.draft) {
      targetRule = {
        id: id || PREVIEW_DRAFT_RULE_ID,
        reportName: parsedBody.data.draft.reportName,
        emails: parsedBody.data.draft.emails,
        classIds: parsedBody.data.draft.classIds,
        section: parsedBody.data.draft.section,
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

    lastTestSentByUser.set(auth.session.userId, nowMs);

    const shouldPersistStatus =
      !isDraft &&
      !overrideEmails &&
      targetRule.id !== PREVIEW_DRAFT_RULE_ID;

    const result = await dispatchReportRuleEmailServer(targetRule, {
      isTest: true,
      persistStatus: shouldPersistStatus,
      overrideEmails,
    });

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Gửi thử email báo cáo",
      entityType: "report_email_configs",
      entityId: isDraft ? undefined : targetRule.id,
      description: result.skippedEmpty
        ? `Gửi thử báo cáo "${targetRule.reportName}" (bỏ qua do không có dữ liệu).`
        : `Gửi thử báo cáo "${targetRule.reportName}" tới ${result.recipientsCount} email (${result.itemsCount} mục).`,
      newValues: {
        isDraft,
        recipientsCount: result.recipientsCount,
        overrideTestEmail: parsedBody.data.overrideTestEmail ?? null,
        sent: result.sent,
        skippedEmpty: result.skippedEmpty,
      },
      req,
    });

    if (result.skippedEmpty) {
      return apiSuccess(
        result,
        result.reason || "Không có dữ liệu phù hợp để gửi email báo cáo."
      );
    }

    return apiSuccess(
      result,
      overrideEmails
        ? `Đã gửi email test "${result.reportName}" tới ${overrideEmails[0]}.`
        : `Đã gửi email test "${result.reportName}" tới ${result.recipientsCount} địa chỉ email.`
    );
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi POST /api/teacher/report-config/[id]/test:",
      error.message
    );
    return apiError(
      "Không thể gửi email test qua Gmail SMTP. Vui lòng kiểm tra cấu hình SMTP hoặc thử lại sau.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      { cause: err }
    );
  }
}
