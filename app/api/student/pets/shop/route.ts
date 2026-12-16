import { UserRole } from "@/constants";
import { getStudentPetShopServer } from "@/features/student/pets/services/studentPetServerService";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";

export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(req, [
      UserRole.STUDENT,
      UserRole.TEACHER,
      UserRole.SUPER_TEACHER,
      UserRole.ADMIN,
    ]);
    if (!auth.success) return auth.response;

    const data = await getStudentPetShopServer(auth.session.userId);
    return apiSuccess(data);
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("GET /api/student/pets/shop error:", err.message);
    return apiError("Không thể tải dữ liệu Cửa hàng thú cưng.", { cause: error });
  }
}
