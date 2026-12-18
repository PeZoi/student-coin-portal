import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { ClassStudentItem } from "@/features/teacher/class-management/types";

const MANAGE_CLASS_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/teacher/classes/[id]/students
 * Lấy danh sách học sinh thuộc lớp học cụ thể (CHỈ SUPER_TEACHER & ADMIN)
 */
export async function GET(req: Request, { params }: RouteParams) {
  try {
    const { id: classId } = await params;
    if (!classId) {
      return apiError("Mã lớp học không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_CLASS_ROLES,
      "Bạn không có quyền xem danh sách học sinh của lớp này."
    );
    if (!auth.success) {
      return auth.response;
    }

    const [classRes, studentsRes] = await Promise.all([
      supabase
        .from("classes")
        .select("id")
        .eq("id", classId)
        .maybeSingle(),
      supabase
        .from("users")
        .select(
          "id, full_name, username, phone_zalo, avatar_url, current_coins, total_earned_coins, is_active, created_at"
        )
        .eq("class_id", classId)
        .eq("role", UserRole.STUDENT)
        .eq("is_deleted", false)
        .order("full_name", { ascending: true }),
    ]);

    if (classRes.error || !classRes.data) {
      return apiError("Lớp học không tồn tại.", HttpStatus.NOT_FOUND);
    }

    if (studentsRes.error) {
      console.error(
        "Lỗi khi tải danh sách học sinh của lớp:",
        studentsRes.error.message
      );
      return apiError("Không thể tải danh sách học sinh của lớp.", {
        cause: studentsRes.error,
      });
    }

    const items: ClassStudentItem[] = (studentsRes.data ?? []).map((row) => ({
      id: row.id,
      full_name: row.full_name,
      username: row.username,
      phone_zalo: row.phone_zalo,
      avatar_url: row.avatar_url,
      current_coins: Number(row.current_coins) || 0,
      total_earned_coins: Number(row.total_earned_coins) || 0,
      is_active: Boolean(row.is_active),
      created_at: row.created_at ?? "",
    }));

    const res = apiSuccess<ClassStudentItem[]>(items);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại GET /api/teacher/classes/[id]/students:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi tải danh sách học sinh.", {
      cause: err,
    });
  }
}
