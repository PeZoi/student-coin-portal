import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, PostgresErrorCode, UserRole } from "@/constants";
import { createClassSchema } from "@/features/teacher/class-management/schemas/classSchemas";
import { getTeacherClassesServer } from "@/features/teacher/class-management/services/classServerService";
import { formatDate } from "@/lib/date";
import { escapeSqlWildcards } from "@/lib/utils";

const MANAGE_CLASS_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];

/**
 * GET /api/teacher/classes
 * Lấy danh sách toàn bộ lớp học kèm số lượng học sinh và giáo viên phụ trách
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_CLASS_ROLES,
      "Bạn không có quyền truy cập dữ liệu quản lý lớp học."
    );
    if (!auth.success) {
      return auth.response;
    }

    const formattedClasses = await getTeacherClassesServer(auth.session);
    const res = apiSuccess(formattedClasses);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET /api/teacher/classes:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi tải danh sách lớp học.", {
      cause: err,
    });
  }
}

/**
 * POST /api/teacher/classes
 * Tạo lớp học mới trong hệ thống
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_CLASS_ROLES,
      "Bạn không có quyền tạo lớp học mới."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, createClassSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { class_name, is_active } = validation.data;
    const trimmedName = class_name.trim();

    const { data: existingClass } = await supabase
      .from("classes")
      .select("id")
      .ilike("class_name", escapeSqlWildcards(trimmedName))
      .eq("is_deleted", false)
      .maybeSingle();

    if (existingClass) {
      return apiError(
        "Tên lớp học này đã tồn tại trong hệ thống. Vui lòng chọn tên khác.",
        HttpStatus.CONFLICT
      );
    }

    const { data: createdClass, error: insertError } = await supabase
      .from("classes")
      .insert({
        class_name: trimmedName,
        is_active,
        is_deleted: false,
        created_by: session.userId,
        updated_by: session.userId,
      })
      .select("id, class_name, is_active, created_at")
      .single();

    if (insertError || !createdClass) {
      if (insertError?.code === PostgresErrorCode.UNIQUE_VIOLATION) {
        return apiError(
          "Tên lớp học này đã tồn tại trong hệ thống. Vui lòng chọn tên khác.",
          HttpStatus.CONFLICT
        );
      }
      console.error("Lỗi khi thêm lớp học vào Supabase:", insertError?.message);
      return apiError("Không thể tạo lớp học. Vui lòng thử lại sau.", {
        cause: insertError,
      });
    }

    const responseItem = {
      id: createdClass.id,
      class_name: createdClass.class_name,
      is_active: createdClass.is_active,
      is_deleted: false,
      student_count: 0,
      total_coins: 0,
      teachers: [],
      teacher_ids: [],
      created_at: formatDate(createdClass.created_at, "dd/MM/yyyy", ""),
      created_at_iso: createdClass.created_at,
    };

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Tạo lớp học",
      entityType: "classes",
      entityId: createdClass.id,
      description: `Tạo lớp học mới "${createdClass.class_name}".`,
      newValues: {
        class_name: createdClass.class_name,
        is_active: createdClass.is_active,
      },
      req,
    });

    return apiSuccess(
      responseItem,
      "Tạo lớp học mới thành công!",
      HttpStatus.CREATED
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại POST /api/teacher/classes:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi tạo lớp học.", { cause: err });
  }
}
