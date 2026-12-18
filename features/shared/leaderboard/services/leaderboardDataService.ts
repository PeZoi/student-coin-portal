import { supabase } from "@/lib/supabase/db";
import {
  getCurrentVietnamMonthYear,
  getMonthStartVietnamISO,
  getNextMonthYear,
  getPreviousMonthYear,
} from "@/lib/date";
import { logServerError } from "@/lib/utils";
import {
  DEFAULT_LEADERBOARD_AVATAR,
  formatMonthKey,
} from "@/features/teacher/leaderboard/constants";
import {
  ComputedLeaderboardData,
  MonthlyLeaderboardDataset,
  ProgressRankEntry,
  RawStudentMonthPerformance,
  StudentMonthlyLeaderboardSummary,
  TopCoinsRankEntry,
} from "@/features/teacher/leaderboard/types";
import { computeThreeLeaderboards } from "@/features/teacher/leaderboard/utils/rankingCalculator";

interface LiveLeaderboardRawRow {
  student_id: string;
  full_name: string;
  avatar_url: string | null;
  class_id: string | null;
  class_name: string;
  created_at: string | null;
  curr_academic_coins: number;
  prev_academic_coins: number;
  completed_missions_count: number;
  prev_completed_missions_count?: number;
  last_academic_coin_at: string | null;
  prev_last_academic_coin_at?: string | null;
  prev_snapshot_rank?: number | null;
}

interface LeaderboardSnapshotRow {
  student_id: string;
  class_id: string;
  monthly_earned_coins: number;
  rank_coins: number | null;
  bonus_rank_coins: number | null;
  delta_coins: number;
  progress_group: "leaders" | "risers" | null;
  rank_progress: number | null;
  bonus_progress_coins: number | null;
  prev_month_coins: number;
  prev_month_rank: number | null;
  completed_missions_count: number;
  total_missions_count: number;
  closed_at: string | null;
}

export interface ClosedMonthlyLeaderboardResult {
  closedAt: string | null;
  computed: ComputedLeaderboardData;
}

export interface ComputeLiveLeaderboardParams {
  targetMonth: number;
  targetYear: number;
  monthLabel: string;
  previousMonthLabel: string;
  /** ID lớp cụ thể cần lọc ("all" hoặc null/undefined = tất cả trong phạm vi cho phép) */
  classId?: string | null;
  /** Danh sách lớp được phép xem (dành cho giáo viên thường khi chọn "all") */
  allowedClassIds?: string[] | null;
}

export interface ComputeLiveLeaderboardResult {
  isEmpty: boolean;
  dataset: MonthlyLeaderboardDataset;
  computed: ComputedLeaderboardData;
}

/**
 * Shared Server Service: Đọc & dựng 3 Bảng xếp hạng từ Snapshot đã chốt sổ (`monthly_leaderboard`)
 * - Dùng chung cho cả Cổng Giáo Viên và Cổng Học Sinh (tránh trùng lặp query & mapping logic)
 * - Trả về `null` nếu lớp & tháng này chưa được chốt sổ
 */
export async function getClosedMonthlyLeaderboard(params: {
  classId: string;
  targetMonth: number;
  targetYear: number;
  fallbackClassName?: string;
}): Promise<ClosedMonthlyLeaderboardResult | null> {
  const { classId, targetMonth, targetYear, fallbackClassName = "Lớp học" } =
    params;

  if (!classId || classId === "all") {
    return null;
  }

  const { data: snapshotRows, error: snapshotError } = await supabase
    .from("monthly_leaderboard")
    .select(
      "student_id, class_id, monthly_earned_coins, rank_coins, bonus_rank_coins, delta_coins, progress_group, rank_progress, bonus_progress_coins, prev_month_coins, prev_month_rank, completed_missions_count, total_missions_count, closed_at"
    )
    .eq("month", targetMonth)
    .eq("year", targetYear)
    .eq("class_id", classId);

  if (snapshotError || !snapshotRows || snapshotRows.length === 0) {
    return null;
  }

  const rows = snapshotRows as LeaderboardSnapshotRow[];
  const studentIds = Array.from(new Set(rows.map((r) => r.student_id)));
  const classIds = Array.from(new Set(rows.map((r) => r.class_id)));

  const [usersRes, classesRes] = await Promise.all([
    studentIds.length > 0
      ? supabase
          .from("users")
          .select("id, full_name, avatar_url")
          .in("id", studentIds)
      : Promise.resolve({
          data: [] as {
            id: string;
            full_name: string;
            avatar_url: string | null;
          }[],
        }),
    classIds.length > 0
      ? supabase.from("classes").select("id, class_name").in("id", classIds)
      : Promise.resolve({ data: [] as { id: string; class_name: string }[] }),
  ]);

  const userMap = new Map<
    string,
    { full_name: string; avatar_url: string | null }
  >();
  for (const u of (usersRes.data ?? []) as {
    id: string;
    full_name: string;
    avatar_url: string | null;
  }[]) {
    userMap.set(u.id, { full_name: u.full_name, avatar_url: u.avatar_url });
  }

  const classMap = new Map<string, string>();
  for (const c of (classesRes.data ?? []) as {
    id: string;
    class_name: string;
  }[]) {
    classMap.set(c.id, c.class_name);
  }

  const hasPreviousMonthData = rows.some((r) => r.progress_group !== null);

  const sortedTopCoins = [...rows].sort((a, b) => {
    const rankA = a.rank_coins ?? Number.MAX_SAFE_INTEGER;
    const rankB = b.rank_coins ?? Number.MAX_SAFE_INTEGER;
    if (rankA !== rankB) return rankA - rankB;
    return b.monthly_earned_coins - a.monthly_earned_coins;
  });

  const topCoinsBoard: TopCoinsRankEntry[] = sortedTopCoins.map((r, idx) => {
    const user = userMap.get(r.student_id);
    const bonusRank = Number(r.bonus_rank_coins) || 0;
    return {
      rank: r.rank_coins ?? idx + 1,
      studentId: r.student_id,
      fullName: user?.full_name || "Học sinh",
      avatarUrl: user?.avatar_url || DEFAULT_LEADERBOARD_AVATAR,
      className: classMap.get(r.class_id) || fallbackClassName,
      currentMonthCoins: r.monthly_earned_coins,
      prevMonthCoins: hasPreviousMonthData ? r.prev_month_coins : null,
      deltaCoins: hasPreviousMonthData ? r.delta_coins : null,
      completedMissionsCount: r.completed_missions_count,
      totalMissionsCount: r.total_missions_count,
      ...(bonusRank > 0 ? { bonusCoins: bonusRank } : {}),
    };
  });

  const toProgressEntry = (
    r: LeaderboardSnapshotRow,
    idx: number,
    group: "leaders" | "risers"
  ): ProgressRankEntry => {
    const user = userMap.get(r.student_id);
    const isNewStudent = r.prev_month_rank === 0 || r.prev_month_rank === null;
    const isImproved = !isNewStudent && r.delta_coins > 0;
    const bonusProgress = Number(r.bonus_progress_coins) || 0;

    return {
      rank: r.rank_progress ?? idx + 1,
      group,
      studentId: r.student_id,
      fullName: user?.full_name || "Học sinh",
      avatarUrl: user?.avatar_url || DEFAULT_LEADERBOARD_AVATAR,
      className: classMap.get(r.class_id) || fallbackClassName,
      prevMonthRank: r.prev_month_rank ?? 0,
      prevMonthCoins: r.prev_month_coins,
      currentMonthCoins: r.monthly_earned_coins,
      deltaCoins: r.delta_coins,
      completedMissionsCount: r.completed_missions_count,
      totalMissionsCount: r.total_missions_count,
      isImproved,
      isNewStudent,
      ...(bonusProgress > 0 ? { bonusCoins: bonusProgress } : {}),
    };
  };

  const progressLeadersBoard = rows
    .filter((r) => r.progress_group === "leaders")
    .sort(
      (a, b) =>
        (a.rank_progress ?? Number.MAX_SAFE_INTEGER) -
        (b.rank_progress ?? Number.MAX_SAFE_INTEGER)
    )
    .map((r, idx) => toProgressEntry(r, idx, "leaders"));

  const progressRisersBoard = rows
    .filter((r) => r.progress_group === "risers")
    .sort(
      (a, b) =>
        (a.rank_progress ?? Number.MAX_SAFE_INTEGER) -
        (b.rank_progress ?? Number.MAX_SAFE_INTEGER)
    )
    .map((r, idx) => toProgressEntry(r, idx, "risers"));

  let totalEarnedCoins = 0;
  let improvedStudentsCount = 0;
  let latestClosedAt: string | null = null;

  for (const r of rows) {
    totalEarnedCoins += r.monthly_earned_coins;
    if (
      hasPreviousMonthData &&
      r.prev_month_rank !== 0 &&
      r.prev_month_rank !== null &&
      r.delta_coins > 0
    ) {
      improvedStudentsCount += 1;
    }
    if (r.closed_at && (!latestClosedAt || r.closed_at > latestClosedAt)) {
      latestClosedAt = r.closed_at;
    }
  }

  return {
    closedAt: latestClosedAt,
    computed: {
      hasPreviousMonthData,
      totalStudents: rows.length,
      totalEarnedCoins,
      improvedStudentsCount,
      leadersGroupCount: progressLeadersBoard.length,
      risersGroupCount: progressRisersBoard.length,
      topCoinsBoard,
      progressLeadersBoard,
      progressRisersBoard,
    },
  };
}

/**
 * Helper thuần xây dựng MonthlyLeaderboardDataset từ mảng JSONB trả về bởi RPC
 */
function buildMonthlyDatasetFromRpcRows(params: {
  rows: LiveLeaderboardRawRow[];
  monthKey: string;
  monthLabel: string;
  previousMonthLabel: string;
  currMonthStartISO: string;
}): MonthlyLeaderboardDataset {
  const { rows, monthKey, monthLabel, previousMonthLabel, currMonthStartISO } =
    params;

  const currMonthStartMs = new Date(currMonthStartISO).getTime();
  let totalPrevMonthCoins = 0;

  const rawPerformances: RawStudentMonthPerformance[] = rows.map((row) => {
    const prevCoins = Number(row.prev_academic_coins) || 0;
    totalPrevMonthCoins += prevCoins;

    const isNewStudent = Boolean(
      row.created_at && new Date(row.created_at).getTime() >= currMonthStartMs
    );

    return {
      studentId: row.student_id,
      fullName: row.full_name,
      avatarUrl: row.avatar_url || DEFAULT_LEADERBOARD_AVATAR,
      className: row.class_name || "Lớp học",
      currentMonthCoins: Number(row.curr_academic_coins) || 0,
      prevMonthCoins: prevCoins,
      completedMissionsCount: Number(row.completed_missions_count) || 0,
      totalMissionsCount: 0,
      prevCompletedMissionsCount:
        Number(row.prev_completed_missions_count) || 0,
      prevLastAcademicCoinAt: row.prev_last_academic_coin_at ?? null,
      prevSnapshotRank:
        typeof row.prev_snapshot_rank === "number"
          ? row.prev_snapshot_rank
          : null,
      lastAcademicCoinAt: row.last_academic_coin_at ?? null,
      isNewStudent,
    };
  });

  const hasPreviousMonthData = totalPrevMonthCoins > 0;

  return {
    monthKey,
    label: monthLabel,
    hasPreviousMonthData,
    previousMonthLabel: hasPreviousMonthData ? previousMonthLabel : null,
    students: rawPerformances,
  };
}

/**
 * Helper truy vấn ĐÚNG 1 RPC duy nhất (`get_live_monthly_leaderboard_raw`):
 * - Range-scan sargable trên `coin_transactions` & `student_missions` (chỉ quét đúng 2 tháng liên tiếp)
 * - Trả về đầy đủ `prev_completed_missions_count`, `prev_last_academic_coin_at` và `prev_snapshot_rank`
 *   để phân nhóm Tiến bộ khớp 100% và cố định theo Top Xu tháng trước
 */
async function fetchLiveLeaderboardRawRows(params: {
  targetMonth: number;
  targetYear: number;
  classId?: string | null;
  allowedClassIds?: string[] | null;
}): Promise<{
  rows: LiveLeaderboardRawRow[];
  currMonthStartISO: string;
  hasError: boolean;
}> {
  const { targetMonth, targetYear, classId, allowedClassIds } = params;
  const prev = getPreviousMonthYear(targetMonth, targetYear);
  const next = getNextMonthYear(targetMonth, targetYear);

  const prevMonthStartISO = getMonthStartVietnamISO(prev.month, prev.year);
  const currMonthStartISO = getMonthStartVietnamISO(targetMonth, targetYear);
  const nextMonthStartISO = getMonthStartVietnamISO(next.month, next.year);

  const hasSpecificClass = Boolean(classId && classId !== "all");
  let targetClassIds: string[] | null = null;

  if (hasSpecificClass && classId) {
    targetClassIds = [classId];
  } else if (allowedClassIds !== undefined && allowedClassIds !== null) {
    if (allowedClassIds.length === 0) {
      return { rows: [], currMonthStartISO, hasError: false };
    }
    targetClassIds = allowedClassIds;
  }

  const { data, error } = await supabase.rpc(
    "get_live_monthly_leaderboard_raw",
    {
      p_curr_start: currMonthStartISO,
      p_curr_end: nextMonthStartISO,
      p_prev_start: prevMonthStartISO,
      p_class_ids: targetClassIds,
    }
  );

  if (error) {
    logServerError("Lỗi RPC get_live_monthly_leaderboard_raw:", error);
    return { rows: [], currMonthStartISO, hasError: true };
  }

  const rows = Array.isArray(data) ? (data as LiveLeaderboardRawRow[]) : [];
  return { rows, currMonthStartISO, hasError: false };
}

/**
 * Shared Server Service: Truy vấn real-time dữ liệu Bảng xếp hạng tháng qua 1 RPC tối ưu
 * (Dùng chung cho cả Teacher Leaderboard và Student Leaderboard)
 */
export async function computeLiveMonthlyLeaderboard(
  params: ComputeLiveLeaderboardParams
): Promise<ComputeLiveLeaderboardResult> {
  const {
    targetMonth,
    targetYear,
    monthLabel,
    previousMonthLabel,
    classId,
    allowedClassIds,
  } = params;

  const raw = await fetchLiveLeaderboardRawRows({
    targetMonth,
    targetYear,
    classId,
    allowedClassIds,
  });

  const monthKey = formatMonthKey(targetMonth, targetYear);

  if (raw.hasError || raw.rows.length === 0) {
    const emptyDataset: MonthlyLeaderboardDataset = {
      monthKey,
      label: monthLabel,
      hasPreviousMonthData: false,
      previousMonthLabel: null,
      students: [],
    };
    return {
      isEmpty: true,
      dataset: emptyDataset,
      computed: computeThreeLeaderboards(emptyDataset),
    };
  }

  const dataset = buildMonthlyDatasetFromRpcRows({
    rows: raw.rows,
    monthKey,
    monthLabel,
    previousMonthLabel,
    currMonthStartISO: raw.currMonthStartISO,
  });

  return {
    isEmpty: false,
    dataset,
    computed: computeThreeLeaderboards(dataset),
  };
}

/**
 * Shared Server Helper: Tổng hợp nhanh vị trí 2 BXH tháng hiện tại cho danh sách lớp học
 * - Tối ưu O(1): Chỉ tốn ĐÚNG 1 RPC call duy nhất cho mọi số lượng lớp, sau đó gom theo `class_id` trong RAM
 */
export async function getStudentMonthlyLeaderboardMapServer(
  classIds: string[]
): Promise<Map<string, StudentMonthlyLeaderboardSummary>> {
  const result = new Map<string, StudentMonthlyLeaderboardSummary>();
  const uniqueClassIds = Array.from(
    new Set(classIds.map((id) => id.trim()).filter(Boolean))
  );

  if (uniqueClassIds.length === 0) {
    return result;
  }

  const { month: targetMonth, year: targetYear } = getCurrentVietnamMonthYear();
  const raw = await fetchLiveLeaderboardRawRows({
    targetMonth,
    targetYear,
    allowedClassIds: uniqueClassIds,
  });

  if (raw.hasError || raw.rows.length === 0) {
    return result;
  }

  const monthKey = formatMonthKey(targetMonth, targetYear);

  const rowsByClass = new Map<string, LiveLeaderboardRawRow[]>();
  for (const row of raw.rows) {
    if (!row.class_id) continue;
    const list = rowsByClass.get(row.class_id);
    if (list) list.push(row);
    else rowsByClass.set(row.class_id, [row]);
  }

  for (const [, classRows] of rowsByClass) {
    const dataset = buildMonthlyDatasetFromRpcRows({
      rows: classRows,
      monthKey,
      monthLabel: "",
      previousMonthLabel: "",
      currMonthStartISO: raw.currMonthStartISO,
    });

    const computed = computeThreeLeaderboards(dataset);
    const topCoinsTotal = computed.topCoinsBoard.length;
    const leadersTotal = computed.progressLeadersBoard.length;
    const risersTotal = computed.progressRisersBoard.length;

    const progressMap = new Map<
      string,
      {
        group: "leaders" | "risers";
        rank: number;
        total: number;
        deltaCoins: number;
      }
    >();

    for (const entry of computed.progressLeadersBoard) {
      progressMap.set(entry.studentId, {
        group: "leaders",
        rank: entry.rank,
        total: leadersTotal,
        deltaCoins: entry.deltaCoins,
      });
    }

    for (const entry of computed.progressRisersBoard) {
      progressMap.set(entry.studentId, {
        group: "risers",
        rank: entry.rank,
        total: risersTotal,
        deltaCoins: entry.deltaCoins,
      });
    }

    for (const entry of computed.topCoinsBoard) {
      const progress = progressMap.get(entry.studentId);
      result.set(entry.studentId, {
        topCoinsRank: entry.rank,
        topCoinsTotal,
        monthlyEarnedCoins: entry.currentMonthCoins,
        progressGroup: progress?.group ?? null,
        progressRank: progress?.rank ?? null,
        progressTotal: progress?.total ?? 0,
        deltaCoins: progress?.deltaCoins ?? entry.deltaCoins,
      });
    }
  }

  return result;
}
