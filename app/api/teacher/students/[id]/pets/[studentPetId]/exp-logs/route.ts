import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus, PetExpSourceValue } from "@/constants";
import { formatDateTime } from "@/lib/date";
import {
  assertTeacherCanAccessStudentServer,
  uuidParamSchema,
} from "@/features/teacher/student-roster/services/studentAccessServerService";

interface RouteParams {
  params: Promise<{ id: string; studentPetId: string }>;
}

interface DbPetExpLogRow {
  id: string;
  source_type: PetExpSourceValue;
  exp_amount: number;
  stage_before: number;
  stage_after: number;
  created_at: string;
}

const DEFAULT_PAGE_SIZE = 15;
const MAX_PAGE_SIZE = 50;

/**
 * GET /api/teacher/students/[id]/pets/[studentPetId]/exp-logs
 * Lấy lịch sử nhận EXP phân trang (chống IDOR, rút gọn payload bỏ 4 field thừa, chỉ COUNT(*) ở trang 1)
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { id, studentPetId } = await params;
    const parsedPetId = uuidParamSchema.safeParse(studentPetId);
    if (!parsedPetId.success) {
      return apiError(
        "Thông tin thú cưng không hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền xem nhật ký EXP thú cưng của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }

    const access = await assertTeacherCanAccessStudentServer(auth.session, id);
    if (!access.ok) {
      return access.response;
    }
    const studentId = access.student.id;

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

    const { data, count, error: logsError } = await supabase
      .from("pet_exp_logs")
      .select("id, source_type, exp_amount, stage_before, stage_after, created_at", {
        count: page === 1 ? "exact" : undefined,
      })
      .eq("student_id", studentId)
      .eq("student_pet_id", parsedPetId.data)
      .order("created_at", { ascending: false })
      .range(from, from + pageSize);

    if (logsError) {
      console.error("Lỗi truy vấn pet_exp_logs:", logsError.message);
      return apiError("Không thể tải nhật ký nhận EXP của thú cưng.", {
        cause: logsError,
      });
    }

    const rows = (data || []) as DbPetExpLogRow[];
    const hasMore = rows.length > pageSize;
    const pageRows = hasMore ? rows.slice(0, pageSize) : rows;
    const total = count ?? from + pageRows.length + (hasMore ? 1 : 0);

    const items = pageRows.map((row) => ({
      id: row.id,
      source_type: row.source_type,
      exp_amount: row.exp_amount,
      stage_before: row.stage_before,
      stage_after: row.stage_after,
      created_at_formatted: formatDateTime(row.created_at),
    }));

    const response = apiSuccess({
      items,
      hasMore,
      total,
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET pet exp-logs:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi tải nhật ký EXP thú cưng.", {
      cause: err,
    });
  }
}
