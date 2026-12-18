import { supabase } from "@/lib/supabase/db";
import { AuthTokenPayload } from "@/lib/auth/jwt";
import { getCurrentVietnamMonthYear, getPreviousMonthYear } from "@/lib/date";
import { logServerError } from "@/lib/utils";
import { UserRole } from "@/constants/auth";
import {
  computeLiveMonthlyLeaderboard,
  getClosedMonthlyLeaderboard,
} from "@/features/shared/leaderboard/services/leaderboardDataService";
import { resolveAuthorizedClassIds } from "@/features/teacher/submission-management/services/submissionServerService";
import {
  buildAvailableMonthOptions,
  createEmptyLeaderboardPayload,
  formatMonthKey,
} from "../constants";
import { TeacherLeaderboardApiPayload } from "../types";

export interface GetTeacherLeaderboardServerOptions {
  classId?: string | null;
  month?: number;
  year?: number;
  /** Bỏ qua snapshot để tính lại real-time (chỉ dùng nội bộ khi bấm Chốt sổ) */
  forceLiveCompute?: boolean;
  throwOnError?: boolean;
}

/**
 * Server Service: Tính toán / đọc snapshot 3 Bảng xếp hạng trực tiếp trên Server
 * - Tái sử dụng 100% logic đọc Snapshot (`getClosedMonthlyLeaderboard`) và Live RPC (`computeLiveMonthlyLeaderboard`)
 *   dùng chung với Cổng Học Sinh
 */
export async function getTeacherLeaderboardServer(
  session: AuthTokenPayload,
  options?: GetTeacherLeaderboardServerOptions
): Promise<TeacherLeaderboardApiPayload> {
  const currentVN = getCurrentVietnamMonthYear();
  const targetMonth = options?.month ?? currentVN.month;
  const targetYear = options?.year ?? currentVN.year;
  const defaultMonths = buildAvailableMonthOptions(
    currentVN.month,
    currentVN.year
  );
  const requestedClassId =
    options?.classId && options.classId.trim() ? options.classId.trim() : "all";

  const paddedMonth = String(targetMonth).padStart(2, "0");
  const prev = getPreviousMonthYear(targetMonth, targetYear);
  const paddedPrevMonth = String(prev.month).padStart(2, "0");
  const monthLabel =
    targetMonth === currentVN.month && targetYear === currentVN.year
      ? `Tháng ${paddedMonth}/${targetYear} (Hiện tại)`
      : `Tháng ${paddedMonth}/${targetYear}`;
  const previousMonthLabel = `Tháng ${paddedPrevMonth}/${prev.year}`;

  try {
    if (
      !session ||
      (session.role !== UserRole.TEACHER &&
        session.role !== UserRole.SUPER_TEACHER &&
        session.role !== UserRole.ADMIN)
    ) {
      return createEmptyLeaderboardPayload(
        requestedClassId,
        targetMonth,
        targetYear,
        defaultMonths
      );
    }

    // 1. Xác định phạm vi lớp hợp lệ theo vai trò (React.cache, chống IDOR)
    const access = await resolveAuthorizedClassIds(session, requestedClassId);
    if (!access.authorized) {
      return createEmptyLeaderboardPayload(
        requestedClassId,
        targetMonth,
        targetYear,
        defaultMonths
      );
    }

    const periodClassFilter =
      requestedClassId !== "all" ? [requestedClassId] : access.targetClassIds;

    // 2. Lấy danh sách các kỳ đã chốt song song với dữ liệu BXH
    const [periodsRes, closedSnapshot] = await Promise.all([
      supabase.rpc("get_available_leaderboard_periods", {
        p_class_ids: periodClassFilter,
      }),
      !options?.forceLiveCompute && requestedClassId !== "all"
        ? getClosedMonthlyLeaderboard({
            classId: requestedClassId,
            targetMonth,
            targetYear,
          })
        : Promise.resolve(null),
    ]);

    const closedPeriods = Array.isArray(periodsRes.data)
      ? (periodsRes.data as Array<{ month: number; year: number }>)
      : [];
    const availableMonths = buildAvailableMonthOptions(
      currentVN.month,
      currentVN.year,
      closedPeriods
    );

    if (closedSnapshot) {
      return {
        classId: requestedClassId,
        monthKey: formatMonthKey(targetMonth, targetYear),
        month: targetMonth,
        year: targetYear,
        monthLabel,
        isClosed: true,
        closedAt: closedSnapshot.closedAt,
        availableMonths,
        computed: closedSnapshot.computed,
      };
    }

    // 3. Nếu chưa chốt sổ: đọc tổng hợp real-time qua 1 RPC duy nhất (`get_live_monthly_leaderboard_raw`)
    const { isEmpty, dataset, computed } = await computeLiveMonthlyLeaderboard({
      targetMonth,
      targetYear,
      monthLabel,
      previousMonthLabel,
      classId: requestedClassId,
      allowedClassIds: access.targetClassIds,
    });

    if (isEmpty) {
      return createEmptyLeaderboardPayload(
        requestedClassId,
        targetMonth,
        targetYear,
        availableMonths
      );
    }

    return {
      classId: requestedClassId,
      monthKey: dataset.monthKey,
      month: targetMonth,
      year: targetYear,
      monthLabel,
      isClosed: false,
      closedAt: null,
      availableMonths,
      computed,
    };
  } catch (err: unknown) {
    logServerError(
      "[LeaderboardServer] Lỗi ngoại lệ getTeacherLeaderboardServer:",
      err
    );
    if (options?.throwOnError) {
      throw err;
    }
    return createEmptyLeaderboardPayload(
      requestedClassId,
      targetMonth,
      targetYear,
      defaultMonths
    );
  }
}
