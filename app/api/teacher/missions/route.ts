import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus, MissionSubmissionType, UserRole } from "@/constants";
import { formatDateTime } from "@/lib/date";
import { getActiveAiPromptTemplate } from "@/lib/system/serverConfig";
import { createMissionSchema } from "@/features/teacher/mission-management/schemas/missionSchemas";
import { getTeacherMissionsServer } from "@/features/teacher/mission-management/services/missionServerService";

/**
 * GET /api/teacher/missions
 * Lấy danh sách bài tập kèm số liệu thống kê nộp bài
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
    });

    return apiSuccess(missions);
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET /api/teacher/missions:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi tải danh sách bài tập.", { cause: err });
  }
}

/**
 * POST /api/teacher/missions
 * Giao bài tập mới cho học sinh và phân công vào lớp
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
    const nowIso = new Date().toISOString();
    const resolvedTemplateId =
      data.enable_ai_grading === false
        ? null
        : data.ai_prompt_template_id ||
          (await getActiveAiPromptTemplate(data.submission_type)).id;

    // 1. Thêm bản ghi bài tập vào bảng missions
    const { data: createdMission, error: insertError } = await supabase
      .from("missions")
      .insert({
        title: data.title,
        description: data.description || "",
        submission_type: data.submission_type,
        min_reward_coins: data.min_reward_coins,
        max_reward_coins: data.max_reward_coins,
        due_at: new Date(data.due_at).toISOString(),
        is_active: data.is_active,
        is_deleted: false,
        grading_focus: data.grading_focus,
        custom_ai_prompt: data.custom_ai_prompt || null,
        allow_late_submission: data.allow_late_submission,
        enable_ai_grading: data.enable_ai_grading,
        auto_approve_enabled:
          data.enable_ai_grading &&
          data.submission_type === MissionSubmissionType.PLATFORM_PROOF &&
          data.auto_approve_enabled,
        auto_approve_operator: data.auto_approve_operator,
        auto_approve_min_score: data.auto_approve_min_score,
        ai_prompt_template_id: resolvedTemplateId,
        created_by: session.userId,
        updated_by: session.userId,
        created_at: nowIso,
        updated_at: nowIso,
      })
      .select("*")
      .single();

    if (insertError || !createdMission) {
      console.error("Lỗi khi tạo bài tập:", insertError?.message);
      return apiError("Không thể tạo bài tập mới. Vui lòng thử lại sau.", { cause: insertError });
    }

    // 2. Thêm phân công lớp vào mission_classes
    if (data.assigned_class_ids.length > 0) {
      const classRows = data.assigned_class_ids.map((classId) => ({
        mission_id: createdMission.id,
        class_id: classId,
      }));

      const { error: assignError } = await supabase
        .from("mission_classes")
        .insert(classRows);

      if (assignError) {
        console.error("Lỗi khi phân công lớp cho bài tập:", assignError.message);
      }

      // 2b. Nếu bài tập đang mở nhận bài, gửi thông báo tới học sinh các lớp được giao
      if (data.is_active) {
        const { data: targetStudents } = await supabase
          .from("users")
          .select("id")
          .eq("role", UserRole.STUDENT)
          .eq("is_deleted", false)
          .eq("is_active", true)
          .in("class_id", data.assigned_class_ids);

        if (targetStudents && targetStudents.length > 0) {
          const dueLabel = formatDateTime(
            createdMission.due_at,
            "HH:mm dd/MM/yyyy",
            ""
          );
          const rewardLabel =
            data.min_reward_coins === data.max_reward_coins
              ? `${data.max_reward_coins.toLocaleString("vi-VN")} xu`
              : `${data.min_reward_coins.toLocaleString("vi-VN")}–${data.max_reward_coins.toLocaleString("vi-VN")} xu`;

          const notifRows = targetStudents.map((stu) => ({
            user_id: stu.id,
            title: `Bài tập mới: ${data.title}`,
            content: dueLabel
              ? `Hạn nộp: ${dueLabel} • Phần thưởng: +${rewardLabel}. Hãy vào hoàn thành sớm nhé!`
              : `Phần thưởng: +${rewardLabel}. Hãy vào hoàn thành sớm nhé!`,
            type: "mission_assigned",
            icon_type: "book-open",
            reference_type: "missions",
            reference_id: createdMission.id,
            created_by: session.userId,
          }));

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

    // 3. Lấy thông tin hoàn chỉnh vừa tạo để trả về client
    const freshMissions = await getTeacherMissionsServer(session, {
      search: data.title,
    });

    const matchingItem =
      freshMissions.find((m) => m.id === createdMission.id) || createdMission;

    return apiSuccess(
      matchingItem,
      "Giao bài tập mới cho học sinh thành công!",
      HttpStatus.CREATED
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại POST /api/teacher/missions:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi giao bài tập.", { cause: err });
  }
}
