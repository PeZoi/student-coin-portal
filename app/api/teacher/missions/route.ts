import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus, MissionSubmissionType, UserRole } from "@/constants";
import { formatDateTime } from "@/lib/date";
import { getActiveAiPromptTemplate } from "@/lib/system/serverConfig";
import { MISSION_DATE_FORMATS } from "@/features/teacher/mission-management/constants";
import { createMissionSchema } from "@/features/teacher/mission-management/schemas/missionSchemas";
import {
  assertTeacherCanManageClassesServer,
  getTeacherMissionsServer,
} from "@/features/teacher/mission-management/services/missionServerService";

/**
 * GET /api/teacher/missions
 * Lấy danh sách bài tập kèm số liệu thống kê nộp bài qua 1 RPC duy nhất
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền truy cập dữ liệu bài tập."
    );
    if (!auth.success) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get("classId") || undefined;
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("search") || undefined;

    const missions = await getTeacherMissionsServer(auth.session, {
      classId,
      status,
      search,
      throwOnError: true,
    });

    const response = apiSuccess(missions);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET /api/teacher/missions:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi tải danh sách bài tập.", {
      cause: err,
    });
  }
}

/**
 * POST /api/teacher/missions
 * Giao bài tập mới cho học sinh và phân công vào lớp
 * - Kiểm tra phân quyền lớp (Chống IDOR)
 * - Rút gọn response chỉ trả `{ id }` (bỏ 4 truy vấn refetch thừa)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền giao bài tập mới."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, createMissionSchema);
    if (!validation.success) {
      return validation.response;
    }

    const data = validation.data;
    const uniqueClassIds = Array.from(new Set(data.assigned_class_ids));

    const access = await assertTeacherCanManageClassesServer(
      session,
      uniqueClassIds
    );
    if (!access.allowed) {
      return apiError(
        access.message || "Bạn không có quyền giao bài tập cho lớp học này.",
        access.status || HttpStatus.FORBIDDEN
      );
    }

    const nowIso = new Date().toISOString();
    const dueIso = new Date(data.due_at).toISOString();
    const autoApproveEnabled =
      data.enable_ai_grading &&
      data.submission_type === MissionSubmissionType.PLATFORM_PROOF &&
      data.auto_approve_enabled;

    const resolvedTemplateId =
      data.enable_ai_grading === false
        ? null
        : (await getActiveAiPromptTemplate(data.submission_type)).id;

    // 1. Tách riêng mỗi lớp 1 bản ghi `missions` độc lập (1 batch insert duy nhất)
    const missionInsertRows = uniqueClassIds.map(() => ({
      title: data.title,
      description: data.description || "",
      submission_type: data.submission_type,
      min_reward_coins: data.min_reward_coins,
      max_reward_coins: data.max_reward_coins,
      due_at: dueIso,
      is_active: data.is_active,
      is_deleted: false,
      grading_focus: data.grading_focus,
      custom_ai_prompt: data.custom_ai_prompt || null,
      allow_late_submission: data.allow_late_submission,
      enable_ai_grading: data.enable_ai_grading,
      auto_approve_enabled: autoApproveEnabled,
      auto_approve_operator: data.auto_approve_operator,
      auto_approve_min_score: data.auto_approve_min_score,
      ai_prompt_template_id: resolvedTemplateId,
      created_by: session.userId,
      updated_by: session.userId,
      created_at: nowIso,
      updated_at: nowIso,
    }));

    const { data: createdMissions, error: insertError } = await supabase
      .from("missions")
      .insert(missionInsertRows)
      .select("id");

    if (
      insertError ||
      !createdMissions ||
      createdMissions.length !== uniqueClassIds.length
    ) {
      console.error("Lỗi khi tạo bài tập:", insertError?.message);
      return apiError("Không thể tạo bài tập mới. Vui lòng thử lại sau.", {
        cause: insertError,
      });
    }

    // Ánh xạ 1-1: mỗi lớp sở hữu 1 mission_id độc lập
    const classToMissionId = new Map<string, string>();
    const classRows = createdMissions.map((m, idx) => {
      const classId = uniqueClassIds[idx];
      classToMissionId.set(classId, m.id);
      return {
        mission_id: m.id,
        class_id: classId,
      };
    });

    // 2. Gắn mission_classes hàng loạt (Trigger tự gán student_missions cho đúng học sinh từng lớp)
    const { error: assignError } = await supabase
      .from("mission_classes")
      .insert(classRows);

    if (assignError) {
      console.error("Lỗi khi phân công lớp cho bài tập:", assignError.message);
    }

    // 2b. Nếu bài tập đang mở nhận bài, gửi thông báo trỏ đúng reference_id bài tập của từng lớp
    if (data.is_active) {
      const { data: targetStudents } = await supabase
        .from("users")
        .select("id, class_id")
        .eq("role", UserRole.STUDENT)
        .eq("is_deleted", false)
        .eq("is_active", true)
        .in("class_id", uniqueClassIds);

      if (targetStudents && targetStudents.length > 0) {
        const dueLabel = formatDateTime(
          dueIso,
          MISSION_DATE_FORMATS.NOTIF_DUE,
          ""
        );
        const rewardLabel =
          data.min_reward_coins === data.max_reward_coins
            ? `${data.max_reward_coins.toLocaleString("vi-VN")} xu`
            : `${data.min_reward_coins.toLocaleString("vi-VN")}–${data.max_reward_coins.toLocaleString("vi-VN")} xu`;

        const notifRows = targetStudents
          .map((stu) => {
            const missionIdForClass = stu.class_id
              ? classToMissionId.get(stu.class_id)
              : undefined;
            if (!missionIdForClass) return null;
            return {
              user_id: stu.id,
              title: `Bài tập mới: ${data.title}`,
              content: dueLabel
                ? `Hạn nộp: ${dueLabel} • Phần thưởng: +${rewardLabel}. Hãy vào hoàn thành sớm nhé!`
                : `Phần thưởng: +${rewardLabel}. Hãy vào hoàn thành sớm nhé!`,
              type: "mission_assigned",
              icon_type: "book-open",
              reference_type: "missions",
              reference_id: missionIdForClass,
              created_by: session.userId,
            };
          })
          .filter((row): row is NonNullable<typeof row> => row !== null);

        if (notifRows.length > 0) {
          const { error: notifError } = await supabase
            .from("notifications")
            .insert(notifRows);

          if (notifError) {
            console.error(
              "Cảnh báo tạo thông báo giao bài tập:",
              notifError.message
            );
          }
        }
      }
    }

    const createdIds = createdMissions.map((m) => m.id);
    const successMessage =
      createdIds.length > 1
        ? `Đã giao bài tập độc lập cho ${createdIds.length} lớp học thành công!`
        : "Giao bài tập mới cho học sinh thành công!";

    return apiSuccess(
      { ids: createdIds, count: createdIds.length },
      successMessage,
      HttpStatus.CREATED
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại POST /api/teacher/missions:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi giao bài tập.", { cause: err });
  }
}
