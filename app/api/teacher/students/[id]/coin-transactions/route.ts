import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus } from "@/constants";
import { assertTeacherCanAccessStudentServer } from "@/features/teacher/student-roster/services/studentAccessServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/teacher/students/[id]/coin-transactions
 * Lấy lịch sử biến động sổ cái xu Heo Đất phân trang (chống IDOR, bỏ COUNT(*) từ trang 2, rút gọn payload)
 */
export async function GET(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền xem lịch sử giao dịch xu của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }

    const access = await assertTeacherCanAccessStudentServer(auth.session, id);
    if (!access.ok) {
      return access.response;
    }
    const studentId = access.student.id;

    const url = new URL(req.url);
    const rawPage = Number.parseInt(url.searchParams.get("page") || "1", 10);
    const rawLimit = Number.parseInt(url.searchParams.get("limit") || "15", 10);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(50, rawLimit) : 15;
    const offset = (page - 1) * limit;

    // Lấy limit + 1 dòng để xác định has_more mà không cần COUNT(*) trên các trang cuộn tiếp theo
    const { data: rawRows, count: totalCount, error: txError } = await supabase
      .from("coin_transactions")
      .select(
        "id, amount, balance_before, balance_after, tx_type, description, created_at, created_by",
        { count: page === 1 ? "exact" : undefined }
      )
      .eq("user_id", studentId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + limit);

    if (txError) {
      console.error("Lỗi truy vấn coin_transactions:", txError.message);
      return apiError(
        "Không thể tải lịch sử giao dịch ví xu.",
        HttpStatus.INTERNAL_SERVER_ERROR,
        undefined,
        { cause: txError }
      );
    }

    const rows = rawRows ?? [];
    const has_more = rows.length > limit;
    const pageRows = has_more ? rows.slice(0, limit) : rows;
    const total = totalCount ?? offset + pageRows.length + (has_more ? 1 : 0);

    const creatorIds = Array.from(
      new Set(
        pageRows
          .map((t) => t.created_by)
          .filter(
            (cid): cid is string => typeof cid === "string" && cid.length > 0
          )
      )
    );

    const creatorMap = new Map<string, { full_name: string; role: string }>();

    if (creatorIds.length > 0) {
      const { data: creators, error: creatorError } = await supabase
        .from("users")
        .select("id, full_name, role")
        .in("id", creatorIds);

      if (!creatorError && creators) {
        for (const c of creators) {
          creatorMap.set(c.id, { full_name: c.full_name, role: c.role });
        }
      }
    }

    const transactions = pageRows.map((tx) => {
      const creator = tx.created_by ? creatorMap.get(tx.created_by) : null;
      return {
        id: tx.id,
        amount: tx.amount,
        balance_before: tx.balance_before,
        balance_after: tx.balance_after,
        tx_type: tx.tx_type,
        description: tx.description,
        created_at: tx.created_at,
        creator_name: creator?.full_name ?? null,
        creator_role: creator?.role ?? null,
      };
    });

    const response = apiSuccess({
      transactions,
      pagination: {
        total,
        has_more,
      },
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error(
      "Lỗi máy chủ tại GET /api/teacher/students/[id]/coin-transactions:",
      err.message
    );
    return apiError(
      "Lỗi hệ thống khi tải lịch sử giao dịch.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { cause: error }
    );
  }
}
