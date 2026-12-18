import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, PostgresErrorCode, UserRole } from "@/constants";
import { updateTeacherSchema } from "@/features/teacher/teacher-management/schemas/teacherSchemas";
import { escapeSqlWildcards } from "@/lib/utils";

const MANAGE_STAFF_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];
const TARGET_STAFF_ROLES = [UserRole.TEACHER, UserRole.SUPER_TEACHER];

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/teacher/teachers/[id]
 * Cập nhật thông tin hoặc trạng thái hoạt động của giáo viên
 * - CHỈ SUPER_TEACHER & ADMIN; chặn tác động lên ADMIN hoặc STUDENT
 * - Chặn tự tạm khóa tài khoản của chính mình
 * - Chỉ ADMIN mới được thay đổi vai trò (teacher <-> super_teacher)
 */
export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã giáo viên không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_STAFF_ROLES,
      "Bạn không có quyền chỉnh sửa thông tin giáo viên."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, updateTeacherSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { full_name, phone_zalo, email, role, is_active } = validation.data;

    if (id === session.userId && is_active === false) {
      return apiError(
        "Bạn không thể tự tạm khóa tài khoản của chính mình.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { data: existingUser, error: findError } = await supabase
      .from("users")
      .select("id, full_name, phone_zalo, email, role, is_active, is_deleted")
      .eq("id", id)
      .maybeSingle();

    if (findError || !existingUser || existingUser.is_deleted) {
      return apiError(
        "Không tìm thấy tài khoản giáo viên yêu cầu.",
        HttpStatus.NOT_FOUND
      );
    }

    // Chặn tuyệt đối tác động lên tài khoản ADMIN hoặc STUDENT qua API nhân sự
    if (!(TARGET_STAFF_ROLES as readonly string[]).includes(existingUser.role)) {
      return apiError(
        "Không thể chỉnh sửa tài khoản này qua trang Quản lý giáo viên.",
        HttpStatus.FORBIDDEN
      );
    }

    const trimmedPhone = phone_zalo !== undefined ? phone_zalo.trim() : undefined;
    const trimmedEmail = email !== undefined ? email.trim() : undefined;

    const needCheckPhone =
      trimmedPhone !== undefined &&
      trimmedPhone !== "" &&
      trimmedPhone !== existingUser.phone_zalo;

    const needCheckEmail =
      trimmedEmail !== undefined &&
      trimmedEmail !== "" &&
      trimmedEmail.toLowerCase() !== (existingUser.email || "").toLowerCase();

    if (needCheckPhone || needCheckEmail) {
      const [dupPhoneRes, dupEmailRes] = await Promise.all([
        needCheckPhone
          ? supabase
              .from("users")
              .select("id")
              .eq("phone_zalo", trimmedPhone!)
              .neq("id", id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        needCheckEmail
          ? supabase
              .from("users")
              .select("id")
              .ilike("email", escapeSqlWildcards(trimmedEmail!))
              .neq("id", id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (dupPhoneRes.data) {
        return apiError(
          "Số điện thoại này đã được sử dụng cho một tài khoản khác.",
          HttpStatus.CONFLICT
        );
      }
      if (dupEmailRes.data) {
        return apiError(
          "Email này đã được sử dụng cho một tài khoản khác.",
          HttpStatus.CONFLICT
        );
      }
    }

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
      updated_by: session.userId,
    };

    if (full_name !== undefined) updatePayload.full_name = full_name.trim();
    if (trimmedPhone !== undefined) {
      updatePayload.phone_zalo = trimmedPhone !== "" ? trimmedPhone : null;
    }
    if (trimmedEmail !== undefined) {
      updatePayload.email = trimmedEmail !== "" ? trimmedEmail : null;
    }

    if (role !== undefined && role !== existingUser.role) {
      if (session.role !== UserRole.ADMIN) {
        return apiError(
          "Chỉ Quản trị viên tối cao (Admin) mới có quyền thay đổi vai trò nhân sự.",
          HttpStatus.FORBIDDEN
        );
      }
      updatePayload.role = role;
    }

    if (is_active !== undefined) {
      updatePayload.is_active = is_active;
      if (is_active === true) {
        updatePayload.failed_login_attempts = 0;
        updatePayload.locked_until = null;
      }
    }

    const { data: updatedUser, error: updateError } = await supabase
      .from("users")
      .update(updatePayload)
      .eq("id", id)
      .in("role", TARGET_STAFF_ROLES)
      .select(
        "id, full_name, email, phone_zalo, role, is_active, failed_login_attempts, locked_until"
      )
      .single();

    if (updateError || !updatedUser) {
      if (updateError?.code === PostgresErrorCode.UNIQUE_VIOLATION) {
        return apiError(
          "Số điện thoại hoặc email đã được sử dụng bởi một tài khoản khác.",
          HttpStatus.CONFLICT
        );
      }
      console.error(
        "Lỗi khi cập nhật giáo viên trong Supabase:",
        updateError?.message
      );
      return apiError(
        "Không thể cập nhật thông tin giáo viên. Vui lòng thử lại.",
        { cause: updateError }
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action:
        role !== undefined && role !== existingUser.role
          ? "Cập nhật & phân quyền nhân sự"
          : "Cập nhật nhân sự",
      entityType: "users",
      entityId: id,
      description: `Cập nhật tài khoản "${updatedUser.full_name}" (Vai trò: ${updatedUser.role}, Trạng thái: ${updatedUser.is_active ? "Hoạt động" : "Tạm khóa"}).`,
      oldValues: {
        full_name: existingUser.full_name,
        phone_zalo: existingUser.phone_zalo,
        email: existingUser.email,
        role: existingUser.role,
        is_active: existingUser.is_active,
      },
      newValues: {
        full_name: updatedUser.full_name,
        phone_zalo: updatedUser.phone_zalo,
        email: updatedUser.email,
        role: updatedUser.role,
        is_active: updatedUser.is_active,
      },
      req,
    });

    return apiSuccess(updatedUser, "Cập nhật thông tin giáo viên thành công!");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PATCH /api/teacher/teachers/[id]:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi hệ thống khi cập nhật thông tin giáo viên.",
      { cause: err }
    );
  }
}

/**
 * DELETE /api/teacher/teachers/[id]
 * - permanent = false: Xóa mềm (SUPER_TEACHER & ADMIN)
 * - permanent = true: Xóa vĩnh viễn (CHỈ ADMIN, bắt lỗi FK missions.created_by trả 409)
 */
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã giáo viên không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const { searchParams } = new URL(req.url);
    const permanent = searchParams.get("permanent") === "true";

    const auth = await authorizeRequest(
      req,
      permanent ? [UserRole.ADMIN] : MANAGE_STAFF_ROLES,
      permanent
        ? "Chỉ Quản trị viên tối cao (Admin) mới có quyền xóa vĩnh viễn nhân sự."
        : "Bạn không có quyền xóa tài khoản giáo viên."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    if (id === session.userId) {
      return apiError(
        "Bạn không thể tự xóa tài khoản của chính mình.",
        HttpStatus.BAD_REQUEST
      );
    }

    const { data: targetUser, error: findError } = await supabase
      .from("users")
      .select("id, full_name, role, is_deleted")
      .eq("id", id)
      .maybeSingle();

    if (findError || !targetUser) {
      return apiError(
        "Không tìm thấy tài khoản giáo viên yêu cầu.",
        HttpStatus.NOT_FOUND
      );
    }

    if (!(TARGET_STAFF_ROLES as readonly string[]).includes(targetUser.role)) {
      return apiError(
        "Không thể xóa tài khoản này qua trang Quản lý giáo viên.",
        HttpStatus.FORBIDDEN
      );
    }

    if (permanent) {
      if (!targetUser.is_deleted) {
        return apiError(
          "Chỉ có thể xóa vĩnh viễn tài khoản đã nằm trong thùng rác.",
          HttpStatus.BAD_REQUEST
        );
      }

      const { error: rpcError } = await supabase.rpc(
        "batch_manage_teachers_action",
        {
          p_teacher_ids: [id],
          p_action: "delete_permanent",
          p_actor_id: session.userId,
          p_actor_role: session.role,
        }
      );

      if (rpcError) {
        if (rpcError.message.includes("HAS_MISSIONS:")) {
          return apiError(
            `Không thể xóa vĩnh viễn giáo viên "${targetUser.full_name}" vì đang gắn với dữ liệu bài tập đã giao. Vui lòng giữ ở Thùng rác hoặc Tạm khóa.`,
            HttpStatus.CONFLICT
          );
        }
        if (rpcError.code === "PGRST202") {
          // Fallback: kiểm tra missions.created_by trước để không làm mất teacher_classes
          const { data: existingMission } = await supabase
            .from("missions")
            .select("id")
            .eq("created_by", id)
            .limit(1)
            .maybeSingle();

          if (existingMission) {
            return apiError(
              `Không thể xóa vĩnh viễn giáo viên "${targetUser.full_name}" vì đang gắn với dữ liệu bài tập đã giao. Vui lòng giữ ở Thùng rác hoặc Tạm khóa.`,
              HttpStatus.CONFLICT
            );
          }

          await supabase
            .from("teacher_classes")
            .update({ created_by: null })
            .eq("created_by", id);

          const { error: delUserError } = await supabase
            .from("users")
            .delete()
            .eq("id", id)
            .in("role", TARGET_STAFF_ROLES)
            .eq("is_deleted", true);

          if (delUserError) {
            if (delUserError.code === PostgresErrorCode.FOREIGN_KEY_VIOLATION) {
              return apiError(
                `Không thể xóa vĩnh viễn giáo viên "${targetUser.full_name}" vì còn dữ liệu liên kết trong hệ thống.`,
                HttpStatus.CONFLICT
              );
            }
            return apiError("Không thể xóa vĩnh viễn tài khoản giáo viên.", {
              cause: delUserError,
            });
          }
        } else {
          return apiError("Không thể xóa vĩnh viễn tài khoản giáo viên.", {
            cause: rpcError,
          });
        }
      }

      scheduleAuditLog({
        userId: session.userId,
        role: session.role,
        action: "Xóa vĩnh viễn nhân sự",
        entityType: "users",
        entityId: id,
        description: `Xóa vĩnh viễn tài khoản "${targetUser.full_name}" khỏi hệ thống.`,
        oldValues: { full_name: targetUser.full_name, role: targetUser.role },
        req,
      });

      return apiSuccess(
        null,
        `Đã xóa vĩnh viễn tài khoản "${targetUser.full_name}" khỏi hệ thống!`
      );
    }

    // Xóa mềm
    if (targetUser.is_deleted) {
      return apiError(
        "Tài khoản này đã nằm trong thùng rác.",
        HttpStatus.BAD_REQUEST
      );
    }

    const nowIso = new Date().toISOString();
    const { error: softDeleteError } = await supabase
      .from("users")
      .update({
        is_deleted: true,
        is_active: false,
        deleted_at: nowIso,
        deleted_by: session.userId,
        updated_at: nowIso,
        updated_by: session.userId,
      })
      .eq("id", id)
      .in("role", TARGET_STAFF_ROLES)
      .eq("is_deleted", false);

    if (softDeleteError) {
      return apiError("Không thể chuyển tài khoản vào thùng rác.", {
        cause: softDeleteError,
      });
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Xóa mềm nhân sự",
      entityType: "users",
      entityId: id,
      description: `Chuyển tài khoản nhân sự "${targetUser.full_name}" vào thùng rác.`,
      oldValues: { is_deleted: false },
      newValues: { is_deleted: true, is_active: false },
      req,
    });

    return apiSuccess(
      null,
      `Đã chuyển tài khoản "${targetUser.full_name}" vào thùng rác!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại DELETE /api/teacher/teachers/[id]:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi xóa tài khoản giáo viên.", {
      cause: err,
    });
  }
}
