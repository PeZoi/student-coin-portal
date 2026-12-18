import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { getCurrentVietnamMonthYear } from "@/lib/date";
import { HttpStatus, UserRole } from "@/constants";
import { closeLeaderboardBodySchema } from "@/features/teacher/leaderboard/schemas/leaderboardSchema";
import { CloseLeaderboardClientResponse } from "@/features/teacher/leaderboard/types";
import { closeMonthlyLeaderboardBatch } from "@/features/shared/leaderboard/services/leaderboardCloseService";

const ALLOWED_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const FORBIDDEN_MSG =
  "Chỉ Quản trị viên hoặc Giáo viên quản lý mới có quyền chốt sổ Bảng xếp hạng.";

/**
 * POST /api/teacher/leaderboard/close
 * Chốt sổ bảng xếp hạng tháng (1 lớp hoặc toàn trường) và tự động trao thưởng xu Top 1/2/3 cho cả 3 bảng
 * - Chặn chốt sổ cho tháng tương lai
 * - Chốt sổ & trao thưởng nguyên tử trong Postgres RPC (`close_monthly_leaderboard_class`)
 * - Rút gọn payload trả về cho Client (không truyền mảng `details` thừa)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(req, ALLOWED_ROLES, FORBIDDEN_MSG);
    if (!auth.success) {
      return auth.response;
    }

    const validation = await validateRequestBody(
      req,
      closeLeaderboardBodySchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const { classId, month, year } = validation.data;

    // Không cho phép chốt sổ trước cho tháng tương lai
    const currentVN = getCurrentVietnamMonthYear();
    if (
      year > currentVN.year ||
      (year === currentVN.year && month > currentVN.month)
    ) {
      return apiError(
        "Không thể chốt sổ bảng xếp hạng cho kỳ tháng trong tương lai.",
        HttpStatus.BAD_REQUEST
      );
    }

    const summary = await closeMonthlyLeaderboardBatch({
      classId,
      month,
      year,
      actorUserId: auth.session.userId,
    });

    const clientPayload: CloseLeaderboardClientResponse = {
      closedClassesCount: summary.closedClassesCount,
      skippedClassesCount: summary.skippedClassesCount,
      totalRewardedStudents: summary.totalRewardedStudents,
      totalAwardedCoins: summary.totalAwardedCoins,
      closedAt: summary.closedAt,
    };

    if (
      summary.closedClassesCount === 0 &&
      summary.skippedClassesCount > 0 &&
      summary.emptyClassesCount === 0
    ) {
      return apiSuccess<CloseLeaderboardClientResponse>(
        clientPayload,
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

    return apiSuccess<CloseLeaderboardClientResponse>(
      clientPayload,
      `Đã chốt sổ ${summary.closedClassesCount} lớp (${summary.monthLabel}) và trao thưởng ${summary.totalAwardedCoins.toLocaleString("vi-VN")} xu cho ${summary.totalRewardedStudents} học sinh.`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/leaderboard/close:",
      error.message
    );
    return apiError(
      error.message || "Đã xảy ra lỗi máy chủ khi chốt sổ bảng xếp hạng.",
      { cause: err }
    );
  }
}
