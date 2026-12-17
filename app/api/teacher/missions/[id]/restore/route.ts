import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants";
import {
  assertTeacherCanManageMissionsServer,
  restoreMissionServer,
} from "@/features/teacher/mission-management/services/missionServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/missions/[id]/restore
 * Khôi phục bài tập từ thùng rác qua RPC restore_mission
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id: missionId } = await params;
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền khôi phục bài tập này."
    );
    if (!auth.success) {
      return auth.response;
    }

    const access = await assertTeacherCanManageMissionsServer(auth.session, [
      missionId,
    ]);
    if (!access.allowed) {
      return apiError(
        access.message || "Bạn không có quyền khôi phục bài tập này.",
        access.status || HttpStatus.FORBIDDEN
      );
    }

    await restoreMissionServer(missionId, auth.session.userId);

    return apiSuccess(null, "Khôi phục bài tập thành công!");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/missions/[id]/restore:",
      error.message
    );
    return apiError(error.message || "Đã xảy ra lỗi khi khôi phục bài tập.", {
      cause: err,
    });
  }
}
