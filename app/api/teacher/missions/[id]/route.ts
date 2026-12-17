import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import {
  HttpStatus,
  MissionSubmissionType,
  StudentMissionStatus,
} from "@/constants";
import { getActiveAiPromptTemplate } from "@/lib/system/serverConfig";
import { updateMissionSchema } from "@/features/teacher/mission-management/schemas/missionSchemas";
import {
  assertTeacherCanManageClassesServer,
  assertTeacherCanManageMissionsServer,
  MissionAccessCheckResult,
  safeDeleteMissionServer,
} from "@/features/teacher/mission-management/services/missionServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * PUT /api/teacher/missions/[id]
 * Cập nhật thông tin bài tập & diff danh sách lớp phân công
 * - Kiểm tra phân quyền lớp (Chống IDOR)
 * - Tự động đồng bộ `ai_prompt_template_id` khi đổi loại bài hoặc bật lại AI
 * - Chỉ thêm/xóa lớp thực sự thay đổi (không trigger thừa)
 * - Bỏ truy vấn refetch toàn bảng missions thừa ở cuối route
 */
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    const { id: missionId } = await params;
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền chỉnh sửa bài tập này."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, updateMissionSchema);
    if (!validation.success) {
      return validation.response;
    }

    const data = validation.data;

    const [missionAccess, classAccess, existingRes] = await Promise.all([
      assertTeacherCanManageMissionsServer(session, [missionId]),
      data.assigned_class_ids !== undefined
        ? assertTeacherCanManageClassesServer(session, data.assigned_class_ids)
        : Promise.resolve<MissionAccessCheckResult>({ allowed: true }),
      supabase
        .from("missions")
        .select(
          "submission_type, enable_ai_grading, ai_prompt_template_id, auto_approve_enabled"
        )
        .eq("id", missionId)
        .maybeSingle(),
    ]);

    if (!missionAccess.allowed) {
      return apiError(
        missionAccess.message || "Bạn không có quyền chỉnh sửa bài tập này.",
        missionAccess.status || HttpStatus.FORBIDDEN
      );
    }
    if (!classAccess.allowed) {
      return apiError(
        classAccess.message || "Bạn không có quyền gán lớp học này.",
        classAccess.status || HttpStatus.FORBIDDEN
      );
    }

    const existingMission = existingRes.data;
    if (existingRes.error || !existingMission) {
      return apiError("Không tìm thấy bài tập cần cập nhật.", HttpStatus.NOT_FOUND);
    }

    const nextSubmissionType =
      data.submission_type ??
      (existingMission.submission_type as MissionSubmissionType);
    const nextEnableAiGrading =
      data.enable_ai_grading ?? Boolean(existingMission.enable_ai_grading);
    const nextAutoApproveEnabled =
      nextEnableAiGrading &&
      nextSubmissionType === MissionSubmissionType.PLATFORM_PROOF
        ? (data.auto_approve_enabled ??
          Boolean(existingMission.auto_approve_enabled))
        : false;

    const updatePayload: Record<string, unknown> = {
      updated_by: session.userId,
      updated_at: new Date().toISOString(),
      auto_approve_enabled: nextAutoApproveEnabled,
    };

    if (data.title !== undefined) updatePayload.title = data.title;
    if (data.description !== undefined)
      updatePayload.description = data.description;
    if (data.submission_type !== undefined)
      updatePayload.submission_type = data.submission_type;
    if (data.min_reward_coins !== undefined)
      updatePayload.min_reward_coins = data.min_reward_coins;
    if (data.max_reward_coins !== undefined)
      updatePayload.max_reward_coins = data.max_reward_coins;
    if (data.due_at !== undefined)
      updatePayload.due_at = new Date(data.due_at).toISOString();
    if (data.is_active !== undefined) updatePayload.is_active = data.is_active;
    if (data.grading_focus !== undefined)
      updatePayload.grading_focus = data.grading_focus;
    if (data.custom_ai_prompt !== undefined)
      updatePayload.custom_ai_prompt = data.custom_ai_prompt || null;
    if (data.allow_late_submission !== undefined)
      updatePayload.allow_late_submission = data.allow_late_submission;
    if (data.enable_ai_grading !== undefined)
      updatePayload.enable_ai_grading = data.enable_ai_grading;
    if (data.auto_approve_operator !== undefined)
      updatePayload.auto_approve_operator = data.auto_approve_operator;
    if (data.auto_approve_min_score !== undefined)
      updatePayload.auto_approve_min_score = data.auto_approve_min_score;

    // Tự động đồng bộ mẫu prompt AI chuẩn khi tắt AI, bật lại AI, hoặc đổi loại bài nộp
    if (!nextEnableAiGrading) {
      updatePayload.ai_prompt_template_id = null;
    } else if (
      existingMission.submission_type !== nextSubmissionType ||
      !existingMission.ai_prompt_template_id
    ) {
      const matchedTemplate = await getActiveAiPromptTemplate(nextSubmissionType);
      updatePayload.ai_prompt_template_id = matchedTemplate.id ?? null;
    }

    // 1. Cập nhật bảng missions
    const { error: updateError } = await supabase
      .from("missions")
      .update(updatePayload)
      .eq("id", missionId);

    if (updateError) {
      console.error("Lỗi khi cập nhật bài tập:", updateError.message);
      return apiError("Không thể cập nhật bài tập. Vui lòng thử lại sau.", {
        cause: updateError,
      });
    }

    // 2. Chỉ diff thêm/xóa lớp thực sự thay đổi (0 query thừa khi giữ nguyên lớp)
    if (data.assigned_class_ids !== undefined) {
      const { data: existingMC } = await supabase
        .from("mission_classes")
        .select("class_id")
        .eq("mission_id", missionId);

      const existingSet = new Set(
        (existingMC ?? []).map((mc) => mc.class_id)
      );
      const nextSet = new Set(data.assigned_class_ids);

      const removedClassIds = [...existingSet].filter(
        (cid) => !nextSet.has(cid)
      );
      const addedClassIds = [...nextSet].filter((cid) => !existingSet.has(cid));

      if (removedClassIds.length > 0) {
        await Promise.all([
          supabase
            .from("student_missions")
            .delete()
            .eq("mission_id", missionId)
            .in("class_id", removedClassIds)
            .eq("status", StudentMissionStatus.ASSIGNED),
          supabase
            .from("mission_classes")
            .delete()
            .eq("mission_id", missionId)
            .in("class_id", removedClassIds),
        ]);
      }

      if (addedClassIds.length > 0) {
        await supabase.from("mission_classes").insert(
          addedClassIds.map((classId) => ({
            mission_id: missionId,
            class_id: classId,
          }))
        );
      }
    }

    return apiSuccess(null, "Cập nhật thông tin bài tập thành công!");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PUT /api/teacher/missions/[id]:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi cập nhật bài tập.", {
      cause: err,
    });
  }
}

/**
 * DELETE /api/teacher/missions/[id]
 * Xóa thông minh bài tập qua RPC safe_delete_mission
 */
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    const { id: missionId } = await params;
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền xóa bài tập này."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const access = await assertTeacherCanManageMissionsServer(session, [
      missionId,
    ]);
    if (!access.allowed) {
      return apiError(
        access.message || "Bạn không có quyền xóa bài tập này.",
        access.status || HttpStatus.FORBIDDEN
      );
    }

    const result = await safeDeleteMissionServer(missionId, session.userId);

    const message =
      result.resultType === "HARD_DELETED"
        ? "Đã xóa vĩnh viễn bài tập vì chưa có học sinh nào nộp bài."
        : "Đã chuyển bài tập vào thùng rác an toàn.";

    return apiSuccess(result, message);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại DELETE /api/teacher/missions/[id]:",
      error.message
    );
    return apiError(
      error.message || "Đã xảy ra lỗi hệ thống khi xóa bài tập.",
      { cause: err }
    );
  }
}
