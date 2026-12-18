import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, StudentMissionStatus } from "@/constants";
import { UserRole } from "@/constants/auth";
import { updateStudentSchema } from "@/features/teacher/student-management/schemas/studentSchemas";
import { StudentItem } from "@/features/teacher/student-management/types";
import { DEFAULT_CLASS_LABEL } from "@/features/teacher/student-management/constants";
import { formatPinLockRemainingText } from "@/features/teacher/student-management/services/studentServerService";
import { formatDate } from "@/lib/date";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const ALLOWED_MANAGE_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];

/**
 * PATCH /api/teacher/students/[id]
 * Cập nhật họ tên hoặc SĐT Zalo của học sinh (Admin / Super Teacher)
 * - Giữ nguyên `last_login_at`, `last_login_at_iso`, `lock_remaining_text`
 * - Chỉ validate & cập nhật `class_id` khi thực sự có thay đổi lớp (tránh lỗi 400 nếu HS thuộc lớp tạm ngưng)
 */
export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã học sinh không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      ALLOWED_MANAGE_ROLES,
      "Chỉ Quản trị viên hoặc Tổ trưởng chuyên môn mới có quyền chỉnh sửa hồ sơ học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, updateStudentSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { full_name, phone_zalo, class_id } = validation.data;

    const { data: existingStudent, error: findError } = await supabase
      .from("users")
      .select("id, full_name, phone_zalo, class_id")
      .eq("id", id)
      .eq("role", UserRole.STUDENT)
      .maybeSingle();

    if (findError || !existingStudent) {
      return apiError(
        "Không tìm thấy hồ sơ học sinh yêu cầu.",
        HttpStatus.NOT_FOUND
      );
    }

    if (
      phone_zalo !== undefined &&
      phone_zalo.trim() !== "" &&
      phone_zalo.trim() !== existingStudent.phone_zalo
    ) {
      const { data: duplicatePhone } = await supabase
        .from("users")
        .select("id, full_name")
        .eq("phone_zalo", phone_zalo.trim())
        .neq("id", id)
        .maybeSingle();

      if (duplicatePhone) {
        return apiError(
          `Số điện thoại Zalo "${phone_zalo}" đã được sử dụng cho học sinh "${duplicatePhone.full_name}".`,
          HttpStatus.CONFLICT
        );
      }
    }

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
      updated_by: session.userId,
    };

    if (full_name !== undefined && full_name.trim() !== "") {
      updatePayload.full_name = full_name.trim();
    }
    if (phone_zalo !== undefined && phone_zalo.trim() !== "") {
      updatePayload.phone_zalo = phone_zalo.trim();
    }

    if (class_id !== undefined) {
      const normalizedNewClassId =
        class_id && class_id.trim() !== "" ? class_id.trim() : null;

      if (normalizedNewClassId !== (existingStudent.class_id ?? null)) {
        if (normalizedNewClassId) {
          const { data: classRecord } = await supabase
            .from("classes")
            .select("id, is_deleted, is_active")
            .eq("id", normalizedNewClassId)
            .maybeSingle();

          if (!classRecord || classRecord.is_deleted || !classRecord.is_active) {
            return apiError(
              "Lớp học được chọn không tồn tại hoặc đang tạm ngưng hoạt động.",
              HttpStatus.BAD_REQUEST
            );
          }
        }
        updatePayload.class_id = normalizedNewClassId;

        if (existingStudent.class_id) {
          await supabase
            .from("student_missions")
            .delete()
            .eq("student_id", id)
            .eq("class_id", existingStudent.class_id)
            .eq("status", StudentMissionStatus.ASSIGNED);
        }
      }
    }

    const { data: updatedStudent, error: updateError } = await supabase
      .from("users")
      .update(updatePayload)
      .eq("id", id)
      .select(
        "id, full_name, phone_zalo, avatar_url, class_id, current_coins, total_earned_coins, free_spins, is_active, is_deleted, failed_login_attempts, locked_until, last_login_at, created_at"
      )
      .single();

    if (updateError || !updatedStudent) {
      console.error("Lỗi khi cập nhật học sinh:", updateError?.message);
      return apiError(
        "Không thể cập nhật hồ sơ học sinh. Vui lòng thử lại.",
        { cause: updateError }
      );
    }

    let className = DEFAULT_CLASS_LABEL;
    if (updatedStudent.class_id) {
      const { data: classRecord } = await supabase
        .from("classes")
        .select("class_name")
        .eq("id", updatedStudent.class_id)
        .maybeSingle();
      if (classRecord) className = classRecord.class_name;
    }

    const resultItem: StudentItem = {
      id: updatedStudent.id,
      full_name: updatedStudent.full_name,
      phone_zalo: updatedStudent.phone_zalo || "",
      avatar_url: updatedStudent.avatar_url || null,
      class_id: updatedStudent.class_id,
      class_name: className,
      current_coins: updatedStudent.current_coins ?? 0,
      total_earned_coins: updatedStudent.total_earned_coins ?? 0,
      free_spins: updatedStudent.free_spins ?? 0,
      is_active: updatedStudent.is_active ?? true,
      is_deleted: updatedStudent.is_deleted ?? false,
      failed_login_attempts: updatedStudent.failed_login_attempts ?? 0,
      locked_until: updatedStudent.locked_until ?? null,
      lock_remaining_text: formatPinLockRemainingText(
        updatedStudent.locked_until
      ),
      last_login_at: updatedStudent.last_login_at
        ? formatDate(updatedStudent.last_login_at, "HH:mm dd/MM/yyyy", "")
        : null,
      last_login_at_iso: updatedStudent.last_login_at ?? null,
      created_at: formatDate(updatedStudent.created_at, "dd/MM/yyyy", ""),
    };

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Cập nhật học sinh",
      entityType: "users",
      entityId: id,
      description: `Cập nhật hồ sơ học sinh "${updatedStudent.full_name}" (Lớp: ${className}).`,
      oldValues: {
        full_name: existingStudent.full_name,
        phone_zalo: existingStudent.phone_zalo,
        class_id: existingStudent.class_id,
      },
      newValues: {
        full_name: updatedStudent.full_name,
        phone_zalo: updatedStudent.phone_zalo,
        class_id: updatedStudent.class_id,
      },
      req,
    });

    return apiSuccess<StudentItem>(
      resultItem,
      `Đã cập nhật thông tin học sinh "${updatedStudent.full_name}" thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PATCH /api/teacher/students/[id]:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi cập nhật hồ sơ học sinh.", {
      cause: err,
    });
  }
}

/**
 * DELETE /api/teacher/students/[id]
 * - permanent = false: Xóa mềm (chuyển vào thùng rác) — Admin / Super Teacher
 * - permanent = true: Xóa vĩnh viễn — Chỉ Admin tối cao (tận dụng ON DELETE CASCADE từ DB)
 */
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã học sinh không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      ALLOWED_MANAGE_ROLES,
      "Bạn không có quyền thực hiện thao tác xóa học sinh."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const { searchParams } = new URL(req.url);
    const permanent = searchParams.get("permanent") === "true";

    const { data: targetStudent, error: findError } = await supabase
      .from("users")
      .select("id, full_name, is_deleted")
      .eq("id", id)
      .eq("role", UserRole.STUDENT)
      .maybeSingle();

    if (findError || !targetStudent) {
      return apiError(
        "Không tìm thấy hồ sơ học sinh yêu cầu.",
        HttpStatus.NOT_FOUND
      );
    }

    if (permanent) {
      if (session.role !== UserRole.ADMIN) {
        return apiError(
          "Chỉ Quản trị viên tối cao (Admin) mới có quyền xóa vĩnh viễn hồ sơ học sinh. Tổ trưởng chỉ có quyền chuyển vào thùng rác.",
          HttpStatus.FORBIDDEN
        );
      }

      if (!targetStudent.is_deleted) {
        return apiError(
          "Chỉ có thể xóa vĩnh viễn các hồ sơ học sinh đã nằm trong thùng rác.",
          HttpStatus.BAD_REQUEST
        );
      }

      // Toàn bộ 11 bảng con đều đã có ON DELETE CASCADE; auth_logs/audit_logs có ON DELETE SET NULL
      const { error: hardDeleteError } = await supabase
        .from("users")
        .delete()
        .eq("id", id)
        .eq("is_deleted", true);

      if (hardDeleteError) {
        console.error(
          "Lỗi khi xóa vĩnh viễn học sinh:",
          hardDeleteError.message
        );
        return apiError(
          "Không thể xóa vĩnh viễn hồ sơ học sinh. Vui lòng thử lại.",
          { cause: hardDeleteError }
        );
      }

      scheduleAuditLog({
        userId: session.userId,
        role: session.role,
        action: "Xóa vĩnh viễn học sinh",
        entityType: "users",
        entityId: id,
        description: `Xóa vĩnh viễn hồ sơ học sinh "${targetStudent.full_name}" khỏi hệ thống.`,
        oldValues: { full_name: targetStudent.full_name, is_deleted: true },
        req,
      });

      return apiSuccess(
        null,
        `Đã xóa vĩnh viễn hồ sơ học sinh "${targetStudent.full_name}" khỏi hệ thống!`
      );
    }

    const { error: softDeleteError } = await supabase
      .from("users")
      .update({
        is_deleted: true,
        is_active: false,
        deleted_at: new Date().toISOString(),
        deleted_by: session.userId,
        updated_at: new Date().toISOString(),
        updated_by: session.userId,
      })
      .eq("id", id);

    if (softDeleteError) {
      console.error("Lỗi khi xóa mềm học sinh:", softDeleteError.message);
      return apiError(
        "Không thể chuyển học sinh vào thùng rác. Vui lòng thử lại.",
        { cause: softDeleteError }
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Xóa mềm học sinh",
      entityType: "users",
      entityId: id,
      description: `Chuyển hồ sơ học sinh "${targetStudent.full_name}" vào thùng rác.`,
      oldValues: { full_name: targetStudent.full_name, is_deleted: false },
      newValues: { is_deleted: true, is_active: false },
      req,
    });

    return apiSuccess(
      null,
      `Đã chuyển học sinh "${targetStudent.full_name}" vào thùng rác thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại DELETE /api/teacher/students/[id]:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi xóa học sinh.", {
      cause: err,
    });
  }
}
