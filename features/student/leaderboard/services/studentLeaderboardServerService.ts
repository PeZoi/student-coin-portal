import { supabase } from "@/lib/supabase/db";
import { AuthTokenPayload } from "@/lib/auth/jwt";
import { getCurrentVietnamMonthYear, getPreviousMonthYear } from "@/lib/date";
import { getSystemSetting } from "@/lib/system/serverConfig";
import { UserRole } from "@/constants/auth";
import { MonthlyRewardSettingConfig } from "@/types/systemConfig";
import { getMyAssignedClassesServer } from "@/features/teacher/class-management/services/classServerService";
import { computeLiveMonthlyLeaderboard } from "@/features/shared/leaderboard/services/leaderboardDataService";
import { formatLeaderboardCutoffTime } from "@/features/teacher/leaderboard-config/constants";
import { normalizeLeaderboardConfig } from "@/features/teacher/leaderboard-config/services/leaderboardConfigServerService";
import { BoardRewardTierForm } from "@/features/teacher/leaderboard-config/types";
import {
  PeriodType,
  StudentClassOption,
  StudentLeaderboardPayload,
  TopCoinStudent,
  TopProgressStudent,
} from "../types";

export interface GetStudentLeaderboardServerOptions {
  period?: PeriodType;
  /** Chỉ có tác dụng khi session.role === ADMIN */
  classId?: string | null;
}

interface LeaderboardSnapshotRow {
  student_id: string;
  class_id: string;
  monthly_earned_coins: number;
  rank_coins: number | null;
  bonus_rank_coins: number;
  delta_coins: number;
  progress_group: "leaders" | "risers" | null;
  rank_progress: number | null;
  bonus_progress_coins: number;
  prev_month_coins: number;
  prev_month_rank: number | null;
  completed_missions_count: number;
  total_missions_count: number;
  closed_at: string | null;
}

function resolveTierBonus(
  rank: number,
  tier: BoardRewardTierForm
): number | undefined {
  if (rank === 1 && tier.top1Coins > 0) return tier.top1Coins;
  if (rank === 2 && tier.top2Coins > 0) return tier.top2Coins;
  if (rank === 3 && tier.top3Coins > 0) return tier.top3Coins;
  return undefined;
}

function buildEmptyStudentPayload(params: {
  period: PeriodType;
  targetMonth: number;
  targetYear: number;
  cutoffTime: string;
  canSelectClass: boolean;
  selectedClassId: string;
  selectedClassLabel: string;
  availableClasses: StudentClassOption[];
  rewardConfig: StudentLeaderboardPayload["rewardConfig"];
}): StudentLeaderboardPayload {
  const {
    period,
    targetMonth,
    targetYear,
    cutoffTime,
    canSelectClass,
    selectedClassId,
    selectedClassLabel,
    availableClasses,
    rewardConfig,
  } = params;
  const paddedMonth = String(targetMonth).padStart(2, "0");
  const isClosed = period === "previous_month";

  return {
    period,
    periodLabel:
      period === "current_month"
        ? `Tháng ${paddedMonth}/${targetYear}`
        : `Tháng ${paddedMonth}/${targetYear}`,
    month: targetMonth,
    year: targetYear,
    previousMonthLabel: null,
    hasPreviousMonthData: false,
    isClosed,
    cutoffTime,
    footerNote: isClosed
      ? `Kỳ xếp hạng tháng ${paddedMonth}/${targetYear} đã kết thúc lúc ${cutoffTime}.`
      : `BXH sẽ chốt top vào lúc ${cutoffTime}!`,
    canSelectClass,
    selectedClassId,
    selectedClassLabel,
    availableClasses,
    topCoins: [],
    progressLeaders: [],
    progressRisers: [],
    rewardConfig,
  };
}

/**
 * Server Service: Nạp dữ liệu 3 Bảng xếp hạng thi đua cho Cổng Học Sinh
 * - Học sinh: Luôn xem đúng lớp mình đang theo học (`users.class_id`), không thể đổi lớp.
 * - Admin: Được cấp danh sách lớp và chọn lớp bất kỳ để test UI.
 * - Tái sử dụng 100% tiêu chí tính xu học tập (`missions_coins + bonus_coins`, loại trừ `wheel_coins`)
 *   và thuật toán chia 3 bảng xếp hạng từ `computeThreeLeaderboards`.
 */
export async function getStudentLeaderboardServer(
  session: AuthTokenPayload,
  options?: GetStudentLeaderboardServerOptions
): Promise<StudentLeaderboardPayload> {
  const period: PeriodType =
    options?.period === "previous_month" ? "previous_month" : "current_month";
  const currentVN = getCurrentVietnamMonthYear();
  const target =
    period === "previous_month"
      ? getPreviousMonthYear(currentVN.month, currentVN.year)
      : currentVN;

  const targetMonth = target.month;
  const targetYear = target.year;
  const prev = getPreviousMonthYear(targetMonth, targetYear);
  const paddedMonth = String(targetMonth).padStart(2, "0");
  const paddedPrevMonth = String(prev.month).padStart(2, "0");
  const previousMonthLabel = `Tháng ${paddedPrevMonth}/${prev.year}`;

  const isHighPrivilege =
    session.role === UserRole.ADMIN ||
    session.role === UserRole.SUPER_TEACHER;
  const canSelectClass =
    isHighPrivilege || session.role === UserRole.TEACHER;

  // Đọc cấu hình lịch chốt & mức thưởng Top 1/2/3 của cả 3 bảng từ RAM cache server (0ms)
  const rawRewardSetting = await getSystemSetting<
    Partial<MonthlyRewardSettingConfig>
  >("monthly_reward_setting");
  const leaderboardConfig = normalizeLeaderboardConfig(rawRewardSetting);
  const cutoffTime = formatLeaderboardCutoffTime(
    targetMonth,
    targetYear,
    leaderboardConfig
  );
  const rewardConfig = {
    top1BonusCoins: leaderboardConfig.boards.top_coins.top1Coins,
    top2BonusCoins: leaderboardConfig.boards.top_coins.top2Coins,
    top3BonusCoins: leaderboardConfig.boards.top_coins.top3Coins,
  };

  let availableClasses: StudentClassOption[] = [];
  let targetClassId = "";
  let selectedClassLabel = "Lớp của bạn";

  try {
    // 1. Xác định phạm vi lớp theo đúng quyền của tài khoản đang đăng nhập
    if (isHighPrivilege) {
      const { data: classesData } = await supabase
        .from("classes")
        .select("id, class_name")
        .eq("is_deleted", false)
        .order("class_name", { ascending: true });

      const classList = (classesData ?? []) as {
        id: string;
        class_name: string;
      }[];

      availableClasses = [
        { id: "all", label: "Tất cả các lớp" },
        ...classList.map((c) => ({ id: c.id, label: c.class_name })),
      ];

      const requested = options?.classId?.trim();
      if (
        requested === "all" ||
        (requested && classList.some((c) => c.id === requested))
      ) {
        targetClassId = requested;
      } else if (classList.length > 0) {
        targetClassId = classList[0].id;
      } else {
        targetClassId = "all";
      }

      selectedClassLabel =
        availableClasses.find((c) => c.id === targetClassId)?.label ??
        "Tất cả các lớp";
    } else if (session.role === UserRole.TEACHER) {
      const assignedClasses = await getMyAssignedClassesServer(session);
      if (assignedClasses.length === 0) {
        return buildEmptyStudentPayload({
          period,
          targetMonth,
          targetYear,
          cutoffTime,
          canSelectClass: true,
          selectedClassId: "",
          selectedClassLabel: "Chưa có lớp",
          availableClasses: [],
          rewardConfig,
        });
      }

      availableClasses = assignedClasses.map((c) => ({
        id: c.id,
        label: c.class_name,
      }));

      const requested = options?.classId?.trim();
      if (requested && assignedClasses.some((c) => c.id === requested)) {
        targetClassId = requested;
      } else {
        targetClassId = assignedClasses[0].id;
      }

      selectedClassLabel =
        availableClasses.find((c) => c.id === targetClassId)?.label ??
        assignedClasses[0].class_name;
    } else {
      // Học sinh: chỉ xem đúng lớp của mình, ẩn select lớp và badge lớp
      const { data: studentUser } = await supabase
        .from("users")
        .select("class_id")
        .eq("id", session.userId)
        .maybeSingle();

      const studentClassId = (studentUser as { class_id: string | null } | null)
        ?.class_id;

      if (!studentClassId) {
        return buildEmptyStudentPayload({
          period,
          targetMonth,
          targetYear,
          cutoffTime,
          canSelectClass: false,
          selectedClassId: "",
          selectedClassLabel: "Chưa xếp lớp",
          availableClasses: [],
          rewardConfig,
        });
      }

      targetClassId = studentClassId;

      const { data: classInfo } = await supabase
        .from("classes")
        .select("class_name")
        .eq("id", studentClassId)
        .maybeSingle();

      selectedClassLabel =
        (classInfo as { class_name: string } | null)?.class_name ||
        "Lớp của bạn";
    }

    // 2. Ưu tiên đọc Snapshot bất biến nếu lớp & tháng này đã được chốt sổ trong `monthly_leaderboard`
    if (targetClassId && targetClassId !== "all") {
      const { data: snapshotRows, error: snapshotError } = await supabase
        .from("monthly_leaderboard")
        .select(
          "student_id, class_id, monthly_earned_coins, rank_coins, bonus_rank_coins, delta_coins, progress_group, rank_progress, bonus_progress_coins, prev_month_coins, prev_month_rank, completed_missions_count, total_missions_count, closed_at"
        )
        .eq("month", targetMonth)
        .eq("year", targetYear)
        .eq("class_id", targetClassId);

      if (!snapshotError && snapshotRows && snapshotRows.length > 0) {
        const rows = snapshotRows as LeaderboardSnapshotRow[];
        const studentIds = Array.from(new Set(rows.map((r) => r.student_id)));

        const { data: usersData } = await supabase
          .from("users")
          .select("id, full_name, avatar_url")
          .in("id", studentIds);

        const userMap = new Map<
          string,
          { full_name: string; avatar_url: string | null }
        >();
        for (const u of (usersData ?? []) as {
          id: string;
          full_name: string;
          avatar_url: string | null;
        }[]) {
          userMap.set(u.id, {
            full_name: u.full_name,
            avatar_url: u.avatar_url,
          });
        }

        const hasPreviousMonthData = rows.some(
          (r) => r.progress_group !== null
        );

        const sortedCoins = [...rows].sort((a, b) => {
          const rankA = a.rank_coins ?? Number.MAX_SAFE_INTEGER;
          const rankB = b.rank_coins ?? Number.MAX_SAFE_INTEGER;
          if (rankA !== rankB) return rankA - rankB;
          return b.monthly_earned_coins - a.monthly_earned_coins;
        });

        const topCoins: TopCoinStudent[] = sortedCoins.map((r, idx) => {
          const rank = r.rank_coins ?? idx + 1;
          const user = userMap.get(r.student_id);
          const bonus =
            r.bonus_rank_coins > 0
              ? r.bonus_rank_coins
              : r.monthly_earned_coins > 0
                ? resolveTierBonus(rank, leaderboardConfig.boards.top_coins)
                : undefined;

          return {
            id: r.student_id,
            rank,
            name: user?.full_name || "Học sinh",
            avatarId: user?.avatar_url || "/avatar-chibi/male-1.webp",
            coins: r.monthly_earned_coins,
            prevMonthCoins: hasPreviousMonthData ? r.prev_month_coins : null,
            deltaCoins: hasPreviousMonthData ? r.delta_coins : null,
            completedMissionsCount: r.completed_missions_count,
            totalMissionsCount: r.total_missions_count,
            bonusCoins: bonus,
            isCurrentUser: r.student_id === session.userId,
            classGroup: selectedClassLabel,
          };
        });

        const mapProgressRow = (
          r: LeaderboardSnapshotRow,
          idx: number,
          group: "leaders" | "risers"
        ): TopProgressStudent => {
          const rank = r.rank_progress ?? idx + 1;
          const user = userMap.get(r.student_id);
          const isNewStudent = r.prev_month_rank === 0 || r.prev_month_rank === null;
          const isImproved = !isNewStudent && r.delta_coins > 0;
          const groupTier =
            group === "leaders"
              ? leaderboardConfig.boards.progress_leaders
              : leaderboardConfig.boards.progress_risers;
          const bonus =
            r.bonus_progress_coins > 0
              ? r.bonus_progress_coins
              : isImproved
                ? resolveTierBonus(rank, groupTier)
                : undefined;

          return {
            id: r.student_id,
            rank,
            group,
            name: user?.full_name || "Học sinh",
            avatarId: user?.avatar_url || "/avatar-chibi/male-1.webp",
            prevMonthRank: r.prev_month_rank ?? 0,
            prevMonthCoins: r.prev_month_coins,
            currentMonthCoins: r.monthly_earned_coins,
            deltaCoins: r.delta_coins,
            completedMissionsCount: r.completed_missions_count,
            totalMissionsCount: r.total_missions_count,
            isImproved,
            isNewStudent,
            bonusCoins: bonus,
            isCurrentUser: r.student_id === session.userId,
            classGroup: selectedClassLabel,
          };
        };

        const progressLeaders = rows
          .filter((r) => r.progress_group === "leaders")
          .sort((a, b) => (a.rank_progress ?? 999) - (b.rank_progress ?? 999))
          .map((r, idx) => mapProgressRow(r, idx, "leaders"));

        const progressRisers = rows
          .filter((r) => r.progress_group === "risers")
          .sort((a, b) => (a.rank_progress ?? 999) - (b.rank_progress ?? 999))
          .map((r, idx) => mapProgressRow(r, idx, "risers"));

        return {
          period,
          periodLabel: `Tháng ${paddedMonth}/${targetYear}`,
          month: targetMonth,
          year: targetYear,
          previousMonthLabel: hasPreviousMonthData ? previousMonthLabel : null,
          hasPreviousMonthData,
          isClosed: true,
          cutoffTime,
          footerNote: `Đã chốt top vào lúc ${cutoffTime}. Thưởng xu đã được tổng kết cho các bạn xuất sắc!`,
          canSelectClass,
          selectedClassId: targetClassId,
          selectedClassLabel,
          availableClasses,
          topCoins,
          progressLeaders,
          progressRisers,
          rewardConfig,
        };
      }
    }

    // 3. Nếu chưa chốt sổ: đọc real-time dùng chung qua shared leaderboardDataService
    const { isEmpty, computed } = await computeLiveMonthlyLeaderboard({
      targetMonth,
      targetYear,
      monthLabel: `Tháng ${paddedMonth}/${targetYear}`,
      previousMonthLabel,
      classId: targetClassId,
    });

    if (isEmpty) {
      return buildEmptyStudentPayload({
        period,
        targetMonth,
        targetYear,
        cutoffTime,
        canSelectClass,
        selectedClassId: targetClassId,
        selectedClassLabel,
        availableClasses,
        rewardConfig,
      });
    }

    const topCoins: TopCoinStudent[] = computed.topCoinsBoard.map((item) => ({
      id: item.studentId,
      rank: item.rank,
      name: item.fullName,
      avatarId: item.avatarUrl,
      coins: item.currentMonthCoins,
      prevMonthCoins: item.prevMonthCoins,
      deltaCoins: item.deltaCoins,
      completedMissionsCount: item.completedMissionsCount,
      totalMissionsCount: item.totalMissionsCount,
      bonusCoins:
        item.currentMonthCoins > 0
          ? resolveTierBonus(item.rank, leaderboardConfig.boards.top_coins)
          : undefined,
      isCurrentUser: item.studentId === session.userId,
      classGroup: item.className,
    }));

    const mapComputedProgress = (
      item: (typeof computed.progressLeadersBoard)[number]
    ): TopProgressStudent => {
      const groupTier =
        item.group === "leaders"
          ? leaderboardConfig.boards.progress_leaders
          : leaderboardConfig.boards.progress_risers;
      return {
        id: item.studentId,
        rank: item.rank,
        group: item.group,
        name: item.fullName,
        avatarId: item.avatarUrl,
        prevMonthRank: item.prevMonthRank,
        prevMonthCoins: item.prevMonthCoins,
        currentMonthCoins: item.currentMonthCoins,
        deltaCoins: item.deltaCoins,
        completedMissionsCount: item.completedMissionsCount,
        totalMissionsCount: item.totalMissionsCount,
        isImproved: item.isImproved,
        isNewStudent: item.isNewStudent,
        bonusCoins:
          item.isImproved && !item.isNewStudent
            ? resolveTierBonus(item.rank, groupTier)
            : undefined,
        isCurrentUser: item.studentId === session.userId,
        classGroup: item.className,
      };
    };

    const isClosed = period === "previous_month";

    return {
      period,
      periodLabel: `Tháng ${paddedMonth}/${targetYear}`,
      month: targetMonth,
      year: targetYear,
      previousMonthLabel: computed.hasPreviousMonthData
        ? previousMonthLabel
        : null,
      hasPreviousMonthData: computed.hasPreviousMonthData,
      isClosed,
      cutoffTime,
      footerNote: isClosed
        ? `Kết quả kỳ xếp hạng tháng ${paddedMonth}/${targetYear} (chốt lúc ${cutoffTime}).`
        : `BXH sẽ chốt top vào lúc ${cutoffTime}!`,
      canSelectClass,
      selectedClassId: targetClassId,
      selectedClassLabel,
      availableClasses,
      topCoins,
      progressLeaders: computed.progressLeadersBoard.map(mapComputedProgress),
      progressRisers: computed.progressRisersBoard.map(mapComputedProgress),
      rewardConfig,
    };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "[StudentLeaderboardServer] Lỗi ngoại lệ getStudentLeaderboardServer:",
      error.message
    );
    return buildEmptyStudentPayload({
      period,
      targetMonth,
      targetYear,
      cutoffTime,
      canSelectClass,
      selectedClassId: targetClassId,
      selectedClassLabel,
      availableClasses,
      rewardConfig,
    });
  }
}
