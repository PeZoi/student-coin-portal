import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, PostgresErrorCode, UserRole } from "@/constants";
import { updateClassSchema } from "@/features/teacher/class-management/schemas/classSchemas";
import { escapeSqlWildcards } from "@/lib/utils";

const MANAGE_CLASS_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/teacher/classes/[id]
 * Cập nhật tên lớp học hoặc trạng thái hoạt động (hoạt động / tạm ẩn)
 */
export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã lớp học không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_CLASS_ROLES,
      "Bạn không có quyền chỉnh sửa lớp học."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, updateClassSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { class_name, is_active } = validation.data;

    const { data: existingClass, error: findError } = await supabase
      .from("classes")
      .select("id, class_name, is_active")
      .eq("id", id)
      .eq("is_deleted", false)
      .maybeSingle();

    if (findError || !existingClass) {
      return apiError(
        "Không tìm thấy lớp học yêu cầu hoặc lớp đã bị xóa.",
        HttpStatus.NOT_FOUND
      );
    }

    if (
      class_name &&
      class_name.trim().toLowerCase() !== existingClass.class_name.toLowerCase()
    ) {
      const { data: duplicate } = await supabase
        .from("classes")
        .select("id")
        .ilike("class_name", escapeSqlWildcards(class_name.trim()))
        .neq("id", id)
        .eq("is_deleted", false)
        .maybeSingle();

      if (duplicate) {
        return apiError(
          "Tên lớp học này đã được sử dụng bởi lớp khác.",
          HttpStatus.CONFLICT
        );
      }
    }

    const updatePayload: {
      class_name?: string;
      is_active?: boolean;
      updated_at: string;
      updated_by: string;
    } = {
      updated_at: new Date().toISOString(),
      updated_by: session.userId,
    };

    if (class_name !== undefined) updatePayload.class_name = class_name.trim();
    if (is_active !== undefined) updatePayload.is_active = is_active;

    const { data: updatedClass, error: updateError } = await supabase
      .from("classes")
      .update(updatePayload)
      .eq("id", id)
      .select("id, class_name, is_active")
      .single();

    if (updateError || !updatedClass) {
      if (updateError?.code === PostgresErrorCode.UNIQUE_VIOLATION) {
        return apiError(
          "Tên lớp học này đã được sử dụng bởi lớp khác.",
          HttpStatus.CONFLICT
        );
      }
      console.error(
        "Lỗi khi cập nhật lớp học tại Supabase:",
        updateError?.message
      );
      return apiError(
        "Không thể cập nhật thông tin lớp học. Vui lòng thử lại sau.",
        { cause: updateError }
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Cập nhật lớp học",
      entityType: "classes",
      entityId: id,
      description: `Cập nhật lớp học "${updatedClass.class_name}" (Trạng thái: ${updatedClass.is_active ? "Hoạt động" : "Tạm ẩn"}).`,
      oldValues: {
        class_name: existingClass.class_name,
        is_active: existingClass.is_active,
      },
      newValues: {
        class_name: updatedClass.class_name,
        is_active: updatedClass.is_active,
      },
      req,
    });

    return apiSuccess(updatedClass, "Cập nhật thông tin lớp học thành công!");
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PATCH /api/teacher/classes/[id]:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi cập nhật lớp học.", {
      cause: err,
    });
  }
}

/**
 * DELETE /api/teacher/classes/[id]
 * - Mặc định: Xóa mềm (chuyển vào thùng rác) — SUPER_TEACHER & ADMIN
 * - Kèm ?permanent=true: Xóa vĩnh viễn lớp đã nằm trong thùng rác — CHỈ ADMIN
 */
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã lớp học không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const { searchParams } = new URL(req.url);
    const isPermanent = searchParams.get("permanent") === "true";

    const auth = await authorizeRequest(
      req,
      isPermanent ? [UserRole.ADMIN] : MANAGE_CLASS_ROLES,
      isPermanent
        ? "Chỉ Quản trị viên tối cao (Admin) mới có quyền xóa vĩnh viễn lớp học."
        : "Chỉ Tổ trưởng chuyên môn hoặc Quản trị viên mới có quyền xóa lớp học."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const { data: targetClass, error: classFindError } = await supabase
      .from("classes")
      .select("id, class_name, is_deleted")
      .eq("id", id)
      .maybeSingle();

    if (classFindError || !targetClass) {
      return apiError("Không tìm thấy lớp học yêu cầu.", HttpStatus.NOT_FOUND);
    }

    if (isPermanent) {
      if (!targetClass.is_deleted) {
        return apiError(
          "Chỉ có thể xóa vĩnh viễn các lớp học đã nằm trong thùng rác.",
          HttpStatus.BAD_REQUEST
        );
      }

      // Ưu tiên gọi RPC atomic (nếu chưa chạy migration Part 2 thì fallback an toàn)
      const { error: rpcError } = await supabase.rpc(
        "batch_manage_classes_action",
        {
          p_class_ids: [id],
          p_action: "delete_permanent",
          p_actor_id: session.userId,
          p_actor_role: session.role,
        }
      );

      if (rpcError) {
        if (rpcError.code === "PGRST202") {
          // Fallback an toàn: gỡ class_id khỏi mọi user (kể cả học sinh đã xóa mềm), rồi xóa lớp (các bảng con ON DELETE CASCADE)
          const { error: unassignError } = await supabase
            .from("users")
            .update({
              class_id: null,
              updated_at: new Date().toISOString(),
              updated_by: session.userId,
            })
            .eq("class_id", id);

          if (unassignError) {
            return apiError(
              "Không thể giải phóng học sinh khỏi lớp. Thao tác đã bị hủy để bảo vệ dữ liệu.",
              { cause: unassignError }
            );
          }

          const { error: hardDeleteError } = await supabase
            .from("classes")
            .delete()
            .eq("id", id)
            .eq("is_deleted", true);

          if (hardDeleteError) {
            return apiError(
              "Không thể xóa vĩnh viễn lớp học. Vui lòng thử lại sau.",
              { cause: hardDeleteError }
            );
          }
        } else {
          console.error(
            "Lỗi RPC xóa vĩnh viễn lớp học:",
            rpcError.message
          );
          return apiError(
            "Không thể xóa vĩnh viễn lớp học. Vui lòng thử lại sau.",
            { cause: rpcError }
          );
        }
      }

      scheduleAuditLog({
        userId: session.userId,
        role: session.role,
        action: "Xóa vĩnh viễn lớp học",
        entityType: "classes",
        entityId: id,
        description: `Xóa vĩnh viễn lớp học "${targetClass.class_name}" khỏi hệ thống.`,
        oldValues: { class_name: targetClass.class_name },
        req,
      });

      return apiSuccess(
        null,
        `Đã xóa vĩnh viễn lớp học "${targetClass.class_name}" khỏi hệ thống!`
      );
    }

    // Xóa mềm: chặn gọi lặp lại trên lớp đã nằm trong thùng rác
    if (targetClass.is_deleted) {
      return apiError(
        "Lớp học này đã nằm trong thùng rác.",
        HttpStatus.BAD_REQUEST
      );
    }

    const nowIso = new Date().toISOString();
    const { error: deleteError } = await supabase
      .from("classes")
      .update({
        is_deleted: true,
        is_active: false,
        deleted_at: nowIso,
        deleted_by: session.userId,
        updated_at: nowIso,
        updated_by: session.userId,
      })
      .eq("id", id)
      .eq("is_deleted", false);

    if (deleteError) {
      console.error(
        "Lỗi khi chuyển lớp học vào thùng rác:",
        deleteError.message
      );
      return apiError("Không thể xóa lớp học. Vui lòng thử lại sau.", {
        cause: deleteError,
      });
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Xóa mềm lớp học",
      entityType: "classes",
      entityId: id,
      description: `Chuyển lớp học "${targetClass.class_name}" vào thùng rác.`,
      oldValues: { is_deleted: false },
      newValues: { is_deleted: true, is_active: false },
      req,
    });

    return apiSuccess(
      null,
      `Đã chuyển lớp học "${targetClass.class_name}" vào thùng rác!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại DELETE /api/teacher/classes/[id]:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi xóa lớp học.", { cause: err });
  }
}
