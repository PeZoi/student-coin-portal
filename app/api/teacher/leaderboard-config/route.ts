import { apiError, apiSuccess } from "@/lib/api/response";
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
    return apiSuccess(payload, "Tải cấu hình bảng xếp hạng thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại GET /api/teacher/leaderboard-config:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi máy chủ khi tải cấu hình bảng xếp hạng.", { cause: err }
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

    const rawBody: unknown = await req.json();
    const parsed = leaderboardConfigSchema.safeParse(rawBody);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return apiError(
        firstIssue?.message || "Dữ liệu cấu hình bảng xếp hạng không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const previousPayload = await getLeaderboardConfigServer();
    const updatedPayload = await updateLeaderboardConfigServer(
      parsed.data,
      auth.session.userId
    );

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Cập nhật cấu hình Bảng xếp hạng",
      entityType: "monthly_reward_configs",
      description: "Cập nhật cấu hình thời gian chốt sổ và mức thưởng xu Bảng xếp hạng.",
      oldValues: previousPayload as unknown as Record<string, unknown>,
      newValues: parsed.data as unknown as Record<string, unknown>,
      req,
    });

    return apiSuccess(
      updatedPayload,
      "Đã lưu cấu hình bảng xếp hạng thành công."
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PUT /api/teacher/leaderboard-config:",
      error.message
    );
    return apiError(
      error.message || "Đã xảy ra lỗi máy chủ khi lưu cấu hình bảng xếp hạng.", { cause: err }
    );
  }
}
