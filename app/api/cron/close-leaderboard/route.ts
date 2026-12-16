import { HttpStatus } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { verifyCronAuthorization } from "@/lib/auth/guard";
import { logCronExecution } from "@/lib/cron/cronLogger";
import { runScheduledLeaderboardClose } from "@/features/shared/leaderboard/services/leaderboardCloseService";

async function handleCronRequest(req: Request) {
  const startedAt = Date.now();

  try {
    const auth = verifyCronAuthorization(req);
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const force = searchParams.get("force") === "true";

    const result = await runScheduledLeaderboardClose({ force });

    if (result.triggered) {
      await logCronExecution({
        jobName: "close-leaderboard",
        triggerType: force ? "manual" : "cron",
        status: "success",
        affectedCount: 1,
        failedCount: 0,
        summary: "Chốt sổ bảng xếp hạng tháng và trao thưởng tự động thành công.",
        details: { ...result },
        durationMs: Date.now() - startedAt,
      });
    }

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

    await logCronExecution({
      jobName: "close-leaderboard",
      triggerType: "cron",
      status: "failed",
      affectedCount: 0,
      failedCount: 1,
      summary: "Lỗi hệ thống khi chạy Cron chốt sổ bảng xếp hạng.",
      errorMessage: error.message,
      durationMs: Date.now() - startedAt,
    });

    return apiError(
      error.message || "Đã xảy ra lỗi máy chủ khi chạy Cron chốt sổ.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { skipTelegramAlert: true }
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
