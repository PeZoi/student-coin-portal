import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, PostgresErrorCode, UserRole } from "@/constants";
import { teacherBatchActionSchema } from "@/features/teacher/teacher-management/schemas/teacherSchemas";
import { TeacherBatchAction } from "@/features/teacher/teacher-management/types";

const MANAGE_STAFF_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];
const TARGET_STAFF_ROLES = [UserRole.TEACHER, UserRole.SUPER_TEACHER];

interface BatchTeacherRpcResult {
  count: number;
  affected_ids: string[];
  affected_names: string[];
  action: TeacherBatchAction;
}

const AUDIT_LABELS: Record<
  TeacherBatchAction,
  {
    action: string;
    buildDesc: (c: number) => string;
    successMsg: (c: number) => string;
  }
> = {
  activate: {
    action: "Kích hoạt hàng loạt nhân sự",
    buildDesc: (c) => `Kích hoạt lại hàng loạt ${c} tài khoản nhân sự.`,
    successMsg: (c) => `Đã kích hoạt lại ${c} tài khoản giáo viên!`,
  },
  deactivate: {
    action: "Tạm khóa hàng loạt nhân sự",
    buildDesc: (c) => `Tạm khóa hàng loạt ${c} tài khoản nhân sự.`,
    successMsg: (c) => `Đã tạm khóa ${c} tài khoản giáo viên!`,
  },
  unlock_login: {
    action: "Mở khóa đăng nhập hàng loạt nhân sự",
    buildDesc: (c) => `Mở khóa đăng nhập hàng loạt ${c} tài khoản nhân sự.`,
    successMsg: (c) => `Đã mở khóa đăng nhập cho ${c} tài khoản giáo viên!`,
  },
  delete_soft: {
    action: "Xóa mềm hàng loạt nhân sự",
    buildDesc: (c) => `Chuyển hàng loạt ${c} tài khoản nhân sự vào thùng rác.`,
    successMsg: (c) => `Đã chuyển ${c} tài khoản giáo viên vào thùng rác!`,
  },
  restore: {
    action: "Khôi phục hàng loạt nhân sự",
    buildDesc: (c) => `Khôi phục hàng loạt ${c} tài khoản nhân sự từ thùng rác.`,
    successMsg: (c) => `Đã khôi phục thành công ${c} tài khoản giáo viên!`,
  },
  delete_permanent: {
    action: "Xóa vĩnh viễn hàng loạt nhân sự",
    buildDesc: (c) => `Xóa vĩnh viễn hàng loạt ${c} tài khoản nhân sự.`,
    successMsg: (c) => `Đã xóa vĩnh viễn ${c} tài khoản giáo viên khỏi hệ thống!`,
  },
};

/**
 * POST /api/teacher/teachers/batch
 * Thao tác hàng loạt atomic trên nhiều nhân sự (CHỈ SUPER_TEACHER & ADMIN; restore/permanent CHỈ ADMIN)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_STAFF_ROLES,
      "Bạn không có quyền thực hiện thao tác hàng loạt trên nhân sự."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, teacherBatchActionSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { ids, action } = validation.data;
    const uniqueIds = Array.from(new Set(ids));

    if (
      (action === "restore" || action === "delete_permanent") &&
      session.role !== UserRole.ADMIN
    ) {
      return apiError(
        "Chỉ Quản trị viên tối cao (Admin) mới có quyền thực hiện thao tác này.",
        HttpStatus.FORBIDDEN
      );
    }

    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "batch_manage_teachers_action",
      {
        p_teacher_ids: uniqueIds,
        p_action: action,
        p_actor_id: session.userId,
        p_actor_role: session.role,
      }
    );

    let count = 0;

    if (!rpcError && rpcData) {
      const parsed = rpcData as unknown as BatchTeacherRpcResult;
      count = Number(parsed.count) || 0;
    } else if (rpcError && rpcError.code !== "PGRST202") {
      if (rpcError.message.includes("DUPLICATE_CONFLICT:")) {
        const info = rpcError.message.split("DUPLICATE_CONFLICT:")[1]?.trim();
        return apiError(
          `Không thể khôi phục vì tài khoản "${info || ""}" bị trùng tên đăng nhập, SĐT hoặc email với tài khoản đang hoạt động.`,
          HttpStatus.CONFLICT
        );
      }
      if (rpcError.message.includes("HAS_MISSIONS:")) {
        const name = rpcError.message.split("HAS_MISSIONS:")[1]?.trim();
        return apiError(
          `Không thể xóa vĩnh viễn "${name || ""}" vì đang gắn với dữ liệu bài tập đã giao. Vui lòng giữ ở Thùng rác.`,
          HttpStatus.CONFLICT
        );
      }
      if (
        rpcError.message.includes("ADMIN_ONLY") ||
        rpcError.message.includes("FORBIDDEN")
      ) {
        return apiError(
          "Bạn không có quyền thực hiện thao tác hàng loạt này.",
          HttpStatus.FORBIDDEN
        );
      }
      console.error("Lỗi RPC batch_manage_teachers_action:", rpcError.message);
      return apiError("Không thể thực hiện thao tác hàng loạt.", {
        cause: rpcError,
      });
    } else {
      // Fallback PostgREST khi chưa chạy migration Part 2
      const nowIso = new Date().toISOString();
      const filteredIds =
        action === "deactivate" ||
        action === "delete_soft" ||
        action === "delete_permanent"
          ? uniqueIds.filter((id) => id !== session.userId)
          : uniqueIds;

      if (filteredIds.length > 0) {
        if (
          action === "activate" ||
          action === "deactivate" ||
          action === "delete_soft" ||
          action === "unlock_login"
        ) {
          const payload =
            action === "activate"
              ? {
                  is_active: true,
                  failed_login_attempts: 0,
                  locked_until: null,
                  updated_at: nowIso,
                  updated_by: session.userId,
                }
              : action === "deactivate"
              ? {
                  is_active: false,
                  updated_at: nowIso,
                  updated_by: session.userId,
                }
              : action === "unlock_login"
              ? {
                  failed_login_attempts: 0,
                  locked_until: null,
                  updated_at: nowIso,
                  updated_by: session.userId,
                }
              : {
                  is_deleted: true,
                  is_active: false,
                  deleted_at: nowIso,
                  deleted_by: session.userId,
                  updated_at: nowIso,
                  updated_by: session.userId,
                };

          const { data: updatedList, error: updateError } = await supabase
            .from("users")
            .update(payload)
            .in("id", filteredIds)
            .in("role", TARGET_STAFF_ROLES)
            .eq("is_deleted", false)
            .select("id");

          if (updateError) {
            return apiError("Không thể thực hiện thao tác hàng loạt.", {
              cause: updateError,
            });
          }
          count = updatedList?.length ?? 0;
        } else if (action === "restore") {
          const { data: toRestore } = await supabase
            .from("users")
            .select("id, full_name, username, phone_zalo, email")
            .in("id", filteredIds)
            .in("role", TARGET_STAFF_ROLES)
            .eq("is_deleted", true);

          const rows = toRestore ?? [];
          if (rows.length > 0) {
            const { data: activeUsers } = await supabase
              .from("users")
              .select("username, phone_zalo, email")
              .eq("is_deleted", false);

            const activeUsernames = new Set(
              (activeUsers ?? [])
                .map((u) => u.username?.toLowerCase())
                .filter(Boolean)
            );
            const activePhones = new Set(
              (activeUsers ?? []).map((u) => u.phone_zalo).filter(Boolean)
            );
            const activeEmails = new Set(
              (activeUsers ?? [])
                .map((u) => u.email?.toLowerCase())
                .filter(Boolean)
            );

            for (const row of rows) {
              if (
                (row.username &&
                  activeUsernames.has(row.username.toLowerCase())) ||
                (row.phone_zalo && activePhones.has(row.phone_zalo)) ||
                (row.email && activeEmails.has(row.email.toLowerCase()))
              ) {
                return apiError(
                  `Không thể khôi phục "${row.full_name}" vì trùng tên đăng nhập, SĐT hoặc email với tài khoản đang hoạt động.`,
                  HttpStatus.CONFLICT
                );
              }
            }

            const { data: restoredList, error: restoreError } = await supabase
              .from("users")
              .update({
                is_deleted: false,
                is_active: true,
                failed_login_attempts: 0,
                locked_until: null,
                deleted_at: null,
                deleted_by: null,
                updated_at: nowIso,
                updated_by: session.userId,
              })
              .in(
                "id",
                rows.map((r) => r.id)
              )
              .in("role", TARGET_STAFF_ROLES)
              .eq("is_deleted", true)
              .select("id");

            if (restoreError) {
              if (restoreError.code === PostgresErrorCode.UNIQUE_VIOLATION) {
                return apiError(
                  "Một số tài khoản bị trùng thông tin với tài khoản đang hoạt động.",
                  HttpStatus.CONFLICT
                );
              }
              return apiError("Không thể khôi phục các tài khoản đã chọn.", {
                cause: restoreError,
              });
            }
            count = restoredList?.length ?? 0;
          }
        } else if (action === "delete_permanent") {
          const { data: trashUsers } = await supabase
            .from("users")
            .select("id, full_name")
            .in("id", filteredIds)
            .in("role", TARGET_STAFF_ROLES)
            .eq("is_deleted", true);

          const validUsers = trashUsers ?? [];
          const validIds = validUsers.map((u) => u.id);

          if (validIds.length > 0) {
            const { data: blockingMissions } = await supabase
              .from("missions")
              .select("created_by")
              .in("created_by", validIds)
              .limit(1);

            if (blockingMissions && blockingMissions.length > 0) {
              const blocker = validUsers.find(
                (u) => u.id === blockingMissions[0].created_by
              );
              return apiError(
                `Không thể xóa vĩnh viễn "${blocker?.full_name || "giáo viên"}" vì đang gắn với dữ liệu bài tập đã giao.`,
                HttpStatus.CONFLICT
              );
            }

            await supabase
              .from("teacher_classes")
              .update({ created_by: null })
              .in("created_by", validIds);

            const { error: deleteError } = await supabase
              .from("users")
              .delete()
              .in("id", validIds)
              .in("role", TARGET_STAFF_ROLES)
              .eq("is_deleted", true);

            if (deleteError) {
              if (deleteError.code === PostgresErrorCode.FOREIGN_KEY_VIOLATION) {
                return apiError(
                  "Không thể xóa vĩnh viễn vì còn dữ liệu liên kết trong hệ thống.",
                  HttpStatus.CONFLICT
                );
              }
              return apiError("Không thể xóa vĩnh viễn các tài khoản đã chọn.", {
                cause: deleteError,
              });
            }
            count = validIds.length;
          }
        }
      }
    }

    const meta = AUDIT_LABELS[action];
    if (count > 0) {
      scheduleAuditLog({
        userId: session.userId,
        role: session.role,
        action: meta.action,
        entityType: "users",
        description: meta.buildDesc(count),
        newValues: { action, count },
        req,
      });
    }

    return apiSuccess({ count, action }, meta.successMsg(count));
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/teachers/batch:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi xử lý thao tác hàng loạt.", {
      cause: err,
    });
  }
}
