import { apiError, apiSuccess } from "@/lib/api/response";
import { HttpStatus } from "@/constants";
import { runScheduledLeaderboardClose } from "@/features/shared/leaderboard/services/leaderboardCloseService";

/**
 * Xác thực yêu cầu Cron bằng Bearer Token (`CRON_SECRET`)
 */
function verifyCronAuthorization(req: Request): { ok: boolean; message?: string } {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return {
      ok: false,
      message: "Biến môi trường CRON_SECRET chưa được cấu hình trên máy chủ.",
    };
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (authHeader !== `Bearer ${secret}`) {
    return {
      ok: false,
      message: "Token xác thực Cron không hợp lệ.",
    };
  }

  return { ok: true };
}

async function handleCronRequest(req: Request) {
  try {
    const auth = verifyCronAuthorization(req);
    if (!auth.ok) {
      return apiError(
        auth.message || "Không có quyền truy cập Cron.",
        HttpStatus.UNAUTHORIZED
      );
    }

    const { searchParams } = new URL(req.url);
    const force = searchParams.get("force") === "true";

    const result = await runScheduledLeaderboardClose({ force });

    return apiSuccess(
      result,
      result.triggered
        ? "Đã thực thi chốt sổ bảng xếp hạng tự động thành công."
        : "Đã kiểm tra lịch chốt sổ: chưa đến thời điểm hoặc đang tắt tự động."
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại /api/cron/close-leaderboard:",
      error.message
    );
    return apiError(
      error.message || "Đã xảy ra lỗi máy chủ khi chạy Cron chốt sổ."
    );
  }
}

/**
 * GET /api/cron/close-leaderboard (Vercel Cron mặc định gọi GET kèm Authorization: Bearer $CRON_SECRET)
 */
export async function GET(req: Request) {
  return handleCronRequest(req);
}

/**
 * POST /api/cron/close-leaderboard (Hỗ trợ Supabase pg_cron hoặc trình gọi Cron bên ngoài)
 */
export async function POST(req: Request) {
  return handleCronRequest(req);
}
