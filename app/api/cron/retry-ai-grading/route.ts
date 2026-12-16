import { apiError, apiSuccess } from "@/lib/api/response";
import { verifyCronAuthorization } from "@/lib/auth/guard";
import { CronExecutionStatus, logCronExecution } from "@/lib/cron/cronLogger";
import {
  AiGradingStatus,
  AiGradingTriggerSource,
  HttpStatus,
  SubmissionApprovalStatus,
} from "@/constants";
import { supabase } from "@/lib/supabase/db";
import {
  gradeHomeworkSubmissionById,
  GradeSubmissionAiResult,
} from "@/lib/ai/submissionAiGrader";
import { notifyTeachersAiGradingFailed } from "@/lib/notifications/teacherNotificationDispatcher";

export const maxDuration = 300;

const MAX_AUTO_RETRIES = 3;
const BATCH_LIMIT = 5;

interface StuckSubmissionRow {
  id: string;
  ai_grading_status: string;
  ai_retry_count: number;
}

async function handleRetryAiGrading(req: Request) {
  const startedAt = Date.now();

  try {
    const auth = verifyCronAuthorization(req);
    if (!auth.ok) {
      return auth.response;
    }

    const nowMs = Date.now();
    const pendingCutoffIso = new Date(nowMs - 2 * 60 * 1000).toISOString();
    const processingCutoffIso = new Date(nowMs - 5 * 60 * 1000).toISOString();

    const { data: candidates, error: queryError } = await supabase
      .from("homework_submissions")
      .select("id, ai_grading_status, ai_retry_count")
      .eq("approval_status", SubmissionApprovalStatus.PENDING_APPROVAL)
      .eq("is_media_purged", false)
      .lt("ai_retry_count", MAX_AUTO_RETRIES)
      .or(
        `ai_grading_status.eq.${AiGradingStatus.FAILED},and(ai_grading_status.eq.${AiGradingStatus.PENDING},updated_at.lt.${pendingCutoffIso}),and(ai_grading_status.eq.${AiGradingStatus.PROCESSING},updated_at.lt.${processingCutoffIso})`
      )
      .order("updated_at", { ascending: true })
      .limit(BATCH_LIMIT);

    if (queryError) {
      console.error(
        "[Cron Retry AI] Lỗi truy vấn danh sách bài cần chấm lại:",
        queryError.message
      );
      await logCronExecution({
        jobName: "retry-ai-grading",
        triggerType: "cron",
        status: "failed",
        affectedCount: 0,
        failedCount: 1,
        summary: "Lỗi truy vấn danh sách bài nộp cần chấm lại AI.",
        errorMessage: queryError.message,
        durationMs: Date.now() - startedAt,
      });
      return apiError(
        "Lỗi truy vấn bài nộp cần chấm lại AI.",
        HttpStatus.INTERNAL_SERVER_ERROR,
        undefined,
        { skipTelegramAlert: true }
      );
    }

    const rows = (candidates ?? []) as StuckSubmissionRow[];
    if (rows.length === 0) {
      return apiSuccess(
        { scanned: 0, processed: 0, succeeded: 0, failed: 0, results: [] },
        "Không có bài nộp nào bị lỗi hoặc kẹt chấm AI."
      );
    }

    const results: GradeSubmissionAiResult[] = [];
    for (const row of rows) {
      const nextRetryCount = (row.ai_retry_count ?? 0) + 1;
      // Tăng bộ đếm retry trước khi chạy để tránh lặp vô hạn nếu process bị ngắt giữa chừng
      const { error: bumpError } = await supabase
        .from("homework_submissions")
        .update({ ai_retry_count: nextRetryCount })
        .eq("id", row.id)
        .eq("ai_retry_count", row.ai_retry_count ?? 0);

      if (bumpError) {
        continue;
      }

      const res = await gradeHomeworkSubmissionById(row.id, {
        force: true,
        triggerSource: AiGradingTriggerSource.CRON_RETRY,
        triggeredBy: null,
      });
      results.push(res);

      if (!res.success && nextRetryCount >= MAX_AUTO_RETRIES) {
        await notifyTeachersAiGradingFailed({ submissionId: row.id });
      }
    }

    const succeeded = results.filter((r) => r.success).length;
    const failed = results.length - succeeded;

    if (results.length > 0) {
      const status: CronExecutionStatus =
        failed === 0 ? "success" : succeeded > 0 ? "partial" : "failed";

      await logCronExecution({
        jobName: "retry-ai-grading",
        triggerType: "cron",
        status,
        affectedCount: succeeded,
        failedCount: failed,
        summary: `Chấm lại AI ${results.length} bài nộp bị lỗi/kẹt (thành công: ${succeeded}, lỗi: ${failed}).`,
        details: {
          scanned: rows.length,
          processed: results.length,
          succeeded,
          failed,
        },
        durationMs: Date.now() - startedAt,
      });
    }

    return apiSuccess(
      {
        scanned: rows.length,
        processed: results.length,
        succeeded,
        failed,
        results,
      },
      `Đã xử lý lại ${results.length} bài nộp (thành công: ${succeeded}, lỗi: ${failed}).`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("[Cron Retry AI] Lỗi ngoại lệ:", error.message);

    await logCronExecution({
      jobName: "retry-ai-grading",
      triggerType: "cron",
      status: "failed",
      affectedCount: 0,
      failedCount: 1,
      summary: "Lỗi hệ thống khi chạy Cron chấm lại AI.",
      errorMessage: error.message,
      durationMs: Date.now() - startedAt,
    });

    return apiError(
      "Đã xảy ra lỗi máy chủ khi chạy Cron chấm lại AI.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { skipTelegramAlert: true }
    );
  }
}

export async function GET(req: Request) {
  return handleRetryAiGrading(req);
}

export async function POST(req: Request) {
  return handleRetryAiGrading(req);
}
