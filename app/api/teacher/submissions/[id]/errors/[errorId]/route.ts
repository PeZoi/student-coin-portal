import { z } from "zod";
import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus, HttpStatusCode } from "@/constants";
import { getAiSystemSettingConfig } from "@/lib/system/serverConfig";
import { assertTeacherCanGradeSubmissionsServer } from "@/features/teacher/submission-management/services/submissionServerService";
import { ToggleAiErrorDismissResult } from "@/features/teacher/submission-management/types";

interface RouteParams {
  params: Promise<{ id: string; errorId: string }>;
}

const toggleDismissErrorSchema = z.object({
  is_dismissed: z.boolean(),
});

function mapToggleErrorRpcError(
  message: string
): { status: HttpStatusCode; text: string } {
  if (message.includes("SUBMISSION_NOT_FOUND")) {
    return {
      status: HttpStatus.NOT_FOUND,
      text: "Không tìm thấy bài nộp trong hệ thống.",
    };
  }
  if (message.includes("SUBMISSION_NOT_PENDING")) {
    return {
      status: HttpStatus.BAD_REQUEST,
      text: "Chỉ có thể điều chỉnh lỗi AI khi bài nộp đang ở trạng thái chờ duyệt.",
    };
  }
  if (message.includes("ERROR_NOT_FOUND")) {
    return {
      status: HttpStatus.NOT_FOUND,
      text: "Không tìm thấy lỗi AI cần cập nhật.",
    };
  }
  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    text: "Không thể cập nhật trạng thái lỗi AI lúc này. Vui lòng thử lại.",
  };
}

/**
 * PATCH /api/teacher/submissions/[id]/errors/[errorId]
 * Giáo viên bỏ qua hoặc khôi phục 1 lỗi AI bắt sai trong 1 RPC duy nhất (`toggle_ai_submission_error_dismiss`)
 * - Rút gọn từ 5 vòng DB xuống 1 RPC Atomic (~3-5ms)
 * - Response gọn chỉ trả `{ ai_score, ai_suggested_coins }`
 */
export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id: submissionId, errorId } = await params;

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền điều chỉnh lỗi AI của bài nộp này."
    );
    if (!auth.success) {
      return auth.response;
    }

    const bodyValidation = await validateRequestBody(
      req,
      toggleDismissErrorSchema
    );
    if (!bodyValidation.success) {
      return bodyValidation.response;
    }

    const [permission, aiConfig] = await Promise.all([
      assertTeacherCanGradeSubmissionsServer(auth.session, [submissionId]),
      getAiSystemSettingConfig(),
    ]);
    if (!permission.ok) {
      return apiError(permission.message, permission.status);
    }

    const { is_dismissed } = bodyValidation.data;

    const { data, error } = await supabase.rpc(
      "toggle_ai_submission_error_dismiss",
      {
        p_submission_id: submissionId,
        p_error_id: errorId,
        p_is_dismissed: is_dismissed,
        p_actor_id: auth.session.userId,
        p_major_penalty: aiConfig.major_error_penalty,
        p_minor_penalty: aiConfig.minor_error_penalty,
      }
    );

    if (error) {
      console.error(
        "Lỗi RPC toggle_ai_submission_error_dismiss:",
        error.message
      );
      const mapped = mapToggleErrorRpcError(error.message);
      return apiError(mapped.text, mapped.status);
    }

    const raw = data as unknown as {
      ai_score: number | null;
      ai_suggested_coins: number;
    };
    const result: ToggleAiErrorDismissResult = {
      ai_score: raw?.ai_score !== null && raw?.ai_score !== undefined ? Number(raw.ai_score) : null,
      ai_suggested_coins: Number(raw?.ai_suggested_coins ?? 0),
    };

    return apiSuccess(
      result,
      is_dismissed
        ? "Đã bỏ qua lỗi AI và cập nhật lại điểm đề xuất!"
        : "Đã khôi phục lỗi AI và cập nhật lại điểm đề xuất!"
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại PATCH /api/teacher/submissions/[id]/errors/[errorId]:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi máy chủ khi cập nhật lỗi AI.",
      HttpStatus.INTERNAL_SERVER_ERROR,
      undefined,
      { cause: err }
    );
  }
}
