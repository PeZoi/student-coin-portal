import { supabase } from "@/lib/supabase/db";
import {
  getCurrentVietnamMonthYear,
  getMonthStartVietnamISO,
  getNextMonthYear,
  getPreviousMonthYear,
} from "@/lib/date";
import { UserRole } from "@/constants/auth";
import { formatMonthKey } from "@/features/teacher/leaderboard/constants";
import {
  ComputedLeaderboardData,
  MonthlyLeaderboardDataset,
  RawStudentMonthPerformance,
  StudentMonthlyLeaderboardSummary,
} from "@/features/teacher/leaderboard/types";
import { computeThreeLeaderboards } from "@/features/teacher/leaderboard/utils/rankingCalculator";

interface StudentRow {
  id: string;
  full_name: string;
  avatar_url: string | null;
  class_id: string | null;
  created_at: string | null;
}

interface LeaderboardViewRow {
  student_id: string;
  class_id?: string | null;
  month: number;
  year: number;
  missions_coins?: number;
  bonus_coins?: number;
  wheel_coins?: number;
  monthly_coins_earned: number;
  completed_missions_count: number;
  last_academic_coin_at?: string | null;
}

interface ClassRow {
  id: string;
  class_name: string;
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
 * Helper thuần xây dựng MonthlyLeaderboardDataset từ dữ liệu đã fetch (tái sử dụng cho cả 1 lớp & nhiều lớp)
 */
function buildMonthlyDatasetFromRaw(params: {
  students: StudentRow[];
  currRows: LeaderboardViewRow[];
  prevRows: LeaderboardViewRow[];
  classNameMap: Map<string, string>;
  monthKey: string;
  monthLabel: string;
  previousMonthLabel: string;
  currMonthStartISO: string;
}): MonthlyLeaderboardDataset {
  const {
    students,
    currRows,
    prevRows,
    classNameMap,
    monthKey,
    monthLabel,
    previousMonthLabel,
    currMonthStartISO,
  } = params;

  const studentIdSet = new Set(students.map((s) => s.id));

  // Chỉ tính xu học tập = missions_coins + bonus_coins (loại trừ wheel_coins may rủi)
  const currCoinsMap = new Map<string, number>();
  const currCompletedMap = new Map<string, number>();
  const currLastCoinAtMap = new Map<string, string | null>();
  for (const row of currRows) {
    if (!studentIdSet.has(row.student_id)) continue;
    const academicCoins =
      (Number(row.missions_coins) || 0) + (Number(row.bonus_coins) || 0);
    currCoinsMap.set(row.student_id, academicCoins);
    currCompletedMap.set(
      row.student_id,
      Number(row.completed_missions_count) || 0
    );
    currLastCoinAtMap.set(row.student_id, row.last_academic_coin_at ?? null);
  }

  const prevCoinsMap = new Map<string, number>();
  let totalPrevMonthCoins = 0;
  for (const row of prevRows) {
    if (!studentIdSet.has(row.student_id)) continue;
    const prevAcademicCoins =
      (Number(row.missions_coins) || 0) + (Number(row.bonus_coins) || 0);
    prevCoinsMap.set(row.student_id, prevAcademicCoins);
    totalPrevMonthCoins += prevAcademicCoins;
  }

  const currMonthStartMs = new Date(currMonthStartISO).getTime();
  const hasPreviousMonthData = totalPrevMonthCoins > 0;

  const rawPerformances: RawStudentMonthPerformance[] = students.map((s) => {
    const completedCount = currCompletedMap.get(s.id) ?? 0;
    const isNewStudent = Boolean(
      s.created_at && new Date(s.created_at).getTime() >= currMonthStartMs
    );

    return {
      studentId: s.id,
      fullName: s.full_name,
      avatarUrl: s.avatar_url || "/avatar-chibi/male-1.webp",
      className:
        (s.class_id ? classNameMap.get(s.class_id) : undefined) || "Lớp học",
      currentMonthCoins: currCoinsMap.get(s.id) ?? 0,
      prevMonthCoins: prevCoinsMap.get(s.id) ?? 0,
      completedMissionsCount: completedCount,
      totalMissionsCount: 0,
      lastAcademicCoinAt: currLastCoinAtMap.get(s.id) ?? null,
      isNewStudent,
    };
  });

  return {
    monthKey,
    label: monthLabel,
    hasPreviousMonthData,
    previousMonthLabel: hasPreviousMonthData ? previousMonthLabel : null,
    students: rawPerformances,
  };
}

/**
 * Helper truy vấn song song 1 lượt (4 queries cố định) từ Supabase
 */
async function fetchLeaderboardRawBatch(params: {
  targetMonth: number;
  targetYear: number;
  classId?: string | null;
  allowedClassIds?: string[] | null;
}) {
  const { targetMonth, targetYear, classId, allowedClassIds } = params;
  const prev = getPreviousMonthYear(targetMonth, targetYear);
  const next = getNextMonthYear(targetMonth, targetYear);
  const currMonthStartISO = getMonthStartVietnamISO(targetMonth, targetYear);
  const nextMonthStartISO = getMonthStartVietnamISO(next.month, next.year);

  const hasSpecificClass = Boolean(classId && classId !== "all");
  const hasAllowedScope = Boolean(
    !hasSpecificClass && allowedClassIds && allowedClassIds.length > 0
  );

  let studentsQuery = supabase
    .from("users")
    .select("id, full_name, avatar_url, class_id, created_at")
    .eq("role", UserRole.STUDENT)
    .eq("is_deleted", false)
    .eq("is_active", true)
    .lt("created_at", nextMonthStartISO)
    .limit(5000);

  let currViewQuery = supabase
    .from("v_student_monthly_leaderboard")
    .select(
      "student_id, class_id, month, year, missions_coins, bonus_coins, wheel_coins, monthly_coins_earned, completed_missions_count, last_academic_coin_at"
    )
    .eq("month", targetMonth)
    .eq("year", targetYear)
    .limit(5000);

  let prevViewQuery = supabase
    .from("v_student_monthly_leaderboard")
    .select(
      "student_id, class_id, month, year, missions_coins, bonus_coins, wheel_coins, monthly_coins_earned, completed_missions_count"
    )
    .eq("month", prev.month)
    .eq("year", prev.year)
    .limit(5000);

  let classesQuery = supabase
    .from("classes")
    .select("id, class_name")
    .eq("is_deleted", false);

  if (hasSpecificClass && classId) {
    studentsQuery = studentsQuery.eq("class_id", classId);
    currViewQuery = currViewQuery.eq("class_id", classId);
    prevViewQuery = prevViewQuery.eq("class_id", classId);
    classesQuery = classesQuery.eq("id", classId);
  } else if (hasAllowedScope && allowedClassIds) {
    studentsQuery = studentsQuery.in("class_id", allowedClassIds);
    currViewQuery = currViewQuery.in("class_id", allowedClassIds);
    prevViewQuery = prevViewQuery.in("class_id", allowedClassIds);
    classesQuery = classesQuery.in("id", allowedClassIds);
  }

  const [studentsRes, currViewRes, prevViewRes, classesRes] = await Promise.all(
    [studentsQuery, currViewQuery, prevViewQuery, classesQuery]
  );

  const classNameMap = new Map<string, string>();
  for (const c of (classesRes.data ?? []) as ClassRow[]) {
    classNameMap.set(c.id, c.class_name);
  }

  return {
    studentsError: studentsRes.error,
    students: (studentsRes.data ?? []) as StudentRow[],
    currRows: (currViewRes.data ?? []) as LeaderboardViewRow[],
    prevRows: (prevViewRes.data ?? []) as LeaderboardViewRow[],
    classNameMap,
    currMonthStartISO,
  };
}

/**
 * Shared Server Service: Truy vấn real-time dữ liệu Bảng xếp hạng tháng từ View `v_student_monthly_leaderboard`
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

  const raw = await fetchLeaderboardRawBatch({
    targetMonth,
    targetYear,
    classId,
    allowedClassIds,
  });

  const monthKey = formatMonthKey(targetMonth, targetYear);

  if (raw.studentsError || raw.students.length === 0) {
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

  const dataset = buildMonthlyDatasetFromRaw({
    students: raw.students,
    currRows: raw.currRows,
    prevRows: raw.prevRows,
    classNameMap: raw.classNameMap,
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
 * - Tối ưu O(1): Chỉ tốn ĐÚNG 1 lượt `Promise.all` (4 queries) cho mọi số lượng lớp, sau đó gom theo `class_id` trong RAM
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
  const raw = await fetchLeaderboardRawBatch({
    targetMonth,
    targetYear,
    allowedClassIds: uniqueClassIds,
  });

  if (raw.studentsError || raw.students.length === 0) {
    return result;
  }

  const monthKey = formatMonthKey(targetMonth, targetYear);

  // Gom dữ liệu theo từng `class_id` ngay trong RAM
  const studentsByClass = new Map<string, StudentRow[]>();
  const studentClassMap = new Map<string, string>();
  for (const s of raw.students) {
    if (!s.class_id) continue;
    studentClassMap.set(s.id, s.class_id);
    const list = studentsByClass.get(s.class_id);
    if (list) list.push(s);
    else studentsByClass.set(s.class_id, [s]);
  }

  const currByClass = new Map<string, LeaderboardViewRow[]>();
  for (const row of raw.currRows) {
    const cid = row.class_id || studentClassMap.get(row.student_id);
    if (!cid) continue;
    const list = currByClass.get(cid);
    if (list) list.push(row);
    else currByClass.set(cid, [row]);
  }

  const prevByClass = new Map<string, LeaderboardViewRow[]>();
  for (const row of raw.prevRows) {
    const cid = row.class_id || studentClassMap.get(row.student_id);
    if (!cid) continue;
    const list = prevByClass.get(cid);
    if (list) list.push(row);
    else prevByClass.set(cid, [row]);
  }

  for (const [cid, classStudents] of studentsByClass) {
    const dataset = buildMonthlyDatasetFromRaw({
      students: classStudents,
      currRows: currByClass.get(cid) ?? [],
      prevRows: prevByClass.get(cid) ?? [],
      classNameMap: raw.classNameMap,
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
