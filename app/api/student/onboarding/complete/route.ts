import { revalidatePath } from "next/cache";
import { AppRoutes } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

/**
 * POST /api/student/onboarding/complete
 * Đánh dấu học sinh đã hoàn thành hướng dẫn tân thủ lần đầu để mở khóa Thú Cưng Khởi Đầu
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) return auth.response;

    const { error } = await supabase
      .from("users")
      .update({
        has_completed_onboarding: true,
      })
      .eq("id", auth.session.userId);

    if (error) {
      console.error(
        "POST /api/student/onboarding/complete DB error:",
        error.message
      );
      return apiError("Không thể cập nhật trạng thái hoàn thành hướng dẫn.", { cause: error });
    }

    revalidatePath(AppRoutes.STUDENT.DASHBOARD);
    return apiSuccess(
      { has_completed_onboarding: true },
      "Chúc mừng con đã hoàn thành hướng dẫn tân thủ!"
    );
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error(
      "POST /api/student/onboarding/complete error:",
      err.message
    );
    return apiError("Đã xảy ra lỗi khi lưu trạng thái hướng dẫn.", { cause: error });
  }
}
