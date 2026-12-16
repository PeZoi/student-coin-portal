import { AiGradingTriggerSource } from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import {
  gradeHomeworkSubmissionById,
  GradeSubmissionAiResult,
} from "@/lib/ai/submissionAiGrader";
import { SUBMISSION_GRADING_CONFIG } from "@/features/teacher/submission-management/constants";
import { batchGradeAiSubmissionsSchema } from "@/features/teacher/submission-management/schemas/submissionSchemas";
import { assertTeacherCanGradeSubmissionsServer } from "@/features/teacher/submission-management/services/submissionServerService";
import { BatchGradeAiSubmissionsResult } from "@/features/teacher/submission-management/types";

export const maxDuration = 300;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * POST /api/teacher/submissions/batch-grade-ai
 * Chấm AI hàng loạt các bài nộp đang chờ duyệt (bị lỗi / chưa chấm / tắt AI trước đó)
 * - Chạy theo từng lô nhỏ (concurrency = 2) có giãn cách để tránh quá tải Rate Limit 429
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền kích hoạt chấm AI hàng loạt."
    );
    if (!auth.success) {
      return auth.response;
    }

    const validation = await validateRequestBody(
      req,
      batchGradeAiSubmissionsSchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const uniqueIds = Array.from(new Set(validation.data.submission_ids));
    const permission = await assertTeacherCanGradeSubmissionsServer(
      auth.session,
      uniqueIds
    );
    if (!permission.ok) {
      return apiError(permission.message, permission.status);
    }

    const concurrency = SUBMISSION_GRADING_CONFIG.BATCH_AI_CONCURRENCY;
    const allResults: GradeSubmissionAiResult[] = [];

    for (let i = 0; i < uniqueIds.length; i += concurrency) {
      const chunk = uniqueIds.slice(i, i + concurrency);
      const chunkResults = await Promise.all(
        chunk.map((submissionId) =>
          gradeHomeworkSubmissionById(submissionId, {
            force: false,
            triggerSource: AiGradingTriggerSource.TEACHER_BATCH,
            triggeredBy: auth.session.userId,
          })
        )
      );
      allResults.push(...chunkResults);

      if (i + concurrency < uniqueIds.length) {
        await sleep(300);
      }
    }

    const summary: BatchGradeAiSubmissionsResult = {
      total: uniqueIds.length,
      succeeded: allResults.filter((r) => r.success && r.status === "completed")
        .length,
      failed: allResults.filter((r) => !r.success && r.status === "failed")
        .length,
      skipped: allResults.filter((r) => r.status === "skipped").length,
      auto_approved: allResults.filter((r) => r.autoApproved).length,
    };

    return apiSuccess(
      summary,
      `Đã chạy AI xong ${summary.succeeded}/${summary.total} bài nộp${
        summary.failed > 0 ? ` (${summary.failed} bài gặp lỗi)` : ""
      }.`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại POST /api/teacher/submissions/batch-grade-ai:",
      error.message
    );
    return apiError("Đã xảy ra lỗi máy chủ khi chấm AI hàng loạt.", { cause: err });
  }
}
