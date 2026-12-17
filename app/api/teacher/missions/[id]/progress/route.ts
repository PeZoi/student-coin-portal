import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus, StudentMissionStatus } from "@/constants";
import { toggleStudentExemptSchema } from "@/features/teacher/mission-management/schemas/missionSchemas";
import {
  assertTeacherCanManageMissionsServer,
  getMissionStudentProgressServer,
} from "@/features/teacher/mission-management/services/missionServerService";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/teacher/missions/[id]/progress
 * Lấy danh sách tiến độ làm bài rút gọn (13 trường UI dùng) qua 1 RPC duy nhất
 */
export async function GET(req: Request, { params }: RouteParams) {
  try {
    const { id: missionId } = await params;
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền xem tiến độ bài tập này."
    );
    if (!auth.success) {
      return auth.response;
    }

    const access = await assertTeacherCanManageMissionsServer(auth.session, [
      missionId,
    ]);
    if (!access.allowed) {
      return apiError(
        access.message || "Bạn không có quyền xem tiến độ bài tập này.",
        access.status || HttpStatus.FORBIDDEN
      );
    }

    const students = await getMissionStudentProgressServer(
      missionId,
      auth.session,
      { throwOnError: true }
    );

    const response = apiSuccess(students);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại GET /api/teacher/missions/[id]/progress:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi tải tiến độ làm bài.", {
      cause: err,
    });
  }
}

/**
 * PATCH /api/teacher/missions/[id]/progress
 * Bật/tắt trạng thái miễn bài tập (`exempt` <-> `assigned`) cho học sinh chưa nộp
 * - Xác thực Zod + kiểm tra phân quyền lớp (Chống IDOR)
 * - Chỉ cho phép chuyển đổi khi học sinh đang ở trạng thái `assigned` hoặc `exempt`
 */
export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id: missionId } = await params;
    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền chỉnh sửa trạng thái bài tập của học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }

    const validation = await validateRequestBody(
      req,
      toggleStudentExemptSchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const access = await assertTeacherCanManageMissionsServer(auth.session, [
      missionId,
    ]);
    if (!access.allowed) {
      return apiError(
        access.message ||
          "Bạn không có quyền chỉnh sửa trạng thái bài tập này.",
        access.status || HttpStatus.FORBIDDEN
      );
    }

    const { student_id, is_exempt } = validation.data;

    const { data: updatedRows, error: updateError } = await supabase
      .from("student_missions")
      .update({
        status: is_exempt
          ? StudentMissionStatus.EXEMPT
          : StudentMissionStatus.ASSIGNED,
      })
      .eq("mission_id", missionId)
      .eq("student_id", student_id)
      .in("status", [
        StudentMissionStatus.ASSIGNED,
        StudentMissionStatus.EXEMPT,
      ])
      .select("id");

    if (updateError) {
      console.error(
        "Lỗi khi cập nhật trạng thái miễn bài tập:",
        updateError.message
      );
      return apiError("Không thể cập nhật trạng thái miễn bài tập.", {
        cause: updateError,
      });
    }

    if (!updatedRows || updatedRows.length === 0) {
      return apiError(
        "Học sinh này đã nộp bài hoặc không thuộc danh sách được giao bài tập.",
        HttpStatus.CONFLICT
      );
    }

    return apiSuccess(
      null,
      is_exempt
        ? "Đã đánh dấu miễn bài tập cho học sinh!"
        : "Đã hủy đánh dấu miễn bài tập cho học sinh!"
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PATCH /api/teacher/missions/[id]/progress:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi hệ thống khi cập nhật trạng thái miễn bài tập.",
      { cause: err }
    );
  }
}
