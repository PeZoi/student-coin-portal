import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeTeacherRequest } from "@/lib/auth/guard";
import {
  HttpStatus,
  CoinTxType,
  CoinReferenceType,
  COIN_TX_DESCRIPTIONS,
  StudentMissionStatus,
} from "@/constants";
import { UserRole } from "@/constants/auth";
import { changeStudentClassSchema } from "@/features/teacher/student-management/schemas/studentSchemas";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/students/[id]/change-class
 * Chuyển lớp học cho 1 học sinh
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã học sinh không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeTeacherRequest(
      req,
      "Bạn không có quyền chuyển lớp học cho học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, changeStudentClassSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { new_class_id, reset_progress = false } = validation.data;

    // 1. Kiểm tra học sinh có tồn tại không
    const { data: studentRecord, error: findError } = await supabase
      .from("users")
      .select("id, full_name, role, is_deleted, class_id, current_coins")
      .eq("id", id)
      .eq("role", UserRole.STUDENT)
      .maybeSingle();

    if (findError || !studentRecord) {
      return apiError("Không tìm thấy hồ sơ học sinh yêu cầu.", HttpStatus.NOT_FOUND);
    }

    if (studentRecord.is_deleted) {
      return apiError("Học sinh này đang ở trong thùng rác, vui lòng khôi phục trước khi chuyển lớp.", HttpStatus.BAD_REQUEST);
    }

    // 2. Nếu có chọn lớp mới, kiểm tra lớp có hợp lệ và đang hoạt động không
    let targetClassName = "Chưa phân lớp";
    if (new_class_id && new_class_id.trim() !== "") {
      const { data: classRecord } = await supabase
        .from("classes")
        .select("id, class_name, is_deleted, is_active")
        .eq("id", new_class_id)
        .maybeSingle();

      if (!classRecord || classRecord.is_deleted || !classRecord.is_active) {
        return apiError("Lớp học tiếp nhận không tồn tại hoặc đang tạm ngưng hoạt động.", HttpStatus.BAD_REQUEST);
      }
      targetClassName = classRecord.class_name;
    }

    // 3. Chuẩn bị payload cập nhật người dùng
    const userUpdatePayload: Record<string, unknown> = {
      class_id: new_class_id && new_class_id.trim() !== "" ? new_class_id : null,
      updated_at: new Date().toISOString(),
      updated_by: session.userId,
    };

    // Nếu chọn Reset toàn bộ: đưa số xu Heo Đất, tổng xu tích lũy và lượt quay về 0
    if (reset_progress) {
      userUpdatePayload.current_coins = 0;
      userUpdatePayload.total_earned_coins = 0;
      userUpdatePayload.free_spins = 0;
    }

    const { error: updateError } = await supabase
      .from("users")
      .update(userUpdatePayload)
      .eq("id", id);

    if (updateError) {
      console.error("Lỗi khi chuyển lớp học sinh:", updateError.message);
      return apiError("Không thể chuyển lớp học sinh. Vui lòng thử lại.", { cause: updateError });
    }

    // 4. Nếu yêu cầu làm mới toàn bộ dữ liệu: xóa sạch bài tập và nhật ký liên quan
    if (reset_progress) {
      // 4.0. Nếu học sinh có xu trước khi reset, ghi log giao dịch trừ xu về 0 vào coin_transactions
      const oldCoins = Number(studentRecord.current_coins) || 0;
      if (oldCoins > 0) {
        const { error: txError } = await supabase.from("coin_transactions").insert({
          user_id: id,
          amount: -oldCoins,
          balance_before: oldCoins,
          balance_after: 0,
          tx_type: CoinTxType.MANUAL_ADJUST,
          reference_type: CoinReferenceType.MANUAL_ADJUST,
          reference_id: null,
          created_by: session.userId,
          description: COIN_TX_DESCRIPTIONS.RESET_PROGRESS_SINGLE,
          created_at: new Date().toISOString(),
        });

        if (txError) {
          console.error("Cảnh báo ghi log giao dịch reset xu:", txError.message);
        }
      }

      // 4.1. Tìm các bài nộp để xóa ai_submission_errors trước khi xóa homework_submissions
      const { data: submissions } = await supabase
        .from("homework_submissions")
        .select("id")
        .eq("student_id", id);

      if (submissions && submissions.length > 0) {
        const subIds = submissions.map((s) => s.id);
        await supabase
          .from("ai_submission_errors")
          .delete()
          .in("submission_id", subIds);

        await supabase
          .from("homework_submissions")
          .delete()
          .eq("student_id", id);
      }

      // 4.1b. Xóa sổ phân bổ bài tập student_missions
      await supabase
        .from("student_missions")
        .delete()
        .eq("student_id", id);

      // 4.2. Xóa yêu cầu đổi quà nếu có trước khi xóa coin_transactions
      // await supabase
      //   .from("monthly_exchange_requests")
      //   .delete()
      //   .eq("student_id", id);

      // 4.3. Xóa sổ nhật ký giao dịch xu
      await supabase
        .from("coin_transactions")
        .delete()
        .eq("user_id", id);

      // 4.4. Xóa lịch sử quay thưởng
      await supabase
        .from("wheel_spins")
        .delete()
        .eq("student_id", id);

      // 4.5. Xóa xếp hạng tháng
      await supabase
        .from("monthly_leaderboard")
        .delete()
        .eq("student_id", id);
    } else {
      // 5. Nếu chuyển lớp bảo lưu dữ liệu (reset_progress = false):
      // Dọn dẹp các bài tập chưa nộp ở lớp cũ để học sinh không bị gánh nợ bài lớp cũ
      const oldClassId = studentRecord.class_id;
      if (oldClassId && oldClassId !== new_class_id) {
        await supabase
          .from("student_missions")
          .delete()
          .eq("student_id", id)
          .eq("class_id", oldClassId)
          .eq("status", StudentMissionStatus.ASSIGNED);
      }
    }

    const message = reset_progress
      ? `Đã chuyển học sinh "${studentRecord.full_name}" sang "${targetClassName}" và làm mới toàn bộ dữ liệu bài tập & số xu thành công!`
      : `Đã chuyển học sinh "${studentRecord.full_name}" sang "${targetClassName}" thành công!`;

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: reset_progress ? "Chuyển lớp & reset dữ liệu học sinh" : "Chuyển lớp học sinh",
      entityType: "users",
      entityId: id,
      description: `Chuyển học sinh "${studentRecord.full_name}" sang "${targetClassName}"${reset_progress ? " (đã làm mới tiến độ & xu)" : ""}.`,
      oldValues: { class_id: studentRecord.class_id },
      newValues: { class_id: new_class_id || null, reset_progress },
      req,
    });

    return apiSuccess(
      {
        student_id: id,
        new_class_id: new_class_id || null,
        class_name: targetClassName,
        is_reset: reset_progress,
      },
      message
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại POST /api/teacher/students/[id]/change-class:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi chuyển lớp học sinh.", { cause: err });
  }
}
