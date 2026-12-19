import { unstable_rethrow } from "next/navigation";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { leaderboardConfigSchema } from "@/features/teacher/leaderboard-config/schemas/leaderboardConfigSchema";
import {
  getLeaderboardConfigServer,
  updateLeaderboardConfigServer,
} from "@/features/teacher/leaderboard-config/services/leaderboardConfigServerService";

const ALLOWED_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const FORBIDDEN_MSG =
  "Chỉ Quản trị viên hoặc Giáo viên quản lý mới có quyền cấu hình Bảng xếp hạng.";

/**
 * GET /api/teacher/leaderboard-config
 * Lấy cấu hình thời gian chốt sổ & mức thưởng xu cho cả 3 bảng xếp hạng
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(req, ALLOWED_ROLES, FORBIDDEN_MSG);
    if (!auth.success) {
      return auth.response;
    }

    const payload = await getLeaderboardConfigServer();
    const res = apiSuccess(payload, "Tải cấu hình bảng xếp hạng thành công.");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại GET /api/teacher/leaderboard-config:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi máy chủ khi tải cấu hình bảng xếp hạng.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      { cause: err }
    );
  }
}

/**
 * PUT /api/teacher/leaderboard-config
 * Validate bằng Zod và cập nhật cấu hình bảng xếp hạng vào `system_settings`
 */
export async function PUT(req: Request) {
  try {
    const auth = await authorizeRequest(req, ALLOWED_ROLES, FORBIDDEN_MSG);
    if (!auth.success) {
      return auth.response;
    }

    const bodyResult = await validateRequestBody(req, leaderboardConfigSchema);
    if (!bodyResult.success) {
      return bodyResult.response;
    }

    const previousPayload = await getLeaderboardConfigServer();
    const updatedPayload = await updateLeaderboardConfigServer(
      bodyResult.data,
      auth.session.userId,
      previousPayload
    );

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Cập nhật cấu hình Bảng xếp hạng",
      entityType: "monthly_reward_configs",
      description:
        "Cập nhật cấu hình thời gian chốt sổ và mức thưởng xu Bảng xếp hạng.",
      oldValues: previousPayload.config as unknown as Record<string, unknown>,
      newValues: bodyResult.data as unknown as Record<string, unknown>,
      req,
    });

    return apiSuccess(
      updatedPayload,
      "Đã lưu cấu hình bảng xếp hạng thành công."
    );
  } catch (err: unknown) {
    unstable_rethrow(err);
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PUT /api/teacher/leaderboard-config:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi máy chủ khi lưu cấu hình bảng xếp hạng.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      { cause: err }
    );
  }
}
