import { supabase } from "@/lib/supabase/db";
import { AuthTokenPayload } from "@/lib/auth/jwt";
import { getAuthSecurityConfig } from "@/lib/system/serverConfig";
import { UserRole } from "@/constants/auth";
import { StudentMissionStatus, ExchangeRequestStatus } from "@/constants";
import { TeacherRosterStudent } from "../types";
import { getStudentMonthlyLeaderboardMapServer } from "@/features/shared/leaderboard/services/leaderboardDataService";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

export interface GetStudentRosterOptions {
  classId?: string;
  search?: string;
}

/**
 * Service lấy danh sách học sinh theo lớp học trực tiếp trên máy chủ (Server Component / Route Handler)
 * - Tối ưu 0ms độ trễ mạng client (Quy tắc 9 AGENTS.md)
 * - Tổng hợp thống kê tiến độ bài tập và lịch sử đổi quà bằng batch queries không có N+1 query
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
      // Nếu không chọn lớp cụ thể, có thể lấy theo lớp được phân công đầu tiên hoặc trả về rỗng nếu chưa có lớp
      return [];
    }

    // 1 & 2. Chạy song song query thông tin lớp và query danh sách học sinh (Loại bỏ Waterfall)
    let studentsQuery = supabase
      .from("users")
      .select(`
        id,
        full_name,
        phone_zalo,
        avatar_url,
        class_id,
        current_coins,
        total_earned_coins,
        is_active,
        is_deleted,
        failed_login_attempts,
        locked_until,
        last_login_at,
        created_at
      `)
      .eq("role", UserRole.STUDENT)
      .eq("is_deleted", false)
      .eq("class_id", targetClassId)
      .order("current_coins", { ascending: false });

    if (options?.search && options.search.trim()) {
      const q = options.search.trim();
      studentsQuery = studentsQuery.or(`full_name.ilike.%${q}%,phone_zalo.ilike.%${q}%`);
    }

    const [{ data: classData }, { data: studentsData, error: studentsError }] =
      await Promise.all([
        supabase
          .from("classes")
          .select("id, class_name")
          .eq("id", targetClassId)
          .maybeSingle(),
        studentsQuery,
      ]);

    const className = classData?.class_name || "Lớp học";

    if (studentsError || !studentsData || studentsData.length === 0) {
      if (studentsError) {
        console.error("Lỗi khi tải danh sách học sinh theo lớp:", studentsError.message);
      }
      return [];
    }

    const studentIds = studentsData.map((s) => s.id);

    // 3 & 4. Batch query song song: Thống kê bài tập, số lượng đổi quà và thú cưng sở hữu (Loại bỏ Waterfall)
    const [
      { data: missionsAggData, error: missionsError },
      { data: exchangeAggData, error: exchangeError },
      { data: petsAggData, error: petsError },
      monthlyLeaderboardMap,
    ] = await Promise.all([
      supabase
        .from("student_missions")
        .select("student_id, status, is_late")
        .in("student_id", studentIds),
      supabase
        .from("monthly_exchange_requests")
        .select("student_id, status")
        .in("student_id", studentIds)
        .eq("status", ExchangeRequestStatus.COMPLETED),
      supabase
        .from("student_pets")
        .select("student_id")
        .in("student_id", studentIds),
      getStudentMonthlyLeaderboardMapServer([targetClassId]),
    ]);

    if (missionsError) {
      console.error("Lỗi khi tải thống kê student_missions:", missionsError.message);
    }
    if (exchangeError) {
      console.error("Lỗi khi tải thống kê monthly_exchange_requests:", exchangeError.message);
    }
    if (petsError) {
      console.error("Lỗi khi tải thống kê student_pets:", petsError.message);
    }

    // Map thống kê bài tập theo student_id
    const missionStatsMap = new Map<
      string,
      { total: number; approved: number; submitted: number; exempt: number; late: number }
    >();

    for (const sm of missionsAggData || []) {
      const sid = sm.student_id;
      if (!missionStatsMap.has(sid)) {
        missionStatsMap.set(sid, { total: 0, approved: 0, submitted: 0, exempt: 0, late: 0 });
      }
      const st = missionStatsMap.get(sid)!;
      st.total++;
      if (sm.status === StudentMissionStatus.APPROVED) {
        st.approved++;
      } else if (sm.status === StudentMissionStatus.SUBMITTED) {
        st.submitted++;
      } else if (sm.status === StudentMissionStatus.EXEMPT) {
        st.exempt++;
      }
      if (sm.is_late) {
        st.late++;
      }
    }

    const redeemedCountsMap = new Map<string, number>();
    for (const req of exchangeAggData || []) {
      const sid = req.student_id;
      redeemedCountsMap.set(sid, (redeemedCountsMap.get(sid) || 0) + 1);
    }

    const petsCountsMap = new Map<string, number>();
    for (const pet of petsAggData || []) {
      const sid = pet.student_id;
      petsCountsMap.set(sid, (petsCountsMap.get(sid) || 0) + 1);
    }

    // 5. Chuẩn hóa sang TeacherRosterStudent[]
    const { max_failed_attempts: maxFailedAttempts } =
      await getAuthSecurityConfig();
    const now = new Date();

    return studentsData.map((s) => {
      const mStats = missionStatsMap.get(s.id) || {
        total: 0,
        approved: 0,
        submitted: 0,
        exempt: 0,
        late: 0,
      };
      const redeemedCount = redeemedCountsMap.get(s.id) || 0;
      const petsCount = petsCountsMap.get(s.id) || 0;

      // Xác định trạng thái mã PIN theo ngưỡng động của hệ thống
      let pinStatus: "ok" | "locked" | "failed_attempts" = "ok";
      if (s.locked_until && new Date(s.locked_until) > now) {
        pinStatus = "locked";
      } else if ((s.failed_login_attempts ?? 0) >= maxFailedAttempts) {
        pinStatus = "locked";
      } else if ((s.failed_login_attempts ?? 0) > 0) {
        pinStatus = "failed_attempts";
      }

      // Format last_login_at thân thiện
      let lastLoginText = "Chưa đăng nhập";
      if (s.last_login_at) {
        try {
          lastLoginText = formatDistanceToNow(new Date(s.last_login_at), {
            addSuffix: true,
            locale: vi,
          });
        } catch {
          lastLoginText = s.last_login_at;
        }
      }

      return {
        id: s.id,
        full_name: s.full_name,
        avatar_url: s.avatar_url || "/avatar-chibi/male-1.webp",
        phone_zalo: s.phone_zalo || "",
        class_id: s.class_id || targetClassId,
        class_name: className,
        current_coins: s.current_coins ?? 0,
        total_earned_coins: s.total_earned_coins ?? s.current_coins ?? 0,
        redeemed_rewards_count: redeemedCount,
        pets_count: petsCount,
        completed_missions_count: mStats.approved,
        total_missions_count: mStats.total,
        pending_missions_count: mStats.submitted,
        exempt_missions_count: mStats.exempt,
        late_missions_count: mStats.late,
        last_login_at: lastLoginText,
        pin_status: pinStatus,
        failed_login_attempts: s.failed_login_attempts ?? 0,
        locked_until: s.locked_until ?? null,
        is_active: s.is_active ?? true,
        is_deleted: s.is_deleted ?? false,
        monthly_leaderboard: monthlyLeaderboardMap.get(s.id) ?? null,
      };
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("Lỗi ngoại lệ tại getTeacherStudentRosterServer:", error.message);
    return [];
  }
}
