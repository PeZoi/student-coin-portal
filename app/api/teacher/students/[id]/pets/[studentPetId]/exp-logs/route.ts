import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus, PetExpSourceValue } from "@/constants";
import { UserRole } from "@/constants/auth";
import { formatDateTime } from "@/lib/date";

interface RouteParams {
  params: Promise<{ id: string; studentPetId: string }>;
}

interface DbPetExpLogRow {
  id: string;
  student_id: string;
  student_pet_id: string;
  source_type: PetExpSourceValue;
  source_ref_id: string | null;
  exp_amount: number;
  stage_before: number;
  stage_after: number;
  created_at: string;
}

const DEFAULT_PAGE_SIZE = 15;
const MAX_PAGE_SIZE = 50;

/**
 * GET /api/teacher/students/[id]/pets/[studentPetId]/exp-logs
 * Lấy lịch sử nhận EXP phân trang (Infinite Scroll) của một thú cưng thuộc học sinh
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { id, studentPetId } = await params;
    if (!id || !studentPetId) {
      return apiError("Thông tin học sinh hoặc thú cưng không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền xem nhật ký EXP thú cưng của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }

    const { data: studentRecord, error: studentError } = await supabase
      .from("users")
      .select("id")
      .eq("id", id)
      .eq("role", UserRole.STUDENT)
      .maybeSingle();

    if (studentError || !studentRecord) {
      return apiError("Không tìm thấy thông tin học sinh.", HttpStatus.NOT_FOUND);
    }

    const searchParams = req.nextUrl.searchParams;
    const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const rawPageSize = Number.parseInt(
      searchParams.get("pageSize") || String(DEFAULT_PAGE_SIZE),
      10
    );

    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
    const pageSize =
      Number.isFinite(rawPageSize) && rawPageSize >= 1
        ? Math.min(rawPageSize, MAX_PAGE_SIZE)
        : DEFAULT_PAGE_SIZE;

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, count, error: logsError } = await supabase
      .from("pet_exp_logs")
      .select(
        "id, student_id, student_pet_id, source_type, source_ref_id, exp_amount, stage_before, stage_after, created_at",
        { count: "exact" }
      )
      .eq("student_id", id)
      .eq("student_pet_id", studentPetId)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (logsError) {
      console.error("Lỗi truy vấn pet_exp_logs:", logsError.message);
      return apiError("Không thể tải nhật ký nhận EXP của thú cưng.", { cause: logsError });
    }

    const rows = (data || []) as DbPetExpLogRow[];
    const total = count ?? rows.length;
    const hasMore = from + rows.length < total;

    const items = rows.map((row) => ({
      id: row.id,
      student_id: row.student_id,
      student_pet_id: row.student_pet_id,
      source_type: row.source_type,
      source_ref_id: row.source_ref_id,
      exp_amount: row.exp_amount,
      stage_before: row.stage_before,
      stage_after: row.stage_after,
      created_at: row.created_at,
      created_at_formatted: formatDateTime(row.created_at),
    }));

    return apiSuccess({
      items,
      hasMore,
      page,
      total,
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET pet exp-logs:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải nhật ký EXP thú cưng.", { cause: err });
  }
}
