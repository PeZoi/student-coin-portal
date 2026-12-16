import { getPetManagementStatsServer } from "@/features/teacher/pet-management/services/petManagementServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";

export async function GET(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(req);
    if (!auth.success) return auth.response;

    const stats = await getPetManagementStatsServer();
    return apiSuccess(stats);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/teacher/pets/stats error:", err.message);
    return apiError("Không thể tải thống kê quản lý thú cưng.", { cause: error });
  }
}
