import { after } from "next/server";
import {
  AiGradingStatus,
  AiGradingTriggerSource,
  HttpStatus,
  SubmissionApprovalStatus,
} from "@/constants";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeStudentRequest } from "@/lib/auth/guard";
import { gradeHomeworkSubmissionById } from "@/lib/ai/submissionAiGrader";
import { getR2Config } from "@/lib/storage/r2Client";
import { deleteR2Objects } from "@/lib/storage/r2Service";
import { notifyTeachersNewSubmission } from "@/lib/notifications/teacherNotificationDispatcher";
import { getDataRetentionConfig } from "@/lib/system/serverConfig";
import { supabase } from "@/lib/supabase/db";
import { createSubmitStudentMissionSchema } from "@/features/student/missions/schemas/studentMissionSchemas";
import {
  getStudentMissionDetailServer,
  validateStudentMissionSubmissionServer,
} from "@/features/student/missions/services/studentMissionServerService";

export const maxDuration = 300;

interface RouteParams {
  params: Promise<{ missionId: string }>;
}

/**
 * POST /api/student/missions/[missionId]/submit
 * Lưu bài nộp (hoặc nộp lại bài) vào bảng homework_submissions
 * và chạy chấm bài AI tự động trong Next.js `after()` sau khi đã phản hồi cho học sinh
 */
export async function POST(req: Request, { params }: RouteParams) {
  let validatedProofUrls: string[] = [];

  try {
    const auth = await authorizeStudentRequest(req);
    if (!auth.success) {
      return auth.response;
    }

    const { missionId } = await params;
    const retentionConfig = await getDataRetentionConfig();
    const dynamicSubmitSchema = createSubmitStudentMissionSchema(
      retentionConfig.max_upload_images
    );

    const bodyValidation = await validateRequestBody(
      req,
      dynamicSubmitSchema
    );
    if (!bodyValidation.success) {
      return bodyValidation.response;
    }

    const { proofImageUrls, studentNote } = bodyValidation.data;
    const { publicUrl } = getR2Config();
    if (
      publicUrl &&
      proofImageUrls.some((url) => !url.startsWith(`${publicUrl}/`))
    ) {
      return apiError(
        "Đường dẫn ảnh minh chứng không thuộc hệ thống lưu trữ hợp lệ.",
        HttpStatus.BAD_REQUEST
      );
    }
    validatedProofUrls = proofImageUrls;

    const studentId = auth.session.userId;
    const check = await validateStudentMissionSubmissionServer(
      studentId,
      missionId
    );
    if (!check.success) {
      return apiError(check.message, check.status);
    }

    const { context } = check;
    const previousPending = context.activePendingSubmission;

    // Nếu đang có bài chờ duyệt -> hủy bài cũ qua RPC có sẵn để mở khóa index uq_submissions_single_active
    if (previousPending) {
      const { error: cancelError } = await supabase.rpc(
        "cancel_homework_submission",
        {
          p_submission_id: previousPending.id,
          p_student_id: studentId,
        }
      );

      if (cancelError) {
        console.error(
          "Lỗi khi hủy bài nộp cũ để nộp lại:",
          cancelError.message
        );
        return apiError(
          "Chưa xóa được bài nộp cũ để nộp lại. Con thử lại nhé.",
          HttpStatus.BAD_REQUEST
        );
      }
    }

    // Lưu bản nộp mới vào homework_submissions (trigger tự đồng bộ student_missions)
    const { data: insertedSubmission, error: insertError } = await supabase
      .from("homework_submissions")
      .insert({
        mission_id: context.missionId,
        student_id: studentId,
        submission_type: context.submissionType,
        proof_image_urls: proofImageUrls,
        student_note: studentNote?.trim() || null,
        attempt_number: context.nextAttemptNumber,
        is_late: context.isLate,
        approval_status: SubmissionApprovalStatus.PENDING_APPROVAL,
        readable: true,
        ai_suggested_coins: 0,
        ai_grading_status: context.enableAiGrading
          ? AiGradingStatus.PENDING
          : AiGradingStatus.SKIPPED,
        updated_by: studentId,
      })
      .select("id")
      .single();

    if (insertError || !insertedSubmission?.id) {
      console.error("Lỗi lưu bài nộp mới:", insertError?.message);
      await deleteR2Objects(validatedProofUrls).catch(() => {});
      return apiError(
        "Chưa lưu được bài làm. Con thử lại nhé!",
        HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: insertError }
      );
    }

    // Dọn ảnh của bài cũ đang chờ duyệt đã bị thay thế trên R2 sau khi trả response
    if (previousPending && previousPending.proofImageUrls.length > 0) {
      after(async () => {
        await deleteR2Objects(previousPending.proofImageUrls).catch((err) => {
          console.error("Lỗi dọn ảnh bài nộp cũ trên R2:", err);
        });
      });
    }

    // Chạy nền AI chấm bài sau khi đã trả response cho học sinh
    if (context.enableAiGrading) {
      const targetSubmissionId = insertedSubmission.id;
      after(async () => {
        await gradeHomeworkSubmissionById(targetSubmissionId, {
          triggerSource: AiGradingTriggerSource.STUDENT_SUBMIT_AFTER,
          triggeredBy: studentId,
        });
      });
    }

    // Gửi thông báo cho giáo viên phụ trách lớp ở nền sau khi đã trả response
    after(async () => {
      await notifyTeachersNewSubmission({
        missionId: context.missionId,
        missionTitle: context.missionTitle,
        studentId,
        studentName: context.studentName,
        isResubmit: Boolean(previousPending),
      });
    });

    const updatedDetail = await getStudentMissionDetailServer(
      studentId,
      context.missionId
    );
    if (!updatedDetail) {
      return apiError(
        "Đã lưu bài làm nhưng chưa tải lại được chi tiết bài tập.",
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
    const successMessage = previousPending
      ? "Đã nộp lại bài mới rồi! Cô sẽ xem bài mới nhất của con nhé."
      : context.isLate
      ? "Đã nộp bài bù thành công! Chờ cô giáo chấm và cộng xu nhé."
      : "Nộp bài tập thành công! Chờ cô giáo chấm và cộng xu nhé.";

    return apiSuccess(updatedDetail, successMessage);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi tại POST /api/student/missions/[missionId]/submit:",
      error.message
    );
    if (validatedProofUrls.length > 0) {
      await deleteR2Objects(validatedProofUrls).catch(() => {});
    }
    return apiError(
      error.message || "Đã xảy ra lỗi khi nộp bài tập.",
      HttpStatus.INTERNAL_SERVER_ERROR, undefined, { cause: err }
    );
  }
}
