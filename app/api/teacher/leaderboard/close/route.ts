import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { closeLeaderboardBodySchema } from "@/features/teacher/leaderboard/schemas/leaderboardSchema";
import { closeMonthlyLeaderboardBatch } from "@/features/shared/leaderboard/services/leaderboardCloseService";

const ALLOWED_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const FORBIDDEN_MSG =
  "Chỉ Quản trị viên hoặc Giáo viên quản lý mới có quyền chốt sổ Bảng xếp hạng.";

/**
 * POST /api/teacher/leaderboard/close
 * Chốt sổ bảng xếp hạng tháng (1 lớp hoặc toàn trường) và tự động trao thưởng xu Top 1/2/3 cho cả 3 bảng
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(req, ALLOWED_ROLES, FORBIDDEN_MSG);
    if (!auth.success) {
      return auth.response;
    }

    const rawBody: unknown = await req.json();
    const parsed = closeLeaderboardBodySchema.safeParse(rawBody);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return apiError(
        firstIssue?.message || "Thông tin chốt sổ bảng xếp hạng không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const summary = await closeMonthlyLeaderboardBatch({
      classId: parsed.data.classId,
      month: parsed.data.month,
      year: parsed.data.year,
      actorUserId: auth.session.userId,
    });

    if (
      summary.closedClassesCount === 0 &&
      summary.skippedClassesCount > 0 &&
      summary.emptyClassesCount === 0
    ) {
      return apiSuccess(
        summary,
        `Bảng xếp hạng ${summary.monthLabel} đã được chốt sổ trước đó.`
      );
    }

    if (summary.closedClassesCount === 0 && summary.emptyClassesCount > 0) {
      return apiError(
        "Chưa có học sinh nào trong phạm vi đã chọn để chốt sổ bảng xếp hạng.",
        HttpStatus.BAD_REQUEST
      );
    }

    scheduleAuditLog({
      userId: auth.session.userId,
      role: auth.session.role,
      action: "Chốt sổ Bảng xếp hạng tháng",
      entityType: "monthly_leaderboard",
      description: `Chốt sổ ${summary.closedClassesCount} lớp (${summary.monthLabel}) và trao ${summary.totalAwardedCoins.toLocaleString("vi-VN")} xu cho ${summary.totalRewardedStudents} học sinh.`,
      newValues: {
        monthLabel: summary.monthLabel,
        closedClassesCount: summary.closedClassesCount,
        totalAwardedCoins: summary.totalAwardedCoins,
        totalRewardedStudents: summary.totalRewardedStudents,
      },
      req,
    });

    return apiSuccess(
      summary,
      `Đã chốt sổ ${summary.closedClassesCount} lớp (${summary.monthLabel}) và trao thưởng ${summary.totalAwardedCoins.toLocaleString("vi-VN")} xu cho ${summary.totalRewardedStudents} học sinh.`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/leaderboard/close:",
      error.message
    );
    return apiError(
      error.message || "Đã xảy ra lỗi máy chủ khi chốt sổ bảng xếp hạng.", { cause: err }
    );
  }
}
