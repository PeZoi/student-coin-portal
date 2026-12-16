import { HttpStatus } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { supabase } from "@/lib/supabase/db";

export interface StudentCoinHistoryItem {
  id: string;
  amount: number;
  balance_before: number;
  balance_after: number;
  tx_type: string;
  description: string;
  created_at: string;
}

export interface StudentCoinHistoryPageData {
  current_coins: number;
  total_earned_coins: number;
  transactions: StudentCoinHistoryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
  };
}

/**
 * GET /api/student/coin-transactions
 * Lấy lịch sử biến động xu Heo Đất của học sinh đang đăng nhập (phân trang Infinite Scroll)
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) {
      return auth.response;
    }

    const url = new URL(req.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const limit = Math.min(
      30,
      Math.max(5, parseInt(url.searchParams.get("limit") || "15", 10))
    );
    const offset = (page - 1) * limit;

    const [userRes, txRes] = await Promise.all([
      supabase
        .from("users")
        .select("current_coins, total_earned_coins")
        .eq("id", auth.session.userId)
        .maybeSingle(),
      supabase
        .from("coin_transactions")
        .select(
          "id, amount, balance_before, balance_after, tx_type, description, created_at",
          { count: "exact" }
        )
        .eq("user_id", auth.session.userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + limit - 1),
    ]);

    if (txRes.error) {
      console.error("GET /api/student/coin-transactions error:", txRes.error.message);
      return apiError(
        "Không thể tải nhật ký xu Heo Đất.",
        HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: txRes.error }
      );
    }

    const rows = (txRes.data ?? []) as StudentCoinHistoryItem[];
    const total = txRes.count ?? 0;

    const payload: StudentCoinHistoryPageData = {
      current_coins: Number(userRes.data?.current_coins ?? 0),
      total_earned_coins: Number(userRes.data?.total_earned_coins ?? 0),
      transactions: rows,
      pagination: {
        page,
        limit,
        total,
        has_more: offset + rows.length < total,
      },
    };

    return apiSuccess(payload);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("GET /api/student/coin-transactions exception:", error.message);
    return apiError("Đã xảy ra lỗi khi tải nhật ký xu.", { cause: err });
  }
}
