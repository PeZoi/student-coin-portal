import { supabase } from "@/lib/supabase/db";
import { getAuthSession, AuthTokenPayload } from "@/lib/auth/jwt";
import { UserRole } from "@/constants";
import {
  TeacherStaffItem,
  AvailableClassItem,
  ManageableStaffRole,
  TeacherAssignedClassMeta,
} from "@/features/teacher/teacher-management/types";
import { formatDate } from "@/lib/date";
import { formatLockRemainingText } from "@/lib/auth/lockout";
import { logServerError } from "@/lib/utils";
import { unstable_rethrow } from "next/navigation";

interface RawManageTeacherRow {
  id: string;
  username: string | null;
  full_name: string;
  email: string | null;
  phone_zalo: string | null;
  role: string;
  is_active: boolean;
  is_deleted: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
  assigned_classes: string[];
  assigned_class_ids: string[];
  assigned_class_items: TeacherAssignedClassMeta[];
  last_login_at: string | null;
  created_at: string | null;
}

interface RawAvailableClassRow {
  id: string;
  class_name: string;
  student_count: number;
}

/**
 * Service tải danh sách nhân sự giáo viên trực tiếp trên Server (1 round-trip RPC)
 * - Bảo mật: CHỈ cho phép SUPER_TEACHER và ADMIN
 */
export async function getManageTeachersServer(
  customSession?: AuthTokenPayload | null
): Promise<TeacherStaffItem[]> {
  try {
    const session =
      customSession !== undefined ? customSession : await getAuthSession();

    if (
      !session ||
      (session.role !== UserRole.SUPER_TEACHER &&
        session.role !== UserRole.ADMIN)
    ) {
      return [];
    }

    const includeDeleted = session.role === UserRole.ADMIN;
    const { data, error } = await supabase.rpc("get_manage_teachers_list", {
      p_include_deleted: includeDeleted,
    });

    if (error) {
      logServerError("Lỗi khi gọi RPC get_manage_teachers_list:", error);
      return [];
    }

    const rows = Array.isArray(data)
      ? (data as unknown as RawManageTeacherRow[])
      : [];
    const nowMs = Date.now();

    return rows.map((t) => ({
      id: t.id,
      username: t.username || "",
      full_name: t.full_name,
      email: t.email || null,
      phone_zalo: t.phone_zalo || null,
      role: (t.role === UserRole.SUPER_TEACHER
        ? UserRole.SUPER_TEACHER
        : UserRole.TEACHER) as ManageableStaffRole,
      is_active: Boolean(t.is_active),
      is_deleted: Boolean(t.is_deleted),
      failed_login_attempts: Number(t.failed_login_attempts) || 0,
      locked_until: t.locked_until || null,
      lock_remaining_text: formatLockRemainingText(t.locked_until, nowMs),
      assigned_classes: Array.isArray(t.assigned_classes)
        ? t.assigned_classes
        : [],
      assigned_class_ids: Array.isArray(t.assigned_class_ids)
        ? t.assigned_class_ids
        : [],
      assigned_class_items: Array.isArray(t.assigned_class_items)
        ? t.assigned_class_items
        : [],
      last_login_at: t.last_login_at
        ? formatDate(t.last_login_at, "HH:mm dd/MM/yyyy", "")
        : null,
      last_login_at_iso: t.last_login_at || null,
      created_at: formatDate(t.created_at, "dd/MM/yyyy", ""),
      created_at_iso: t.created_at || null,
    }));
  } catch (error) {
    unstable_rethrow(error);
    logServerError(
      "Lỗi máy chủ khi tải danh sách giáo viên tại getManageTeachersServer:",
      error
    );
    return [];
  }
}

/**
 * Service tải danh sách lớp học đang hoạt động kèm sĩ số (1 round-trip RPC)
 * - Dùng chung cho cả /teacher/manage-teachers và /teacher/manage-students
 * - Bảo mật: CHỈ cho phép SUPER_TEACHER và ADMIN
 */
export async function getAvailableClassesForTeachersServer(
  customSession?: AuthTokenPayload | null
): Promise<AvailableClassItem[]> {
  try {
    const session =
      customSession !== undefined ? customSession : await getAuthSession();

    if (
      !session ||
      (session.role !== UserRole.SUPER_TEACHER &&
        session.role !== UserRole.ADMIN)
    ) {
      return [];
    }

    const { data, error } = await supabase.rpc(
      "get_available_classes_with_counts"
    );

    if (error) {
      logServerError(
        "Lỗi khi gọi RPC get_available_classes_with_counts:",
        error
      );
      return [];
    }

    const rows = Array.isArray(data)
      ? (data as unknown as RawAvailableClassRow[])
      : [];

    return rows.map((c) => ({
      id: c.id,
      class_name: c.class_name,
      student_count: Number(c.student_count) || 0,
      is_active: true,
    }));
  } catch (error) {
    unstable_rethrow(error);
    logServerError(
      "Lỗi máy chủ khi tải lớp học tại getAvailableClassesForTeachersServer:",
      error
    );
    return [];
  }
}
