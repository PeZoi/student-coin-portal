import { supabase } from "@/lib/supabase/db";
import { AuthTokenPayload } from "@/lib/auth/jwt";
import { getAuthSecurityConfig } from "@/lib/system/serverConfig";
import { UserRole } from "@/constants/auth";
import { DEFAULT_STUDENT_AVATAR } from "../constants";
import { TeacherRosterStudent } from "../types";
import { getStudentMonthlyLeaderboardMapServer } from "@/features/shared/leaderboard/services/leaderboardDataService";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { logServerError } from "@/lib/utils";
import { uuidParamSchema } from "./studentAccessServerService";

export interface GetStudentRosterOptions {
  classId?: string;
  search?: string;
  throwOnError?: boolean;
}

interface RosterRpcRow {
  id: string;
  full_name: string;
  avatar_url: string | null;
  phone_zalo: string;
  class_id: string | null;
  class_name: string;
  current_coins: number;
  total_earned_coins: number;
  free_spins: number;
  redeemed_rewards_count: number;
  pets_count: number;
  completed_missions_count: number;
  total_missions_count: number;
  pending_missions_count: number;
  exempt_missions_count: number;
  late_missions_count: number;
  last_login_at_iso: string | null;
  failed_login_attempts: number;
  locked_until: string | null;
  is_active: boolean;
}

/**
 * Service lấy danh sách học sinh theo lớp học trực tiếp trên máy chủ (Server Component / Route Handler)
 * - Chống IDOR: Kiểm tra phạm vi lớp giáo viên phụ trách qua resolveAuthorizedClassIds (React.cache)
 * - Gộp toàn bộ thống kê bài tập, đổi quà & thú cưng vào 1 Postgres RPC `get_teacher_student_roster`
 *   (SQL GROUP BY -> không bị cắt trần 1.000 dòng PostgREST)
 * - Trả đầy đủ `free_spins` và `last_login_at_iso` (fix bug Excel & tab điều chỉnh lượt quay)
 */
export async function getTeacherStudentRosterServer(
  session: AuthTokenPayload,
  options?: GetStudentRosterOptions
): Promise<TeacherRosterStudent[]> {
  try {
    if (
      !session ||
      (session.role !== UserRole.TEACHER &&
        session.role !== UserRole.SUPER_TEACHER &&
        session.role !== UserRole.ADMIN)
    ) {
      return [];
    }

    const targetClassId = options?.classId;
    if (!targetClassId || targetClassId === "all") {
      return [];
    }

    const parsedClassId = uuidParamSchema.safeParse(targetClassId);
    if (!parsedClassId.success) {
      return [];
    }

    const access = await resolveAuthorizedClassIds(session, parsedClassId.data);
    if (!access.authorized) {
      return [];
    }

    // Chạy song song: 1 RPC tổng hợp hồ sơ lớp + 1 RPC bảng xếp hạng tháng + query nhẹ ngày vào lớp + cấu hình bảo mật
    const [rosterRes, monthlyLeaderboardMap, joinedDatesRes, authSecurity] =
      await Promise.all([
        supabase.rpc("get_teacher_student_roster", {
          p_class_id: parsedClassId.data,
          p_search: options?.search?.trim() || null,
        }),
        getStudentMonthlyLeaderboardMapServer([parsedClassId.data]),
        supabase
          .from("users")
          .select("id, created_at")
          .eq("class_id", parsedClassId.data)
          .eq("role", UserRole.STUDENT)
          .eq("is_deleted", false),
        getAuthSecurityConfig(),
      ]);

    if (rosterRes.error) {
      logServerError("Lỗi RPC get_teacher_student_roster:", rosterRes.error);
      if (options?.throwOnError) {
        throw rosterRes.error;
      }
      return [];
    }

    const rows = Array.isArray(rosterRes.data)
      ? (rosterRes.data as RosterRpcRow[])
      : [];
    if (rows.length === 0) {
      return [];
    }

    const joinedAtMap = new Map<string, string | null>();
    if (Array.isArray(joinedDatesRes.data)) {
      for (const u of joinedDatesRes.data as {
        id: string;
        created_at: string | null;
      }[]) {
        joinedAtMap.set(u.id, u.created_at ?? null);
      }
    }

    const maxFailedAttempts = authSecurity.max_failed_attempts;
    const now = new Date();

    return rows.map((s) => {
      let pinStatus: "ok" | "locked" | "failed_attempts" = "ok";
      if (s.locked_until && new Date(s.locked_until) > now) {
        pinStatus = "locked";
      } else if ((s.failed_login_attempts ?? 0) >= maxFailedAttempts) {
        pinStatus = "locked";
      } else if ((s.failed_login_attempts ?? 0) > 0) {
        pinStatus = "failed_attempts";
      }

      let lastLoginText = "Chưa đăng nhập";
      if (s.last_login_at_iso) {
        try {
          lastLoginText = formatDistanceToNow(new Date(s.last_login_at_iso), {
            addSuffix: true,
            locale: vi,
          });
        } catch {
          lastLoginText = s.last_login_at_iso;
        }
      }

      return {
        id: s.id,
        full_name: s.full_name,
        avatar_url: s.avatar_url || DEFAULT_STUDENT_AVATAR,
        phone_zalo: s.phone_zalo || "",
        class_id: s.class_id || parsedClassId.data,
        class_name: s.class_name || "Lớp học",
        current_coins: s.current_coins ?? 0,
        total_earned_coins: s.total_earned_coins ?? s.current_coins ?? 0,
        free_spins: s.free_spins ?? 0,
        redeemed_rewards_count: s.redeemed_rewards_count ?? 0,
        pets_count: s.pets_count ?? 0,
        completed_missions_count: s.completed_missions_count ?? 0,
        total_missions_count: s.total_missions_count ?? 0,
        pending_missions_count: s.pending_missions_count ?? 0,
        exempt_missions_count: s.exempt_missions_count ?? 0,
        late_missions_count: s.late_missions_count ?? 0,
        last_login_at: lastLoginText,
        last_login_at_iso: s.last_login_at_iso ?? null,
        joined_at_iso: joinedAtMap.get(s.id) ?? null,
        pin_status: pinStatus,
        failed_login_attempts: s.failed_login_attempts ?? 0,
        locked_until: s.locked_until ?? null,
        is_active: s.is_active ?? true,
        monthly_leaderboard: monthlyLeaderboardMap.get(s.id) ?? null,
      };
    });
  } catch (err: unknown) {
    logServerError("Lỗi ngoại lệ tại getTeacherStudentRosterServer:", err);
    if (options?.throwOnError) {
      throw err;
    }
    return [];
  }
}
