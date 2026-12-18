import { after } from "next/server";
import { supabase } from "@/lib/supabase/db";
import { notifyTeacherClassAssigned } from "@/lib/notifications/teacherNotificationDispatcher";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { assignTeacherClassesSchema } from "@/features/teacher/teacher-management/schemas/teacherSchemas";
import { TeacherAssignedClassMeta } from "@/features/teacher/teacher-management/types";

const MANAGE_STAFF_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];
const TARGET_STAFF_ROLES = [UserRole.TEACHER, UserRole.SUPER_TEACHER];

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface AssignTeacherClassesRpcResult {
  teacher_id: string;
  teacher_name: string;
  assigned_classes: string[];
  assigned_class_ids: string[];
  assigned_class_items: TeacherAssignedClassMeta[];
  added_class_ids: string[];
  added_class_names: string[];
  removed_class_ids: string[];
}

/**
 * PUT /api/teacher/teachers/[id]/classes
 * Cập nhật danh sách lớp phụ trách cho giáo viên (CHỈ SUPER_TEACHER & ADMIN)
 * - Cho phép giữ lại lớp tạm ngưng mà giáo viên đang giữ (chỉ bắt buộc lớp mới thêm phải đang hoạt động)
 */
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    const { id: teacherId } = await params;
    if (!teacherId) {
      return apiError("Mã giáo viên không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_STAFF_ROLES,
      "Bạn không có quyền phân công lớp cho giáo viên."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(
      req,
      assignTeacherClassesSchema
    );
    if (!validation.success) {
      return validation.response;
    }

    const uniqueClassIds = Array.from(new Set(validation.data.class_ids));

    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "assign_teacher_classes_atomic",
      {
        p_teacher_id: teacherId,
        p_class_ids: uniqueClassIds,
        p_actor_id: session.userId,
      }
    );

    let teacherName = "";
    let assignedClassNames: string[] = [];
    let assignedClassIds: string[] = [];
    let assignedClassItems: TeacherAssignedClassMeta[] = [];
    let addedClassIds: string[] = [];
    let addedClassNames: string[] = [];

    if (!rpcError && rpcData) {
      const parsed = rpcData as unknown as AssignTeacherClassesRpcResult;
      teacherName = parsed.teacher_name;
      assignedClassNames = Array.isArray(parsed.assigned_classes)
        ? parsed.assigned_classes
        : [];
      assignedClassIds = Array.isArray(parsed.assigned_class_ids)
        ? parsed.assigned_class_ids
        : [];
      assignedClassItems = Array.isArray(parsed.assigned_class_items)
        ? parsed.assigned_class_items
        : [];
      addedClassIds = Array.isArray(parsed.added_class_ids)
        ? parsed.added_class_ids
        : [];
      addedClassNames = Array.isArray(parsed.added_class_names)
        ? parsed.added_class_names
        : [];
    } else if (rpcError && rpcError.code !== "PGRST202") {
      if (rpcError.message.includes("TEACHER_NOT_FOUND")) {
        return apiError(
          "Tài khoản giáo viên không tồn tại hoặc đã bị xóa.",
          HttpStatus.NOT_FOUND
        );
      }
      if (rpcError.message.includes("INVALID_CLASS_IDS")) {
        return apiError(
          "Một hoặc nhiều lớp học mới chọn không tồn tại, đã bị xóa hoặc đang tạm ngưng hoạt động.",
          HttpStatus.BAD_REQUEST
        );
      }
      console.error("Lỗi RPC assign_teacher_classes_atomic:", rpcError.message);
      return apiError("Không thể cập nhật phân công lớp học.", {
        cause: rpcError,
      });
    } else {
      // Fallback PostgREST khi chưa chạy migration Part 2
      const { data: teacherRecord, error: teacherFindError } = await supabase
        .from("users")
        .select("id, full_name, role, is_deleted")
        .eq("id", teacherId)
        .in("role", TARGET_STAFF_ROLES)
        .eq("is_deleted", false)
        .maybeSingle();

      if (teacherFindError || !teacherRecord) {
        return apiError(
          "Tài khoản giáo viên không tồn tại hoặc đã bị xóa.",
          HttpStatus.NOT_FOUND
        );
      }
      teacherName = teacherRecord.full_name;

      const { data: currentAssignments, error: currentFetchError } =
        await supabase
          .from("teacher_classes")
          .select("class_id")
          .eq("teacher_id", teacherId);

      if (currentFetchError) {
        return apiError(
          "Không thể kiểm tra phân công lớp hiện tại của giáo viên.",
          { cause: currentFetchError }
        );
      }

      const currentSet = new Set(
        (currentAssignments ?? []).map((r) => r.class_id)
      );
      const nextSet = new Set(uniqueClassIds);
      const idsToAdd = uniqueClassIds.filter((cId) => !currentSet.has(cId));
      const idsToRemove = Array.from(currentSet).filter(
        (cId) => !nextSet.has(cId)
      );

      let classesData: { id: string; class_name: string; is_active: boolean }[] =
        [];
      if (uniqueClassIds.length > 0) {
        const { data: validClasses, error: classCheckError } = await supabase
          .from("classes")
          .select("id, class_name, is_active")
          .in("id", uniqueClassIds)
          .eq("is_deleted", false)
          .order("class_name", { ascending: true });

        if (classCheckError) {
          return apiError("Không thể kiểm tra thông tin lớp học.", {
            cause: classCheckError,
          });
        }

        const addSet = new Set(idsToAdd);
        const validById = new Map((validClasses ?? []).map((c) => [c.id, c]));

        for (const cId of uniqueClassIds) {
          const cls = validById.get(cId);
          if (!cls || (addSet.has(cId) && !cls.is_active)) {
            return apiError(
              "Một hoặc nhiều lớp học mới chọn không tồn tại, đã bị xóa hoặc đang tạm ngưng hoạt động.",
              HttpStatus.BAD_REQUEST
            );
          }
        }
        classesData = validClasses ?? [];
      }

      if (idsToAdd.length > 0) {
        const { error: insertError } = await supabase
          .from("teacher_classes")
          .insert(
            idsToAdd.map((cId) => ({
              teacher_id: teacherId,
              class_id: cId,
              created_by: session.userId,
            }))
          );
        if (insertError) {
          return apiError("Không thể lưu phân công lớp học mới.", {
            cause: insertError,
          });
        }
      }

      if (idsToRemove.length > 0) {
        const { error: removeError } = await supabase
          .from("teacher_classes")
          .delete()
          .eq("teacher_id", teacherId)
          .in("class_id", idsToRemove);
        if (removeError) {
          return apiError(
            "Đã thêm lớp mới nhưng chưa thể gỡ lớp cũ. Vui lòng thử lại.",
            { cause: removeError }
          );
        }
      }

      const addSet = new Set(idsToAdd);
      assignedClassNames = classesData.map((c) => c.class_name);
      assignedClassIds = classesData.map((c) => c.id);
      assignedClassItems = classesData.map((c) => ({
        id: c.id,
        class_name: c.class_name,
        is_active: Boolean(c.is_active),
      }));
      addedClassIds = idsToAdd;
      addedClassNames = classesData
        .filter((c) => addSet.has(c.id))
        .map((c) => c.class_name);
    }

    if (addedClassIds.length > 0) {
      after(async () => {
        await notifyTeacherClassAssigned({
          teacherId,
          addedClassIds,
          addedClassNames,
          assignedByUserId: session.userId,
        });
      });
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Phân công lớp cho giáo viên",
      entityType: "teacher_classes",
      entityId: teacherId,
      description: `Cập nhật lớp phụ trách cho "${teacherName}": ${assignedClassNames.length > 0 ? assignedClassNames.join(", ") : "Chưa phân công lớp"}.`,
      newValues: { class_ids: assignedClassIds },
      req,
    });

    return apiSuccess(
      {
        assigned_classes: assignedClassNames,
        assigned_class_ids: assignedClassIds,
        assigned_class_items: assignedClassItems,
      },
      `Phân công lớp học cho giáo viên "${teacherName}" thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PUT /api/teacher/teachers/[id]/classes:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi phân công lớp học.", {
      cause: err,
    });
  }
}
