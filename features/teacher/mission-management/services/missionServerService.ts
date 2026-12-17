import { cache } from "react";
import { supabase } from "@/lib/supabase/db";
import { getAuthSession, AuthTokenPayload } from "@/lib/auth/jwt";
import { getDataRetentionConfig } from "@/lib/system/serverConfig";
import { logServerError } from "@/lib/utils";
import { UserRole, HttpStatus, HttpStatusCode } from "@/constants";
import {
  TeacherMissionItem,
  MissionStudentProgressItem,
  MissionAvailableClass,
} from "../types";

export interface GetTeacherMissionsOptions {
  classId?: string;
  status?: string;
  search?: string;
  throwOnError?: boolean;
}

export interface MissionAccessCheckResult {
  allowed: boolean;
  status?: HttpStatusCode;
  message?: string;
}

function normalizeClassId(classId?: string | null): string | null {
  if (!classId) return null;
  const trimmed = classId.trim();
  if (
    !trimmed ||
    trimmed === "all" ||
    trimmed === "null" ||
    trimmed === "undefined"
  ) {
    return null;
  }
  return trimmed;
}

function isGlobalTeacherRole(role: string): boolean {
  return role === UserRole.ADMIN || role === UserRole.SUPER_TEACHER;
}

/**
 * Memoize theo request (`React.cache`): Danh sách `class_id` giáo viên thường phụ trách
 */
export const getTeacherAssignedClassIdsCached = cache(
  async (teacherId: string): Promise<string[]> => {
    const { data, error } = await supabase
      .from("teacher_classes")
      .select("class_id")
      .eq("teacher_id", teacherId);

    if (error || !data) {
      return [];
    }

    return data.map((row) => row.class_id);
  }
);

/**
 * Tải nhanh danh sách lớp hoạt động kèm sĩ số cho trang `/teacher/missions`
 * - Không quét VIEW `class_statistics` nặng (chỉ đếm học sinh thuộc đúng các lớp khả dụng)
 */
export const getMissionAvailableClassesServer = cache(
  async (session: AuthTokenPayload): Promise<MissionAvailableClass[]> => {
    try {
      const isGlobal = isGlobalTeacherRole(session.role);
      let targetClassIds: string[] | null = null;

      if (!isGlobal) {
        const assignedIds = await getTeacherAssignedClassIdsCached(
          session.userId
        );
        if (assignedIds.length === 0) return [];
        targetClassIds = assignedIds;
      }

      let classesQuery = supabase
        .from("classes")
        .select("id, class_name")
        .eq("is_active", true)
        .eq("is_deleted", false)
        .order("class_name", { ascending: true });

      if (targetClassIds !== null) {
        classesQuery = classesQuery.in("id", targetClassIds);
      }

      const { data: classesData, error: classesError } = await classesQuery;
      if (classesError || !classesData || classesData.length === 0) {
        if (classesError) {
          logServerError("Lỗi tải lớp học cho trang Missions:", classesError);
        }
        return [];
      }

      const classIds = classesData.map((c) => c.id);
      const { data: studentRows } = await supabase
        .from("users")
        .select("class_id")
        .eq("role", UserRole.STUDENT)
        .eq("is_deleted", false)
        .in("class_id", classIds);

      const countMap = new Map<string, number>();
      for (const row of studentRows ?? []) {
        if (row.class_id) {
          countMap.set(row.class_id, (countMap.get(row.class_id) ?? 0) + 1);
        }
      }

      return classesData.map((c) => ({
        id: c.id,
        class_name: c.class_name,
        student_count: countMap.get(c.id) ?? 0,
        is_active: true,
      }));
    } catch (err: unknown) {
      logServerError("Lỗi ngoại lệ tại getMissionAvailableClassesServer:", err);
      return [];
    }
  }
);

/**
 * Guard phân quyền lớp khi tạo/sửa bài tập (Chống IDOR)
 */
export async function assertTeacherCanManageClassesServer(
  session: AuthTokenPayload,
  classIds: string[]
): Promise<MissionAccessCheckResult> {
  if (isGlobalTeacherRole(session.role)) {
    return { allowed: true };
  }
  if (classIds.length === 0) {
    return { allowed: true };
  }

  const assignedClassIds = await getTeacherAssignedClassIdsCached(
    session.userId
  );
  const assignedSet = new Set(assignedClassIds);
  const hasUnauthorized = classIds.some((cid) => !assignedSet.has(cid));

  if (hasUnauthorized) {
    return {
      allowed: false,
      status: HttpStatus.FORBIDDEN,
      message: "Bạn không có quyền giao hoặc chỉnh sửa bài tập cho lớp học này.",
    };
  }

  return { allowed: true };
}

/**
 * Guard phân quyền thao tác lên 1 hoặc nhiều `missionId` (Chống IDOR trên PUT/DELETE/PATCH/POST)
 */
export async function assertTeacherCanManageMissionsServer(
  session: AuthTokenPayload,
  missionIds: string[]
): Promise<MissionAccessCheckResult> {
  if (isGlobalTeacherRole(session.role)) {
    return { allowed: true };
  }
  if (missionIds.length === 0) {
    return { allowed: true };
  }

  const [assignedClassIds, mcRes] = await Promise.all([
    getTeacherAssignedClassIdsCached(session.userId),
    supabase
      .from("mission_classes")
      .select("mission_id, class_id")
      .in("mission_id", missionIds),
  ]);

  if (mcRes.error) {
    return {
      allowed: false,
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: "Không thể xác minh quyền quản lý bài tập lúc này.",
    };
  }

  const assignedSet = new Set(assignedClassIds);
  const missionClassMap = new Map<string, string[]>();
  for (const row of mcRes.data ?? []) {
    const list = missionClassMap.get(row.mission_id) ?? [];
    list.push(row.class_id);
    missionClassMap.set(row.mission_id, list);
  }

  for (const missionId of missionIds) {
    const classList = missionClassMap.get(missionId) ?? [];
    const hasAccess = classList.some((cid) => assignedSet.has(cid));
    if (!hasAccess) {
      return {
        allowed: false,
        status: HttpStatus.FORBIDDEN,
        message: "Bạn không có quyền thao tác trên bài tập của lớp khác.",
      };
    }
  }

  return { allowed: true };
}

/**
 * Tải danh sách bài tập qua 1 RPC duy nhất `get_teacher_missions_list`
 * - Triệt tiêu full-table scan 4 bảng và trần 1.000 dòng PostgREST
 * - Lọc chuẩn bài `cancelled`, giữ nguyên `total_students` và trả thêm `exempt_count`
 */
export async function getTeacherMissionsServer(
  customSession?: AuthTokenPayload | null,
  options?: GetTeacherMissionsOptions
): Promise<TeacherMissionItem[]> {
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

    const isAdmin = session.role === UserRole.ADMIN;
    const isGlobal = isGlobalTeacherRole(session.role);
    const cleanClassId = normalizeClassId(options?.classId);

    let scopedClassIds: string[] | null = null;
    if (isGlobal) {
      scopedClassIds = cleanClassId ? [cleanClassId] : null;
    } else {
      const assignedIds = await getTeacherAssignedClassIdsCached(
        session.userId
      );
      if (assignedIds.length === 0) {
        return [];
      }
      if (cleanClassId) {
        if (!assignedIds.includes(cleanClassId)) {
          return [];
        }
        scopedClassIds = [cleanClassId];
      } else {
        scopedClassIds = assignedIds;
      }
    }

    const needGraceDays =
      options?.status === "recent" || options?.status === "archived";
    const graceDays = needGraceDays
      ? (await getDataRetentionConfig()).late_submission_grace_days
      : 7;

    const { data, error } = await supabase.rpc("get_teacher_missions_list", {
      p_class_ids: scopedClassIds ?? undefined,
      p_include_deleted: isAdmin,
      p_status: options?.status ?? undefined,
      p_grace_days: graceDays,
      p_search: options?.search?.trim() || undefined,
    });

    if (error) {
      throw new Error(error.message);
    }

    return Array.isArray(data) ? (data as TeacherMissionItem[]) : [];
  } catch (err: unknown) {
    logServerError("Lỗi tại getTeacherMissionsServer:", err);
    if (options?.throwOnError) {
      throw err;
    }
    return [];
  }
}

/**
 * Lấy danh sách tiến độ làm bài chi tiết qua 1 RPC duy nhất `get_mission_student_progress`
 * - Tự động giới hạn danh sách học sinh đúng phạm vi lớp giáo viên thường phụ trách
 */
export async function getMissionStudentProgressServer(
  missionId: string,
  customSession?: AuthTokenPayload | null,
  options?: { throwOnError?: boolean }
): Promise<MissionStudentProgressItem[]> {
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

    const isGlobal = isGlobalTeacherRole(session.role);
    let scopedClassIds: string[] | null = null;

    if (!isGlobal) {
      const assignedIds = await getTeacherAssignedClassIdsCached(
        session.userId
      );
      if (assignedIds.length === 0) return [];
      scopedClassIds = assignedIds;
    }

    const { data, error } = await supabase.rpc("get_mission_student_progress", {
      p_mission_id: missionId,
      p_class_ids: scopedClassIds ?? undefined,
    });

    if (error) {
      throw new Error(error.message);
    }

    return Array.isArray(data) ? (data as MissionStudentProgressItem[]) : [];
  } catch (err: unknown) {
    logServerError("Lỗi tại getMissionStudentProgressServer:", err);
    if (options?.throwOnError) {
      throw err;
    }
    return [];
  }
}

/**
 * Xóa mềm hoặc xóa vĩnh viễn thông minh qua RPC `safe_delete_mission`
 */
export async function safeDeleteMissionServer(
  missionId: string,
  userId: string
): Promise<{ resultType: string }> {
  const { data, error } = await supabase.rpc("safe_delete_mission", {
    p_mission_id: missionId,
    p_requesting_user_id: userId,
  });

  if (error) {
    logServerError("Lỗi RPC safe_delete_mission:", error);
    throw new Error(error.message);
  }

  return { resultType: String(data) };
}

/**
 * Khôi phục bài tập từ thùng rác qua RPC `restore_mission` (cập nhật cả `updated_by` & `updated_at`)
 */
export async function restoreMissionServer(
  missionId: string,
  actorId?: string
): Promise<boolean> {
  const { data, error } = await supabase.rpc("restore_mission", {
    p_mission_id: missionId,
    p_actor_id: actorId ?? undefined,
  });

  if (error) {
    logServerError("Lỗi RPC restore_mission:", error);
    throw new Error(error.message);
  }

  return Boolean(data);
}
