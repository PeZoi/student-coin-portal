import { supabase } from "@/lib/supabase/db";
import { getAuthSession, AuthTokenPayload } from "@/lib/auth/jwt";
import { UserRole } from "@/constants";
import { StudentItem } from "@/features/teacher/student-management/types";
import { getStudentMonthlyLeaderboardMapServer } from "@/features/shared/leaderboard/services/leaderboardDataService";
import { formatDate } from "@/lib/date";
import { logServerError, normalizeText } from "@/lib/utils";
import { DEFAULT_CLASS_LABEL } from "../constants";

export interface GetManageStudentsOptions {
  search?: string;
  status?: string;
  classId?: string;
  throwOnError?: boolean;
}

interface ManageStudentRpcRow {
  id: string;
  full_name: string;
  phone_zalo: string;
  avatar_url: string | null;
  class_id: string | null;
  class_name: string;
  current_coins: number;
  total_earned_coins: number;
  redeemed_rewards_count: number;
  pets_count: number;
  free_spins: number;
  is_active: boolean;
  is_deleted: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
  last_login_at_iso: string | null;
  created_at_iso: string | null;
}

export function formatPinLockRemainingText(
  lockedUntil: string | null | undefined,
  nowMs: number = Date.now()
): string | null {
  if (!lockedUntil) return null;
  const lockTargetMs = new Date(lockedUntil).getTime();
  if (!Number.isFinite(lockTargetMs) || lockTargetMs <= nowMs) return null;

  const diffMinutes = Math.ceil((lockTargetMs - nowMs) / 60000);
  if (diffMinutes <= 1) return "còn < 1 phút";
  if (diffMinutes < 60) return `còn ${diffMinutes} phút`;
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  return mins > 0 ? `còn ${hours}h ${mins}p` : `còn ${hours} giờ`;
}

/**
 * Service tải danh sách học sinh toàn trường trực tiếp trên máy chủ
 * - Bảo mật RBAC: Chỉ cho phép ADMIN và SUPER_TEACHER truy xuất danh sách toàn trường
 * - Tối ưu O(1): Dùng 1 Postgres RPC `get_manage_students_list` (SQL GROUP BY, không trần 1.000 dòng, không HTTP 414)
 */
export async function getManageStudentsServer(
  customSession?: AuthTokenPayload | null,
  options?: GetManageStudentsOptions
): Promise<StudentItem[]> {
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

    const isAdmin = session.role === UserRole.ADMIN;

    const { data, error } = await supabase.rpc("get_manage_students_list", {
      p_include_deleted: isAdmin,
    });

    if (error) {
      logServerError("Lỗi RPC get_manage_students_list:", error);
      if (options?.throwOnError) {
        throw error;
      }
      return [];
    }

    const rawRows = Array.isArray(data) ? (data as ManageStudentRpcRow[]) : [];
    if (rawRows.length === 0) {
      return [];
    }

    const nowMs = Date.now();
    let filteredRows = rawRows;

    if (options?.status && options.status !== "all") {
      if (options.status === "deleted" && isAdmin) {
        filteredRows = filteredRows.filter((r) => r.is_deleted);
      } else if (options.status === "active") {
        filteredRows = filteredRows.filter((r) => !r.is_deleted && r.is_active);
      } else if (options.status === "inactive") {
        filteredRows = filteredRows.filter((r) => !r.is_deleted && !r.is_active);
      } else if (options.status === "locked") {
        filteredRows = filteredRows.filter(
          (r) =>
            !r.is_deleted &&
            r.locked_until !== null &&
            new Date(r.locked_until).getTime() > nowMs
        );
      }
    }

    if (options?.classId && options.classId !== "all") {
      if (options.classId === "unassigned") {
        filteredRows = filteredRows.filter((r) => !r.class_id);
      } else {
        filteredRows = filteredRows.filter(
          (r) => r.class_id === options.classId
        );
      }
    }

    if (options?.search && options.search.trim()) {
      const q = normalizeText(options.search);
      const qDigits = q.replace(/\s+/g, "");
      filteredRows = filteredRows.filter((r) => {
        const nameMatch = normalizeText(r.full_name).includes(q);
        const phoneMatch = r.phone_zalo
          .replace(/\s+/g, "")
          .toLowerCase()
          .includes(qDigits);
        return nameMatch || phoneMatch;
      });
    }

    const uniqueClassIds = Array.from(
      new Set(
        filteredRows
          .filter((r) => !r.is_deleted && r.class_id)
          .map((r) => r.class_id as string)
      )
    );

    const monthlyLeaderboardMap =
      await getStudentMonthlyLeaderboardMapServer(uniqueClassIds);

    return filteredRows.map((s) => ({
      id: s.id,
      full_name: s.full_name,
      phone_zalo: s.phone_zalo || "",
      avatar_url: s.avatar_url || null,
      class_id: s.class_id,
      class_name: s.class_name || DEFAULT_CLASS_LABEL,
      current_coins: Number(s.current_coins) || 0,
      total_earned_coins:
        Number(s.total_earned_coins) || Number(s.current_coins) || 0,
      redeemed_rewards_count: Number(s.redeemed_rewards_count) || 0,
      pets_count: Number(s.pets_count) || 0,
      free_spins: Number(s.free_spins) || 0,
      is_active: s.is_active ?? true,
      is_deleted: s.is_deleted ?? false,
      failed_login_attempts: Number(s.failed_login_attempts) || 0,
      locked_until: s.locked_until ?? null,
      lock_remaining_text: formatPinLockRemainingText(s.locked_until, nowMs),
      last_login_at: s.last_login_at_iso
        ? formatDate(s.last_login_at_iso, "HH:mm dd/MM/yyyy", "")
        : null,
      last_login_at_iso: s.last_login_at_iso ?? null,
      created_at: s.created_at_iso
        ? formatDate(s.created_at_iso, "dd/MM/yyyy", "")
        : "",
      monthly_leaderboard: monthlyLeaderboardMap.get(s.id) ?? null,
    }));
  } catch (err: unknown) {
    logServerError("Lỗi ngoại lệ tại getManageStudentsServer:", err);
    if (options?.throwOnError) {
      throw err;
    }
    return [];
  }
}
