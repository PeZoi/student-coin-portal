import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { getStudentMissionsServer } from "@/features/student/missions/services/studentMissionServerService";

/**
 * GET /api/student/missions
 * Lấy danh sách bài tập được giao và trạng thái nộp bài gần nhất của học sinh
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(req, [
      UserRole.STUDENT,
      UserRole.TEACHER,
      UserRole.SUPER_TEACHER,
      UserRole.ADMIN,
    ]);
    if (!auth.success) {
      return auth.response;
    }

    const payload = await getStudentMissionsServer(auth.session.userId);
    return apiSuccess(payload, "Tải danh sách bài tập thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi tại GET /api/student/missions:", error.message);
    return apiError(
      "Không thể tải danh sách bài tập.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
