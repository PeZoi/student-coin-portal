import { supabase } from "@/lib/supabase/db";
import { getAuthSession, AuthTokenPayload } from "@/lib/auth/jwt";
import { UserRole } from "@/constants";
import {
  TeacherClassItem,
  AvailableTeacherItem,
  TeacherAssignedClassItem,
} from "@/features/teacher/class-management/types";
import { formatDate } from "@/lib/date";
import { logServerError } from "@/lib/utils";
import { unstable_rethrow } from "next/navigation";

interface RawManageClassRow {
  id: string;
  class_name: string;
  is_active: boolean;
  is_deleted: boolean;
  student_count: number;
  total_coins: number;
  teachers: string[];
  teacher_ids: string[];
  created_at: string;
}

interface RawAvailableTeacherRow {
  id: string;
  full_name: string;
  role: string;
  assigned_class_count: number;
}

interface RawAvailableClassCountRow {
  id: string;
  class_name: string;
  student_count: number;
}

/**
 * Service tải danh sách lớp học quản trị trực tiếp trên Server (1 round-trip RPC)
 * - Bảo mật: CHỈ cho phép SUPER_TEACHER và ADMIN
 */
export async function getTeacherClassesServer(
  customSession?: AuthTokenPayload | null
): Promise<TeacherClassItem[]> {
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
    const { data, error } = await supabase.rpc("get_manage_classes_list", {
      p_include_deleted: includeDeleted,
    });

    if (error) {
      logServerError("Lỗi khi gọi RPC get_manage_classes_list:", error);
      return [];
    }

    const rows = Array.isArray(data)
      ? (data as unknown as RawManageClassRow[])
      : [];

    return rows.map((c) => ({
      id: c.id,
      class_name: c.class_name,
      is_active: Boolean(c.is_active),
      is_deleted: Boolean(c.is_deleted),
      student_count: Number(c.student_count) || 0,
      total_coins: Number(c.total_coins) || 0,
      teachers: Array.isArray(c.teachers) ? c.teachers : [],
      teacher_ids: Array.isArray(c.teacher_ids) ? c.teacher_ids : [],
      created_at: formatDate(c.created_at, "dd/MM/yyyy", ""),
      created_at_iso: c.created_at || undefined,
    }));
  } catch (error) {
    unstable_rethrow(error);
    logServerError(
      "Lỗi máy chủ khi tải danh sách lớp học tại getTeacherClassesServer:",
      error
    );
    return [];
  }
}

/**
 * Service tải danh sách giáo viên có thể phân công (1 round-trip RPC)
 * - Bảo mật: CHỈ cho phép SUPER_TEACHER và ADMIN
 */
export async function getAvailableTeachersServer(
  customSession?: AuthTokenPayload | null
): Promise<AvailableTeacherItem[]> {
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
      "get_available_teachers_for_classes"
    );

    if (error) {
      logServerError(
        "Lỗi khi gọi RPC get_available_teachers_for_classes:",
        error
      );
      return [];
    }

    const rows = Array.isArray(data)
      ? (data as unknown as RawAvailableTeacherRow[])
      : [];

    return rows.map((t) => ({
      id: t.id,
      full_name: t.full_name,
      role: t.role,
      assigned_class_count: Number(t.assigned_class_count) || 0,
    }));
  } catch (error) {
    unstable_rethrow(error);
    logServerError(
      "Lỗi máy chủ khi tải danh sách giáo viên tại getAvailableTeachersServer:",
      error
    );
    return [];
  }
}

/**
 * Lấy danh sách lớp học đang hoạt động theo phạm vi phụ trách của người dùng:
 * - Admin & Super Teacher: Lấy TOÀN BỘ các lớp học đang hoạt động qua 1 RPC
 * - Teacher thường: CHỈ lấy các lớp học mà giáo viên đó đang được phân công phụ trách
 */
export async function getMyAssignedClassesServer(
  customSession?: AuthTokenPayload | null
): Promise<TeacherAssignedClassItem[]> {
  try {
    const session =
      customSession !== undefined ? customSession : await getAuthSession();

    if (
      !session ||
      (session.role !== UserRole.TEACHER &&
        session.role !== UserRole.SUPER_TEACHER &&
        session.role !== UserRole.ADMIN)
    ) {
      return [];
    }

    const isGlobalAccess =
      session.role === UserRole.ADMIN ||
      session.role === UserRole.SUPER_TEACHER;

    if (isGlobalAccess) {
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
        ? (data as unknown as RawAvailableClassCountRow[])
        : [];
      return rows.map((c) => ({
        id: c.id,
        class_name: c.class_name,
        student_count: Number(c.student_count) || 0,
      }));
    }

    // Giáo viên thường: chỉ lấy các lớp được phân công
    const { data: assignments, error: assignError } = await supabase
      .from("teacher_classes")
      .select("class_id")
      .eq("teacher_id", session.userId);

    if (assignError || !assignments || assignments.length === 0) {
      if (assignError) {
        logServerError("Lỗi khi tải phân công lớp giáo viên:", assignError);
      }
      return [];
    }

    const targetClassIds = assignments.map((a) => a.class_id);

    const [classesRes, studentsRes] = await Promise.all([
      supabase
        .from("classes")
        .select("id, class_name")
        .in("id", targetClassIds)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .order("class_name", { ascending: true }),
      supabase
        .from("users")
        .select("class_id")
        .in("class_id", targetClassIds)
        .eq("role", UserRole.STUDENT)
        .eq("is_deleted", false),
    ]);

    if (classesRes.error || !classesRes.data) {
      if (classesRes.error) {
        logServerError(
          "Lỗi khi tải danh sách lớp học theo phân quyền:",
          classesRes.error
        );
      }
      return [];
    }

    const studentCountMap = new Map<string, number>();
    for (const row of studentsRes.data ?? []) {
      if (row.class_id) {
        studentCountMap.set(
          row.class_id,
          (studentCountMap.get(row.class_id) ?? 0) + 1
        );
      }
    }

    return classesRes.data.map((c) => ({
      id: c.id,
      class_name: c.class_name,
      student_count: studentCountMap.get(c.id) ?? 0,
    }));
  } catch (err: unknown) {
    unstable_rethrow(err);
    logServerError("Lỗi ngoại lệ tại getMyAssignedClassesServer:", err);
    return [];
  }
}
