import { apiError, apiSuccess } from "@/lib/api/response";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { AiGradingTriggerSource, HttpStatus } from "@/constants";
import { gradeHomeworkSubmissionById } from "@/lib/ai/submissionAiGrader";
import { assertTeacherCanGradeSubmissionsServer } from "@/features/teacher/submission-management/services/submissionServerService";

export const maxDuration = 300;

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/submissions/[id]/grade-ai
 * Giáo viên chủ động kích hoạt chấm (hoặc chấm lại) bằng AI cho 1 bài nộp chờ duyệt
 * - Response gọn nhẹ (chỉ trả message, bỏ object data thừa không dùng trên UI)
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền kích hoạt AI chấm bài tập."
    );
    if (!auth.success) {
      return auth.response;
    }

    const permission = await assertTeacherCanGradeSubmissionsServer(
      auth.session,
      [id]
    );
    if (!permission.ok) {
      return apiError(permission.message, permission.status);
    }

    const result = await gradeHomeworkSubmissionById(id, {
      force: true,
      triggerSource: AiGradingTriggerSource.TEACHER_MANUAL,
      triggeredBy: auth.session.userId,
    });

    if (!result.success) {
      return apiError(
        result.errorMessage || "AI không thể chấm bài nộp này lúc này.",
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }

    const message = result.autoApproved
      ? `AI đã chấm (${result.aiScore}/10đ) và tự động duyệt cộng +${result.aiSuggestedCoins ?? 0} xu cho học sinh!`
      : result.readable === false
        ? "AI đã kiểm tra xong: Ảnh chụp chưa đủ rõ để đọc nội dung."
        : "Đã hoàn tất chấm nháp bằng AI!";

    return apiSuccess(null, message);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại POST /api/teacher/submissions/[id]/grade-ai:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi máy chủ khi kích hoạt chấm AI.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { cause: err }
    );
  }
}
