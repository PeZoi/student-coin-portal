import { UserRole } from "@/constants";
import { getPetManagementStatsServer } from "@/features/teacher/manage-pets/services/petManagementServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";

const MANAGE_PET_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const MANAGE_STATS_ACCESS_ERR =
  "Chỉ Quản trị viên (Admin) hoặc Giáo viên quản lý (Super Teacher) mới có quyền xem thống kê quản lý thú cưng.";

export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_PET_ROLES,
      MANAGE_STATS_ACCESS_ERR
    );
    if (!auth.success) return auth.response;

    const stats = await getPetManagementStatsServer();
    const res = apiSuccess(stats);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/teacher/pets/stats error:", err.message);
    return apiError("Không thể tải thống kê quản lý thú cưng.", { cause: error });
  }
}
