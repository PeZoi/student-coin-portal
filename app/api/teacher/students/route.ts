import { supabase } from "@/lib/supabase/db";
import { apiError, apiSuccess } from "@/lib/api/response";
import { validateRequestBody } from "@/lib/api/validation";
import { scheduleAuditLog } from "@/lib/audit/auditLogger";
import { authorizeRequest } from "@/lib/auth/guard";
import {
  HttpStatus,
  CoinTxType,
  CoinReferenceType,
  COIN_TX_DESCRIPTIONS,
} from "@/constants";
import { UserRole } from "@/constants/auth";
import { getManageStudentsServer } from "@/features/teacher/student-management/services/studentServerService";
import { createStudentSchema } from "@/features/teacher/student-management/schemas/studentSchemas";
import { StudentItem } from "@/features/teacher/student-management/types";
import {
  DEFAULT_CLASS_LABEL,
  DEFAULT_STUDENT_PIN,
} from "@/features/teacher/student-management/constants";
import { formatDate } from "@/lib/date";

const ALLOWED_MANAGE_ROLES = [UserRole.ADMIN, UserRole.SUPER_TEACHER];
const FORBIDDEN_READ_MSG =
  "Chỉ Quản trị viên hoặc Tổ trưởng chuyên môn mới có quyền quản lý danh sách học sinh toàn trường.";
const FORBIDDEN_CREATE_MSG =
  "Chỉ Quản trị viên hoặc Tổ trưởng chuyên môn mới có quyền tạo hồ sơ học sinh mới.";

/**
 * GET /api/teacher/students
 * Lấy danh sách học sinh phục vụ trang Quản lý học sinh toàn trường (Admin / Super Teacher)
 */
export async function GET(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      ALLOWED_MANAGE_ROLES,
      FORBIDDEN_READ_MSG
    );
    if (!auth.success) {
      return auth.response;
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;
    const classId = searchParams.get("classId") || undefined;

    const manageStudents = await getManageStudentsServer(auth.session, {
      search,
      status,
      classId,
      throwOnError: true,
    });

    const response = apiSuccess<StudentItem[]>(manageStudents);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại GET /api/teacher/students:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi tải danh sách học sinh.", {
      cause: err,
    });
  }
}

/**
 * POST /api/teacher/students
 * Tạo hồ sơ học sinh mới trong hệ thống (Admin / Super Teacher)
 */
export async function POST(req: Request) {
  try {
    const auth = await authorizeRequest(
      req,
      ALLOWED_MANAGE_ROLES,
      FORBIDDEN_CREATE_MSG
    );
    if (!auth.success) {
      return auth.response;
    }
    const { session } = auth;

    const validation = await validateRequestBody(req, createStudentSchema);
    if (!validation.success) {
      return validation.response;
    }

    const {
      full_name,
      phone_zalo,
      class_id,
      pin_number,
      initial_coins = 0,
    } = validation.data;

    // 1. Kiểm tra số điện thoại Zalo đã tồn tại trong hệ thống chưa
    const { data: existingUser } = await supabase
      .from("users")
      .select("id, full_name, role")
      .eq("phone_zalo", phone_zalo.trim())
      .maybeSingle();

    if (existingUser) {
      return apiError(
        `Số điện thoại Zalo "${phone_zalo}" đã được sử dụng cho tài khoản "${existingUser.full_name}". Vui lòng kiểm tra lại.`,
        HttpStatus.CONFLICT
      );
    }

    // 2. Kiểm tra lớp học có tồn tại và đang hoạt động (nếu có chọn lớp)
    let className = DEFAULT_CLASS_LABEL;
    if (class_id && class_id.trim() !== "") {
      const { data: classRecord } = await supabase
        .from("classes")
        .select("id, class_name, is_deleted, is_active")
        .eq("id", class_id)
        .maybeSingle();

      if (!classRecord || classRecord.is_deleted || !classRecord.is_active) {
        return apiError(
          "Lớp học được chọn không tồn tại hoặc đang tạm ngưng hoạt động.",
          HttpStatus.BAD_REQUEST
        );
      }
      className = classRecord.class_name;
    }

    // 3. Thêm học sinh mới vào bảng users (Trigger sẽ tự giao các bài tập còn hạn của lớp)
    const nowIso = new Date().toISOString();
    const startingCoins = Math.max(0, initial_coins);
    const { data: newStudent, error: insertError } = await supabase
      .from("users")
      .insert({
        full_name: full_name.trim(),
        phone_zalo: phone_zalo.trim(),
        pin_number: pin_number || DEFAULT_STUDENT_PIN,
        class_id: class_id && class_id.trim() !== "" ? class_id : null,
        role: UserRole.STUDENT,
        current_coins: startingCoins,
        total_earned_coins: startingCoins,
        free_spins: 0,
        is_active: true,
        is_deleted: false,
        failed_login_attempts: 0,
        created_at: nowIso,
        updated_at: nowIso,
        created_by: session.userId,
        updated_by: session.userId,
      })
      .select(
        "id, full_name, phone_zalo, avatar_url, class_id, current_coins, total_earned_coins, free_spins, is_active, is_deleted, failed_login_attempts, locked_until, created_at"
      )
      .single();

    if (insertError || !newStudent) {
      console.error("Lỗi khi thêm học sinh vào users:", insertError?.message);
      return apiError("Không thể tạo hồ sơ học sinh. Vui lòng thử lại.", {
        cause: insertError,
      });
    }

    // 4. Nếu có tặng xu khởi tạo ban đầu, ghi vào sổ cái coin_transactions
    if (startingCoins > 0) {
      const { error: txError } = await supabase.from("coin_transactions").insert({
        user_id: newStudent.id,
        amount: startingCoins,
        balance_before: 0,
        balance_after: startingCoins,
        tx_type: CoinTxType.MANUAL_ADJUST,
        reference_type: CoinReferenceType.MANUAL_ADJUST,
        reference_id: null,
        created_by: session.userId,
        description: COIN_TX_DESCRIPTIONS.INITIAL_GRANT,
        created_at: nowIso,
      });

      if (txError) {
        console.error("Cảnh báo ghi log giao dịch xu khởi tạo:", txError.message);
      }
    }

    const createdItem: StudentItem = {
      id: newStudent.id,
      full_name: newStudent.full_name,
      phone_zalo: newStudent.phone_zalo || "",
      avatar_url: newStudent.avatar_url || null,
      class_id: newStudent.class_id,
      class_name: className,
      current_coins: newStudent.current_coins ?? 0,
      total_earned_coins: newStudent.total_earned_coins ?? 0,
      redeemed_rewards_count: 0,
      pets_count: 0,
      free_spins: newStudent.free_spins ?? 0,
      is_active: newStudent.is_active ?? true,
      is_deleted: false,
      failed_login_attempts: 0,
      locked_until: null,
      lock_remaining_text: null,
      last_login_at: null,
      last_login_at_iso: null,
      created_at: formatDate(newStudent.created_at, "dd/MM/yyyy", ""),
      monthly_leaderboard: null,
    };

    scheduleAuditLog({
      userId: session.userId,
      role: session.role,
      action: "Tạo học sinh",
      entityType: "users",
      entityId: newStudent.id,
      description: `Tạo tài khoản học sinh "${newStudent.full_name}" (Lớp: ${className}, xu khởi tạo: ${startingCoins}).`,
      newValues: {
        full_name: newStudent.full_name,
        phone_zalo: newStudent.phone_zalo,
        class_name: className,
        initial_coins: startingCoins,
      },
      req,
    });

    return apiSuccess<StudentItem>(
      createdItem,
      `Đã tạo hồ sơ học sinh "${full_name}" thành công!`
    );
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi máy chủ tại POST /api/teacher/students:", error.message);
    return apiError("Đã xảy ra lỗi hệ thống khi tạo hồ sơ học sinh.", {
      cause: err,
    });
  }
}
