import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import { HttpStatus, PostgresErrorCode, UserRole } from "@/constants";
import { escapeSqlWildcards } from "@/lib/utils";

const TARGET_STAFF_ROLES = [UserRole.TEACHER, UserRole.SUPER_TEACHER];

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/teacher/teachers/[id]/restore
 * Khôi phục tài khoản giáo viên từ thùng rác (CHỈ ADMIN)
 */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      return apiError("Mã giáo viên không hợp lệ.", HttpStatus.BAD_REQUEST);
    }

    const auth = await authorizeRequest(
      req,
      [UserRole.ADMIN],
      "Chỉ Quản trị viên tối cao (Admin) mới có quyền khôi phục tài khoản giáo viên."
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const { data: targetUser, error: findError } = await supabase
      .from("users")
      .select("id, username, full_name, phone_zalo, email, role, is_deleted")
      .eq("id", id)
      .in("role", TARGET_STAFF_ROLES)
      .maybeSingle();

    if (findError || !targetUser) {
      return apiError(
        "Không tìm thấy tài khoản giáo viên yêu cầu.",
        HttpStatus.NOT_FOUND
      );
    }

    if (!targetUser.is_deleted) {
      return apiError(
        "Tài khoản này hiện không ở trong thùng rác.",
        HttpStatus.BAD_REQUEST
      );
    }

    // Kiểm tra trùng username, phone, email song song (1 round-trip thay vì 3 tuần tự)
    const [dupUsernameRes, dupPhoneRes, dupEmailRes] = await Promise.all([
      targetUser.username
        ? supabase
            .from("users")
            .select("id")
            .ilike("username", escapeSqlWildcards(targetUser.username))
            .eq("is_deleted", false)
            .neq("id", id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      targetUser.phone_zalo
        ? supabase
            .from("users")
            .select("id")
            .eq("phone_zalo", targetUser.phone_zalo)
            .eq("is_deleted", false)
            .neq("id", id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      targetUser.email
        ? supabase
            .from("users")
            .select("id")
            .ilike("email", escapeSqlWildcards(targetUser.email.trim()))
            .eq("is_deleted", false)
            .neq("id", id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    if (dupUsernameRes.data) {
      return apiError(
        `Không thể khôi phục vì tên đăng nhập "@${targetUser.username}" đã được sử dụng bởi tài khoản đang hoạt động.`,
        HttpStatus.CONFLICT
      );
    }
    if (dupPhoneRes.data) {
      return apiError(
        `Không thể khôi phục vì số điện thoại "${targetUser.phone_zalo}" đã được sử dụng bởi tài khoản khác.`,
        HttpStatus.CONFLICT
      );
    }
    if (dupEmailRes.data) {
      return apiError(
        `Không thể khôi phục vì email "${targetUser.email}" đã được sử dụng bởi tài khoản khác.`,
        HttpStatus.CONFLICT
      );
    }

    const { data: restoredUser, error: restoreError } = await supabase
      .from("users")
      .update({
        is_deleted: false,
        is_active: true,
        deleted_at: null,
        deleted_by: null,
        failed_login_attempts: 0,
        locked_until: null,
        updated_at: new Date().toISOString(),
        updated_by: session.userId,
      })
      .eq("id", id)
      .in("role", TARGET_STAFF_ROLES)
      .eq("is_deleted", true)
      .select("id, full_name")
      .maybeSingle();

    if (restoreError || !restoredUser) {
      if (restoreError?.code === PostgresErrorCode.UNIQUE_VIOLATION) {
        return apiError(
          "Tài khoản này bị trùng tên đăng nhập, số điện thoại hoặc email với tài khoản khác.",
          HttpStatus.CONFLICT
        );
      }
      console.error(
        "Lỗi khi khôi phục giáo viên trong Supabase:",
        restoreError?.message
      );
      return apiError(
        "Không thể khôi phục tài khoản giáo viên. Vui lòng thử lại sau.",
        { cause: restoreError }
      );
    }

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Khôi phục nhân sự",
      entityType: "users",
      entityId: restoredUser.id,
      description: `Khôi phục tài khoản nhân sự "${restoredUser.full_name}" từ thùng rác.`,
      oldValues: { is_deleted: true },
      newValues: { is_deleted: false, is_active: true },
      req,
    });

    return apiSuccess(
      null,
      `Đã khôi phục tài khoản "${restoredUser.full_name}" thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "Lỗi máy chủ tại POST /api/teacher/teachers/[id]/restore:",
      error.message
    );
    return apiError(
      "Đã xảy ra lỗi hệ thống khi khôi phục tài khoản giáo viên.",
      { cause: err }
    );
  }
}
