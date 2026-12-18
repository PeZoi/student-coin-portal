import { after } from "next/server";
import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, UserRole } from "@/constants";
import { assignTeachersSchema } from "@/features/teacher/class-management/schemas/classSchemas";
import { notifyTeacherClassAssigned } from "@/lib/notifications/teacherNotificationDispatcher";

const MANAGE_CLASS_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];

interface RouteParams {
  params: Promise<{ id: string }>;
}

interface AssignClassTeachersRpcResult {
  class_id: string;
  class_name: string;
  teachers: string[];
  teacher_ids: string[];
  added_ids: string[];
  removed_ids: string[];
}

/**
 * PUT /api/teacher/classes/[id]/teachers
 * Cập nhật danh sách giáo viên phụ trách cho một lớp học (Atomic RPC + thông báo cho GV mới)
 */
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    const { id: classId } = await params;
    if (!classId) {
      return apiError("Mã lớp học không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      MANAGE_CLASS_ROLES,
      "Bạn không có quyền phân công giáo viên."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, assignTeachersSchema);
    if (!validation.success) {
      return validation.response;
    }

    const uniqueTeacherIds = Array.from(new Set(validation.data.teacher_ids));

    // Ưu tiên gọi RPC atomic
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "assign_class_teachers_atomic",
      {
        p_class_id: classId,
        p_teacher_ids: uniqueTeacherIds,
        p_actor_id: session.userId,
      }
    );

    let className = "";
    let assignedTeacherNames: string[] = [];
    let finalTeacherIds: string[] = [];
    let addedIds: string[] = [];

    if (!rpcError && rpcData) {
      const parsed = rpcData as unknown as AssignClassTeachersRpcResult;
      className = parsed.class_name;
      assignedTeacherNames = Array.isArray(parsed.teachers)
        ? parsed.teachers
        : [];
      finalTeacherIds = Array.isArray(parsed.teacher_ids)
        ? parsed.teacher_ids
        : [];
      addedIds = Array.isArray(parsed.added_ids) ? parsed.added_ids : [];
    } else if (rpcError && rpcError.code !== "PGRST202") {
      if (rpcError.message.includes("CLASS_NOT_FOUND")) {
        return apiError(
          "Lớp học không tồn tại hoặc đã bị xóa.",
          HttpStatus.NOT_FOUND
        );
      }
      if (rpcError.message.includes("INVALID_TEACHER_IDS")) {
        return apiError(
          "Một hoặc nhiều giáo viên được chọn không tồn tại, sai vai trò hoặc đã bị khóa/xóa.",
          HttpStatus.BAD_REQUEST
        );
      }
      console.error("Lỗi RPC assign_class_teachers_atomic:", rpcError.message);
      return apiError("Không thể cập nhật phân công giáo viên.", {
        cause: rpcError,
      });
    } else {
      // Fallback PostgREST khi chưa chạy migration Part 2
      const { data: classRecord, error: classFindError } = await supabase
        .from("classes")
        .select("id, class_name")
        .eq("id", classId)
        .eq("is_deleted", false)
        .maybeSingle();

      if (classFindError || !classRecord) {
        return apiError(
          "Lớp học không tồn tại hoặc đã bị xóa.",
          HttpStatus.NOT_FOUND
        );
      }
      className = classRecord.class_name;

      let teachersData: { id: string; full_name: string }[] = [];
      if (uniqueTeacherIds.length > 0) {
        const { data: validTeachers, error: teacherCheckError } = await supabase
          .from("users")
          .select("id, full_name")
          .in("id", uniqueTeacherIds)
          .in("role", [UserRole.TEACHER, UserRole.SUPER_TEACHER])
          .eq("is_active", true)
          .eq("is_deleted", false)
          .order("full_name", { ascending: true });

        if (teacherCheckError) {
          return apiError("Không thể kiểm tra thông tin giáo viên.", {
            cause: teacherCheckError,
          });
        }

        if (!validTeachers || validTeachers.length !== uniqueTeacherIds.length) {
          return apiError(
            "Một hoặc nhiều giáo viên được chọn không tồn tại, sai vai trò hoặc đã bị khóa/xóa.",
            HttpStatus.BAD_REQUEST
          );
        }

        teachersData = validTeachers;
      }

      const { data: currentAssignments, error: currentFetchError } =
        await supabase
          .from("teacher_classes")
          .select("teacher_id")
          .eq("class_id", classId);

      if (currentFetchError) {
        return apiError("Không thể kiểm tra phân công hiện tại của lớp học.", {
          cause: currentFetchError,
        });
      }

      const currentSet = new Set(
        (currentAssignments ?? []).map((r) => r.teacher_id)
      );
      const nextSet = new Set(uniqueTeacherIds);
      const idsToAdd = uniqueTeacherIds.filter((tId) => !currentSet.has(tId));
      const idsToRemove = Array.from(currentSet).filter(
        (tId) => !nextSet.has(tId)
      );

      if (idsToAdd.length > 0) {
        const { error: insertError } = await supabase
          .from("teacher_classes")
          .insert(
            idsToAdd.map((teacher_id) => ({
              class_id: classId,
              teacher_id,
              created_by: session.userId,
            }))
          );
        if (insertError) {
          return apiError("Không thể lưu phân công giáo viên mới.", {
            cause: insertError,
          });
        }
      }

      if (idsToRemove.length > 0) {
        const { error: removeError } = await supabase
          .from("teacher_classes")
          .delete()
          .eq("class_id", classId)
          .in("teacher_id", idsToRemove);
        if (removeError) {
          return apiError("Đã thêm giáo viên mới nhưng chưa thể gỡ giáo viên cũ.", {
            cause: removeError,
          });
        }
      }

      assignedTeacherNames = teachersData.map((t) => t.full_name);
      finalTeacherIds = teachersData.map((t) => t.id);
      addedIds = idsToAdd;
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Phân công giáo viên cho lớp",
      entityType: "teacher_classes",
      entityId: classId,
      description: `Cập nhật giáo viên phụ trách lớp "${className}": ${assignedTeacherNames.length > 0 ? assignedTeacherNames.join(", ") : "Không có giáo viên"}.`,
      newValues: { teacher_ids: finalTeacherIds },
      req,
    });

    if (addedIds.length > 0) {
      after(async () => {
        await Promise.all(
          addedIds.map((teacherId) =>
            notifyTeacherClassAssigned({
              teacherId,
              addedClassIds: [classId],
              addedClassNames: [className],
              assignedByUserId: session.userId,
            })
          )
        );
      });
    }

    return apiSuccess(
      {
        teachers: assignedTeacherNames,
        teacher_ids: finalTeacherIds,
      },
      "Phân công giáo viên thành công!"
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại PUT /api/teacher/classes/[id]/teachers:",
      error.message
    );
    return apiError("Đã xảy ra lỗi hệ thống khi phân công giáo viên.", {
      cause: err,
    });
  }
}
