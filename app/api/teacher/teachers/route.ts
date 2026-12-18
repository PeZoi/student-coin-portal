import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, PostgresErrorCode, UserRole } from "@/constants";
import { getAvailableTeachersServer } from "@/features/teacher/class-management/services/classServerService";
import { getManageTeachersServer } from "@/features/teacher/teacher-management/services/teacherStaffServerService";
import { createTeacherSchema } from "@/features/teacher/teacher-management/schemas/teacherSchemas";
import { AvailableTeacherItem } from "@/features/teacher/class-management/types";
import {
  TeacherStaffItem,
  ManageableStaffRole,
} from "@/features/teacher/teacher-management/types";
import { formatDate } from "@/lib/date";
import { escapeSqlWildcards } from "@/lib/utils";

const MANAGE_STAFF_ROLES = [UserRole.SUPER_TEACHER, UserRole.ADMIN];

export type { AvailableTeacherItem };

/**
 * GET /api/teacher/teachers
 * - CHỈ dành cho SUPER_TEACHER và ADMIN
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_STAFF_ROLES,
      "Bạn không có quyền truy cập danh sách giáo viên."
    );
    if (!auth.success) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope");

    const res =
      scope === "manage"
        ? apiSuccess<TeacherStaffItem[]>(
            await getManageTeachersServer(auth.session)
          )
        : apiSuccess<AvailableTeacherItem[]>(
            await getAvailableTeachersServer(auth.session)
          );
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET /api/teacher/teachers:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi tải danh sách giáo viên.", {
      cause: err,
    });
  }
}

/**
 * POST /api/teacher/teachers
 * Tạo tài khoản giáo viên mới (CHỈ SUPER_TEACHER & ADMIN; chỉ ADMIN mới tạo được super_teacher)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      MANAGE_STAFF_ROLES,
      "Bạn không có quyền tạo tài khoản giáo viên mới."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, createTeacherSchema);
    if (!validation.success) {
      return validation.response;
    }

    const { full_name, username, password, phone_zalo, email, role } =
      validation.data;

    const targetRole: ManageableStaffRole =
      role === UserRole.SUPER_TEACHER ? "super_teacher" : "teacher";

    if (
      targetRole === UserRole.SUPER_TEACHER &&
      session.role !== UserRole.ADMIN
    ) {
      return apiError(
        "Chỉ Quản trị viên tối cao (Admin) mới có quyền tạo tài khoản Tổ trưởng chuyên môn.",
        HttpStatus.FORBIDDEN
      );
    }

    const trimmedUsername = username.trim();
    const trimmedPhone = phone_zalo?.trim() || "";
    const trimmedEmail = email?.trim() || "";

    // Kiểm tra trùng username, SĐT, email song song (1 round-trip thay vì 3 tuần tự)
    const [existingUserRes, existingPhoneRes, existingEmailRes] =
      await Promise.all([
        supabase
          .from("users")
          .select("id")
          .ilike("username", escapeSqlWildcards(trimmedUsername))
          .maybeSingle(),
        trimmedPhone
          ? supabase
              .from("users")
              .select("id")
              .eq("phone_zalo", trimmedPhone)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        trimmedEmail
          ? supabase
              .from("users")
              .select("id")
              .ilike("email", escapeSqlWildcards(trimmedEmail))
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

    if (existingUserRes.data) {
      return apiError(
        `Tên đăng nhập "@${trimmedUsername}" đã tồn tại. Vui lòng chọn tên đăng nhập khác.`,
        HttpStatus.CONFLICT
      );
    }
    if (existingPhoneRes.data) {
      return apiError(
        "Số điện thoại này đã được sử dụng cho một tài khoản khác.",
        HttpStatus.CONFLICT
      );
    }
    if (existingEmailRes.data) {
      return apiError(
        "Email này đã được sử dụng cho một tài khoản khác.",
        HttpStatus.CONFLICT
      );
    }

    const { data: createdUser, error: insertError } = await supabase
      .from("users")
      .insert({
        full_name: full_name.trim(),
        username: trimmedUsername,
        password: password.trim(),
        phone_zalo: trimmedPhone || null,
        email: trimmedEmail || null,
        role: targetRole,
        is_active: true,
        is_deleted: false,
        created_by: session.userId,
        updated_by: session.userId,
      })
      .select(
        "id, username, full_name, email, phone_zalo, role, is_active, is_deleted, failed_login_attempts, locked_until, created_at"
      )
      .single();

    if (insertError || !createdUser) {
      if (insertError?.code === PostgresErrorCode.UNIQUE_VIOLATION) {
        return apiError(
          "Tên đăng nhập, số điện thoại hoặc email này đã tồn tại trong hệ thống.",
          HttpStatus.CONFLICT
        );
      }
      console.error(
        "Lỗi khi thêm giáo viên vào Supabase:",
        insertError?.message
      );
      return apiError(
        "Không thể tạo tài khoản giáo viên. Vui lòng thử lại sau.",
        { cause: insertError }
      );
    }

    const responseItem: TeacherStaffItem = {
      id: createdUser.id,
      username: createdUser.username || trimmedUsername,
      full_name: createdUser.full_name,
      email: createdUser.email,
      phone_zalo: createdUser.phone_zalo,
      role: targetRole,
      is_active: Boolean(createdUser.is_active),
      is_deleted: false,
      failed_login_attempts: 0,
      locked_until: null,
      lock_remaining_text: null,
      assigned_classes: [],
      assigned_class_ids: [],
      assigned_class_items: [],
      last_login_at: null,
      last_login_at_iso: null,
      created_at: formatDate(createdUser.created_at, "dd/MM/yyyy", ""),
      created_at_iso: createdUser.created_at,
    };

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Tạo tài khoản nhân sự",
      entityType: "users",
      entityId: createdUser.id,
      description: `Tạo tài khoản "${createdUser.full_name}" (${createdUser.username}, vai trò: ${createdUser.role}).`,
      newValues: {
        full_name: createdUser.full_name,
        username: createdUser.username,
        role: createdUser.role,
      },
      req,
    });

    return apiSuccess(
      responseItem,
      "Tạo tài khoản giáo viên mới thành công!",
      HttpStatus.CREATED
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại POST /api/teacher/teachers:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi tạo tài khoản giáo viên.", {
      cause: err,
    });
  }
}
