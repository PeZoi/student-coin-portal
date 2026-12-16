import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants/http";
import { UserRole } from "@/constants/auth";
import { getStudentPetBagServer } from "@/features/student/pets/services/studentPetServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/teacher/students/[id]/pets
 * Lấy toàn bộ túi đồ thú cưng (thú cưng đang sở hữu, thú cưng xuất trận, thực phẩm) của học sinh
 */
export async function GET(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã học sinh không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền xem túi đồ thú cưng của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }

    const { data: studentRecord, error: studentError } = await supabase
      .from("users")
      .select("id, full_name")
      .eq("id", id)
      .eq("role", UserRole.STUDENT)
      .maybeSingle();

    if (studentError || !studentRecord) {
      return apiError("Không tìm thấy thông tin học sinh.", HttpStatus.NOT_FOUND);
    }

    const bag = await getStudentPetBagServer(id);

    return apiSuccess({
      student: {
        id: studentRecord.id,
        full_name: studentRecord.full_name,
      },
      ...bag,
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET student pets:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải túi đồ thú cưng.", { cause: err });
  }
}
