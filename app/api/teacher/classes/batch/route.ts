import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, PostgresErrorCode, UserRole } from "@/constants";
import { batchClassActionSchema } from "@/features/teacher/class-management/schemas/classSchemas";
import { ClassBatchAction } from "@/features/teacher/class-management/types";

const MANAGE_CLASS_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];

interface BatchClassRpcResult {
  count: number;
  affected_ids: string[];
  affected_names: string[];
  action: ClassBatchAction;
}

const AUDIT_LABELS: Record<
  ClassBatchAction,
  { action: string; buildDesc: (count: number) => string; successMsg: (count: number) => string }
> = {
  activate: {
    action: "Kích hoạt hàng loạt lớp học",
    buildDesc: (c) => `Kích hoạt hiển thị lại hàng loạt ${c} lớp học.`,
    successMsg: (c) => `Đã kích hoạt hiển thị lại ${c} lớp học!`,
  },
  deactivate: {
    action: "Tạm ẩn hàng loạt lớp học",
    buildDesc: (c) => `Tạm ẩn hàng loạt ${c} lớp học.`,
    successMsg: (c) => `Đã tạm ẩn ${c} lớp học!`,
  },
  delete_soft: {
    action: "Xóa mềm hàng loạt lớp học",
    buildDesc: (c) => `Chuyển hàng loạt ${c} lớp học vào thùng rác.`,
    successMsg: (c) => `Đã chuyển ${c} lớp học vào thùng rác!`,
  },
  restore: {
    action: "Khôi phục hàng loạt lớp học",
    buildDesc: (c) => `Khôi phục hàng loạt ${c} lớp học từ thùng rác.`,
    successMsg: (c) => `Đã khôi phục thành công ${c} lớp học!`,
  },
  delete_permanent: {
    action: "Xóa vĩnh viễn hàng loạt lớp học",
    buildDesc: (c) => `Xóa vĩnh viễn hàng loạt ${c} lớp học khỏi hệ thống.`,
    successMsg: (c) => `Đã xóa vĩnh viễn ${c} lớp học khỏi hệ thống!`,
  },
};

/**
 * POST /api/teacher/classes/batch
 * Thao tác hàng loạt atomic trên nhiều lớp học (CHỈ SUPER_TEACHER & ADMIN; restore/permanent CHỈ ADMIN)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_CLASS_ROLES,
      "Bạn không có quyền thực hiện thao tác hàng loạt trên lớp học."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, batchClassActionSchema);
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

    // Ưu tiên gọi RPC atomic
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "batch_manage_classes_action",
      {
        p_class_ids: uniqueIds,
        p_action: action,
        p_actor_id: session.userId,
        p_actor_role: session.role,
      }
    );

    let count = 0;

    if (!rpcError && rpcData) {
      const parsed = rpcData as unknown as BatchClassRpcResult;
      count = Number(parsed.count) || 0;
    } else if (rpcError && rpcError.code !== "PGRST202") {
      if (rpcError.message.includes("DUPLICATE_CLASS_NAME:")) {
        const conflictName = rpcError.message.split("DUPLICATE_CLASS_NAME:")[1]?.trim();
        return apiError(
          `Không thể khôi phục vì tên lớp "${conflictName || ""}" bị trùng với một lớp học đang hoạt động.`,
          HttpStatus.CONFLICT
        );
      }
      if (rpcError.message.includes("ADMIN_ONLY") || rpcError.message.includes("FORBIDDEN")) {
        return apiError(
          "Bạn không có quyền thực hiện thao tác hàng loạt này.",
          HttpStatus.FORBIDDEN
        );
      }
      console.error("Lỗi RPC batch_manage_classes_action:", rpcError.message);
      return apiError("Không thể thực hiện thao tác hàng loạt. Vui lòng thử lại.", {
        cause: rpcError,
      });
    } else {
      // Fallback PostgREST khi chưa chạy migration Part 2
      const nowIso = new Date().toISOString();

      if (action === "activate" || action === "deactivate" || action === "delete_soft") {
        const updatePayload =
          action === "delete_soft"
            ? {
                is_deleted: true,
                is_active: false,
                deleted_at: nowIso,
                deleted_by: session.userId,
                updated_at: nowIso,
                updated_by: session.userId,
              }
            : {
                is_active: action === "activate",
                updated_at: nowIso,
                updated_by: session.userId,
              };

        const { data: updatedList, error: updateError } = await supabase
          .from("classes")
          .update(updatePayload)
          .in("id", uniqueIds)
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
          .from("classes")
          .select("id, class_name")
          .in("id", uniqueIds)
          .eq("is_deleted", true);

        const restoreRows = toRestore ?? [];
        if (restoreRows.length > 0) {
          const { data: activeClasses } = await supabase
            .from("classes")
            .select("class_name")
            .eq("is_deleted", false);

          const activeNameSet = new Set(
            (activeClasses ?? []).map((c) => c.class_name.trim().toLowerCase())
          );
          const seenBatchNames = new Set<string>();
          for (const row of restoreRows) {
            const key = row.class_name.trim().toLowerCase();
            if (activeNameSet.has(key) || seenBatchNames.has(key)) {
              return apiError(
                `Không thể khôi phục vì tên lớp "${row.class_name}" bị trùng với lớp đang hoạt động hoặc trùng trong nhóm khôi phục.`,
                HttpStatus.CONFLICT
              );
            }
            seenBatchNames.add(key);
          }

          const { data: restoredList, error: restoreError } = await supabase
            .from("classes")
            .update({
              is_deleted: false,
              is_active: true,
              deleted_at: null,
              deleted_by: null,
              updated_at: nowIso,
              updated_by: session.userId,
            })
            .in(
              "id",
              restoreRows.map((r) => r.id)
            )
            .eq("is_deleted", true)
            .select("id");

          if (restoreError) {
            if (restoreError.code === PostgresErrorCode.UNIQUE_VIOLATION) {
              return apiError(
                "Một số lớp có tên trùng với lớp đang hoạt động nên không thể khôi phục.",
                HttpStatus.CONFLICT
              );
            }
            return apiError("Không thể khôi phục các lớp học đã chọn.", {
              cause: restoreError,
            });
          }
          count = restoredList?.length ?? 0;
        }
      } else if (action === "delete_permanent") {
        const { data: trashClasses } = await supabase
          .from("classes")
          .select("id")
          .in("id", uniqueIds)
          .eq("is_deleted", true);

        const validIds = (trashClasses ?? []).map((c) => c.id);
        if (validIds.length > 0) {
          const { error: unassignError } = await supabase
            .from("users")
            .update({
              class_id: null,
              updated_at: nowIso,
              updated_by: session.userId,
            })
            .in("class_id", validIds);

          if (unassignError) {
            return apiError("Không thể giải phóng học sinh khỏi lớp.", {
              cause: unassignError,
            });
          }

          const { error: hardDeleteError } = await supabase
            .from("classes")
            .delete()
            .in("id", validIds)
            .eq("is_deleted", true);

          if (hardDeleteError) {
            return apiError("Không thể xóa vĩnh viễn các lớp học đã chọn.", {
              cause: hardDeleteError,
            });
          }
          count = validIds.length;
        }
      }
    }

    const meta = AUDIT_LABELS[action];
    if (count > 0) {
      scheduleAuditLog({
        userId: session.userId,
        role: session.role,
        action: meta.action,
        entityType: "classes",
        description: meta.buildDesc(count),
        newValues: { action, count },
        req,
      });
    }

    return apiSuccess({ count, action }, meta.successMsg(count));
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/classes/batch:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi xử lý thao tác hàng loạt.", {
      cause: err,
    });
  }
}
