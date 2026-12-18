import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { assertTeacherCanAccessStudentServer } from "@/features/teacher/student-roster/services/studentAccessServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/teacher/students/[id]/exchange-requests
 * Lấy lịch sử yêu cầu đổi quà tháng của học sinh (chống IDOR, rút gọn payload bỏ 4 cột thừa)
 */
export async function GET(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền xem lịch sử đổi quà của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }

    const access = await assertTeacherCanAccessStudentServer(auth.session, id);
    if (!access.ok) {
      return access.response;
    }

    const { data: requestsData, error: reqError } = await supabase
      .from("monthly_exchange_requests")
      .select(
        "id, month, year, choice_type, coins_to_exchange, amount_vnd, shopee_product_url, shopee_note, status"
      )
      .eq("student_id", access.student.id)
      .order("year", { ascending: false })
      .order("month", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200);

    if (reqError) {
      console.error("Lỗi khi tải monthly_exchange_requests:", reqError.message);
      return apiError("Không thể tải lịch sử đổi quà của học sinh.", {
        cause: reqError,
      });
    }

    const response = apiSuccess({
      requests: requestsData || [],
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET exchange-requests:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải lịch sử đổi quà.", {
      cause: err,
    });
  }
}
