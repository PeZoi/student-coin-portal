import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { UserRole } from "@/constants";
import { getAvailableClassesForTeachersServer } from "@/features/teacher/teacher-management/services/teacherStaffServerService";
import { AvailableClassItem } from "@/features/teacher/teacher-management/types";

/**
 * GET /api/teacher/teachers/available-classes
 * Lấy danh sách lớp học đang hoạt động kèm sĩ số (CHỈ SUPER_TEACHER & ADMIN)
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      [UserRole.SUPER_TEACHER, UserRole.ADMIN],
      "Bạn không có quyền truy cập dữ liệu lớp học."
    );
    if (!auth.success) {
      return auth.response;
    }

    const classes = await getAvailableClassesForTeachersServer(auth.session);
    const res = apiSuccess<AvailableClassItem[]>(classes);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại GET /api/teacher/teachers/available-classes:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi tải danh sách lớp học.", {
      cause: err,
    });
  }
}
