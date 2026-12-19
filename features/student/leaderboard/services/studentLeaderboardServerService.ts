import { supabase } from "@/lib/supabase/db";
import { AuthTokenPayload } from "@/lib/auth/jwt";
import { getCurrentVietnamMonthYear, getPreviousMonthYear } from "@/lib/date";
import { logServerError } from "@/lib/utils";
import { getSystemSetting } from "@/lib/system/serverConfig";
import { UserRole } from "@/constants/auth";
import { MonthlyRewardSettingConfig } from "@/types/systemConfig";
import { getMyAssignedClassesServer } from "@/features/teacher/class-management/services/classServerService";
import {
  computeLiveMonthlyLeaderboard,
  getClosedMonthlyLeaderboard,
} from "@/features/shared/leaderboard/services/leaderboardDataService";
import { ComputedLeaderboardData } from "@/features/teacher/leaderboard/types";
import {
  formatLeaderboardCutoffTime,
  LEADERBOARD_CONFIG_DB_KEY,
} from "@/features/teacher/leaderboard-config/constants";
import { normalizeLeaderboardConfig } from "@/features/teacher/leaderboard-config/services/leaderboardConfigServerService";
import {
  BoardRewardTierForm,
  LeaderboardConfigFormState,
} from "@/features/teacher/leaderboard-config/types";
import {
  PeriodType,
  StudentClassOption,
  StudentLeaderboardPayload,
  TopCoinStudent,
  TopProgressStudent,
} from "../types";

export interface GetStudentLeaderboardServerOptions {
  period?: PeriodType;
  /** Chỉ có tác dụng khi session.role === ADMIN / SUPER_TEACHER / TEACHER */
  classId?: string | null;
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
    periodLabel: `Tháng ${paddedMonth}/${targetYear}`,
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
 * Helper dùng chung chuyển đổi `ComputedLeaderboardData` (từ cả Snapshot lẫn Live RPC)
 * sang `StudentLeaderboardPayload` (tránh lặp code mapping giữa 2 nhánh).
 */
function buildStudentPayloadFromComputed(params: {
  computed: ComputedLeaderboardData;
  currentUserId: string;
  period: PeriodType;
  targetMonth: number;
  targetYear: number;
  previousMonthLabel: string;
  isSnapshotClosed: boolean;
  cutoffTime: string;
  canSelectClass: boolean;
  selectedClassId: string;
  selectedClassLabel: string;
  availableClasses: StudentClassOption[];
  leaderboardConfig: LeaderboardConfigFormState;
  rewardConfig: StudentLeaderboardPayload["rewardConfig"];
}): StudentLeaderboardPayload {
  const {
    computed,
    currentUserId,
    period,
    targetMonth,
    targetYear,
    previousMonthLabel,
    isSnapshotClosed,
    cutoffTime,
    canSelectClass,
    selectedClassId,
    selectedClassLabel,
    availableClasses,
    leaderboardConfig,
    rewardConfig,
  } = params;

  const paddedMonth = String(targetMonth).padStart(2, "0");
  const useSingleClassLabel = Boolean(selectedClassId && selectedClassId !== "all");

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
      item.bonusCoins && item.bonusCoins > 0
        ? item.bonusCoins
        : item.currentMonthCoins > 0
          ? resolveTierBonus(item.rank, leaderboardConfig.boards.top_coins)
          : undefined,
    isCurrentUser: item.studentId === currentUserId,
    classGroup: useSingleClassLabel ? selectedClassLabel : item.className,
  }));

  const mapProgressEntry = (
    item: ComputedLeaderboardData["progressLeadersBoard"][number]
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
        item.bonusCoins && item.bonusCoins > 0
          ? item.bonusCoins
          : item.isImproved && !item.isNewStudent
            ? resolveTierBonus(item.rank, groupTier)
            : undefined,
      isCurrentUser: item.studentId === currentUserId,
      classGroup: useSingleClassLabel ? selectedClassLabel : item.className,
    };
  };

  const isClosed = isSnapshotClosed || period === "previous_month";
  const footerNote = isSnapshotClosed
    ? `Đã chốt top vào lúc ${cutoffTime}. Thưởng xu đã được tổng kết cho các bạn xuất sắc!`
    : isClosed
      ? `Kết quả kỳ xếp hạng tháng ${paddedMonth}/${targetYear} (chốt lúc ${cutoffTime}).`
      : `BXH sẽ chốt top vào lúc ${cutoffTime}!`;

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
    footerNote,
    canSelectClass,
    selectedClassId,
    selectedClassLabel,
    availableClasses,
    topCoins,
    progressLeaders: computed.progressLeadersBoard.map(mapProgressEntry),
    progressRisers: computed.progressRisersBoard.map(mapProgressEntry),
    rewardConfig,
  };
}

/**
 * Server Service: Nạp dữ liệu 3 Bảng xếp hạng thi đua cho Cổng Học Sinh
 * - Tái sử dụng 100% `getClosedMonthlyLeaderboard` (Snapshot) & `computeLiveMonthlyLeaderboard` (RPC)
 *   dùng chung với Cổng Giáo Viên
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

  const rawRewardSetting = await getSystemSetting<
    Partial<MonthlyRewardSettingConfig>
  >(LEADERBOARD_CONFIG_DB_KEY);
  const leaderboardConfig = normalizeLeaderboardConfig(rawRewardSetting);
  const cutoffTime = formatLeaderboardCutoffTime(
    targetMonth,
    targetYear,
    leaderboardConfig
  );
  const rewardConfig: StudentLeaderboardPayload["rewardConfig"] = {
    top1BonusCoins: leaderboardConfig.boards.top_coins.top1Coins,
    top2BonusCoins: leaderboardConfig.boards.top_coins.top2Coins,
    top3BonusCoins: leaderboardConfig.boards.top_coins.top3Coins,
    boards: leaderboardConfig.boards,
  };

  let availableClasses: StudentClassOption[] = [];
  let targetClassId = "";
  let selectedClassLabel = "Lớp của con";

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
      const { data: studentUser } = await supabase
        .from("users")
        .select("class_id")
        .eq("id", session.userId)
        .maybeSingle();

      const studentClassId = (
        studentUser as { class_id: string | null } | null
      )?.class_id;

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
        "Lớp của con";
    }

    // 2. Ưu tiên đọc Snapshot bất biến nếu lớp & tháng này đã được chốt sổ
    if (targetClassId && targetClassId !== "all") {
      const closedSnapshot = await getClosedMonthlyLeaderboard({
        classId: targetClassId,
        targetMonth,
        targetYear,
        fallbackClassName: selectedClassLabel,
      });

      if (closedSnapshot) {
        return buildStudentPayloadFromComputed({
          computed: closedSnapshot.computed,
          currentUserId: session.userId,
          period,
          targetMonth,
          targetYear,
          previousMonthLabel,
          isSnapshotClosed: true,
          cutoffTime,
          canSelectClass,
          selectedClassId: targetClassId,
          selectedClassLabel,
          availableClasses,
          leaderboardConfig,
          rewardConfig,
        });
      }
    }

    // 3. Nếu chưa chốt sổ: đọc real-time dùng chung qua shared leaderboardDataService (1 RPC)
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

    return buildStudentPayloadFromComputed({
      computed,
      currentUserId: session.userId,
      period,
      targetMonth,
      targetYear,
      previousMonthLabel,
      isSnapshotClosed: false,
      cutoffTime,
      canSelectClass,
      selectedClassId: targetClassId,
      selectedClassLabel,
      availableClasses,
      leaderboardConfig,
      rewardConfig,
    });
  } catch (err: unknown) {
    logServerError(
      "[StudentLeaderboardServer] Lỗi ngoại lệ getStudentLeaderboardServer:",
      err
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
