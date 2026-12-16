import { z } from "zod";
import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import {
  AiGradingSeverity,
  HttpStatus,
  MissionSubmissionType,
  SubmissionApprovalStatus,
} from "@/constants";
import {
  computeSubjectiveCoins,
  computeSubjectiveScore,
  normalizeAiSeverity,
} from "@/lib/ai/aiClient";
import { getAiSystemSettingConfig } from "@/lib/system/serverConfig";
import { assertTeacherCanGradeSubmissionsServer } from "@/features/teacher/submission-management/services/submissionServerService";

interface RouteParams {
  params: Promise<{ id: string; errorId: string }>;
}

const toggleDismissErrorSchema = z.object({
  is_dismissed: z.boolean(),
});

interface SubmissionMissionSnippet {
  min_reward_coins: number;
  max_reward_coins: number;
}

/**
 * PATCH /api/teacher/submissions/[id]/errors/[errorId]
 * Giáo viên từ chối (bỏ qua) hoặc khôi phục 1 lỗi AI bắt sai,
 * đồng thời tính lại `ai_score` và `ai_suggested_coins` dựa trên các lỗi còn hiệu lực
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

    const permission = await assertTeacherCanGradeSubmissionsServer(
      auth.session,
      [submissionId]
    );
    if (!permission.ok) {
      return apiError(permission.message, permission.status);
    }

    const { data: subRow, error: subErr } = await supabase
      .from("homework_submissions")
      .select(
        `
        id,
        approval_status,
        submission_type,
        readable,
        ai_score,
        ai_suggested_coins,
        missions!inner (
          min_reward_coins,
          max_reward_coins
        )
      `
      )
      .eq("id", submissionId)
      .maybeSingle();

    if (subErr || !subRow) {
      return apiError(
        "Không tìm thấy bài nộp trong hệ thống.",
        HttpStatus.NOT_FOUND
      );
    }

    if (subRow.approval_status !== SubmissionApprovalStatus.PENDING_APPROVAL) {
      return apiError(
        "Chỉ có thể điều chỉnh lỗi AI khi bài nộp đang ở trạng thái chờ duyệt.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { is_dismissed } = bodyValidation.data;
    const nowIso = new Date().toISOString();

    const { data: updatedError, error: updateErr } = await supabase
      .from("ai_submission_errors")
      .update({
        is_dismissed,
        dismissed_by: is_dismissed ? auth.session.userId : null,
        dismissed_at: is_dismissed ? nowIso : null,
      })
      .eq("id", errorId)
      .eq("submission_id", submissionId)
      .select("id, is_dismissed")
      .maybeSingle();

    if (updateErr || !updatedError) {
      return apiError(
        "Không tìm thấy lỗi AI cần cập nhật.",
        HttpStatus.NOT_FOUND
      );
    }

    // Tính lại điểm & xu đề xuất từ các lỗi chưa bị từ chối
    let nextScore =
      subRow.ai_score !== null ? Number(subRow.ai_score) : null;
    let nextSuggestedCoins = subRow.ai_suggested_coins ?? 0;

    if (
      subRow.readable &&
      subRow.submission_type === MissionSubmissionType.SUBJECTIVE_WRITING
    ) {
      const [{ data: activeErrors }, aiConfig] = await Promise.all([
        supabase
          .from("ai_submission_errors")
          .select("severity")
          .eq("submission_id", submissionId)
          .eq("is_dismissed", false),
        getAiSystemSettingConfig(),
      ]);

      const normalizedSeverities = (activeErrors ?? []).map((e) => ({
        severity: normalizeAiSeverity(e.severity) as AiGradingSeverity,
      }));

      const missionRel = subRow.missions as unknown as
        | SubmissionMissionSnippet
        | SubmissionMissionSnippet[];
      const missionInfo = Array.isArray(missionRel)
        ? missionRel[0]
        : missionRel;

      nextScore = computeSubjectiveScore(
        normalizedSeverities,
        aiConfig.major_error_penalty,
        aiConfig.minor_error_penalty
      );
      nextSuggestedCoins = computeSubjectiveCoins(
        nextScore,
        missionInfo?.min_reward_coins ?? 0,
        missionInfo?.max_reward_coins ?? 0
      );

      await supabase
        .from("homework_submissions")
        .update({
          ai_score: nextScore,
          ai_suggested_coins: nextSuggestedCoins,
        })
        .eq("id", submissionId)
        .eq("approval_status", SubmissionApprovalStatus.PENDING_APPROVAL);
    }

    return apiSuccess(
      {
        error_id: errorId,
        is_dismissed,
        ai_score: nextScore,
        ai_suggested_coins: nextSuggestedCoins,
      },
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
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
