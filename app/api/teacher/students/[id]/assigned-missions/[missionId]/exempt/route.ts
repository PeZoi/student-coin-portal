import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import { HttpStatus, StudentMissionStatus } from "@/constants";
import { exemptStudentMissionSchema } from "@/features/teacher/student-management/schemas/studentSchemas";
import {
  assertTeacherCanAccessStudentServer,
  uuidParamSchema,
} from "@/features/teacher/student-roster/services/studentAccessServerService";

interface RouteParams {
  params: Promise<{ id: string; missionId: string }>;
}

/**
 * PATCH /api/teacher/students/[id]/assigned-missions/[missionId]/exempt
 * Cho phép giáo viên miễn làm hoặc bỏ miễn làm một bài tập cho học sinh
 * - Kiểm tra IDOR lớp phụ trách + Zod validation
 * - Guard trạng thái ngay tại câu UPDATE (.in("status", ...)) chống race condition khi HS vừa nộp bài
 * - Ghi Audit Log đầy đủ
 */
export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id: studentId, missionId } = await params;

    const parsedMissionId = uuidParamSchema.safeParse(missionId);
    if (!parsedMissionId.success) {
      return apiError("Mã bài tập không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền thay đổi trạng thái miễn làm bài tập."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, exemptStudentMissionSchema);
    if (!validation.success) {
      return validation.response;
    }
    const isExempt = validation.data.is_exempt;

    const access = await assertTeacherCanAccessStudentServer(session, studentId);
    if (!access.ok) {
      return access.response;
    }

    const { data: currentRecord, error: findError } = await supabase
      .from("student_missions")
      .select("id, status")
      .eq("student_id", access.student.id)
      .eq("mission_id", parsedMissionId.data)
      .maybeSingle();

    if (findError || !currentRecord) {
      return apiError(
        "Không tìm thấy phân bổ bài tập này của học sinh.",
        HttpStatus.NOT_FOUND
      );
    }

    if (
      currentRecord.status === StudentMissionStatus.APPROVED ||
      currentRecord.status === StudentMissionStatus.SUBMITTED
    ) {
      return apiError(
        "Không thể miễn làm bài tập đã nộp hoặc đã được chấm duyệt.",
        HttpStatus.BAD_REQUEST
      );
    }

    const newStatus = isExempt
      ? StudentMissionStatus.EXEMPT
      : StudentMissionStatus.ASSIGNED;

    // Atomic guard: chỉ cập nhật khi trạng thái vẫn nằm trong nhóm chưa nộp/được miễn/từ chối
    const { data: updatedRows, error: updateError } = await supabase
      .from("student_missions")
      .update({ status: newStatus })
      .eq("id", currentRecord.id)
      .in("status", [
        StudentMissionStatus.ASSIGNED,
        StudentMissionStatus.EXEMPT,
        StudentMissionStatus.REJECTED,
      ])
      .select("id");

    if (updateError) {
      console.error("Lỗi khi cập nhật miễn làm bài:", updateError.message);
      return apiError(
        "Không thể cập nhật trạng thái bài tập. Vui lòng thử lại.",
        { cause: updateError }
      );
    }

    if (!updatedRows || updatedRows.length === 0) {
      return apiError(
        "Bài tập vừa được học sinh nộp, không thể thay đổi trạng thái miễn làm.",
        HttpStatus.CONFLICT
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: isExempt ? "Miễn làm bài tập" : "Hủy miễn làm bài tập",
      entityType: "missions",
      entityId: currentRecord.id,
      description: `${
        isExempt ? "Đánh dấu miễn làm" : "Hủy miễn làm"
      } bài tập cho học sinh "${access.student.full_name}".`,
      oldValues: { status: currentRecord.status },
      newValues: { status: newStatus },
      req,
    });

    return apiSuccess(
      null,
      isExempt
        ? "Đã đánh dấu miễn làm bài tập này cho học sinh."
        : "Đã hủy miễn làm bài tập cho học sinh."
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại PATCH exempt mission:", error.message);
    return apiError("Đã xảy ra lỗi máy chủ khi cập nhật miễn làm bài.", {
      cause: err,
    });
  }
}
