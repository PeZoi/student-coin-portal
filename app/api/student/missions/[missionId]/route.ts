import { HttpStatus, UserRole } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { getStudentMissionDetailServer } from "@/features/student/missions/services/studentMissionServerService";

interface RouteParams {
  params: Promise<{ missionId: string }>;
}

/**
 * GET /api/student/missions/[missionId]
 * Lazy-load chi tiết đầy đủ của 1 bài tập (mô tả, bản nộp mới nhất & lỗi AI)
 */
export async function GET(req: Request, { params }: RouteParams) {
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

    const { missionId } = await params;
    if (!missionId || !missionId.trim()) {
      return apiError("Thiếu mã bài tập.", HttpStatus.BAD_REQUEST);
    }

    const payload = await getStudentMissionDetailServer(
      auth.session.userId,
      missionId
    );
    if (!payload) {
      return apiError(
        "Không tìm thấy bài tập này của con.",
        HttpStatus.NOT_FOUND
      );
    }

    return apiSuccess(payload, "Tải chi tiết bài tập thành công.");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại GET /api/student/missions/[missionId]:",
      error.message
    );
    return apiError(
      "Không thể tải chi tiết bài tập.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { cause: err }
    );
  }
}
