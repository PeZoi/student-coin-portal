import {
  ComputedLeaderboardData,
  MonthlyLeaderboardDataset,
  ProgressRankEntry,
  RawStudentMonthPerformance,
  TopCoinsRankEntry,
} from "../types";

/**
 * Phá thế hòa theo thời điểm đạt mốc điểm sớm hơn:
 * - Học sinh có giao dịch cộng xu học tập cuối cùng sớm hơn (đạt mức xu hiện tại trước) sẽ xếp trên.
 */
function compareReachedEarlier(
  aTime?: string | null,
  bTime?: string | null
): number {
  const aMs = aTime ? Date.parse(aTime) : Number.POSITIVE_INFINITY;
  const bMs = bTime ? Date.parse(bTime) : Number.POSITIVE_INFINITY;
  const aValid = Number.isFinite(aMs);
  const bValid = Number.isFinite(bMs);

  if (aValid && bValid && aMs !== bMs) {
    return aMs - bMs;
  }
  if (aValid !== bValid) {
    return aValid ? -1 : 1;
  }
  return 0;
}

/**
 * Bộ tính toán chuẩn hóa 3 Bảng Xếp Hạng từ dữ liệu tháng hiện tại & tháng trước:
 * 1. Top Xu Tháng Này: Sắp xếp theo `currentMonthCoins` giảm dần
 * 2. Chia 2 nhóm dựa trên Bảng xếp hạng THÁNG TRƯỚC (`prevMonthCoins` giảm dần):
 *    - Nhóm Dẫn Đầu (Top chăm chỉ tháng trước): `Math.floor(N / 2)` học sinh đầu
 *    - Nhóm Vươn Lên (Nửa sau tháng trước): `N - Math.floor(N / 2)` học sinh còn lại (số lẻ đẩy qua nhóm này)
 * 3. Xếp hạng Tiến bộ trong cả 2 nhóm:
 *    - Thuần theo số xu tăng thêm (`deltaCoins = currentMonthCoins - prevMonthCoins`) giảm dần
 *    - Nếu bằng nhau: ưu tiên tổng xu tháng này cao hơn -> số bài tập hoàn thành -> đạt mốc xu sớm hơn -> studentId bất biến
 */
export function computeThreeLeaderboards(
  dataset: MonthlyLeaderboardDataset
): ComputedLeaderboardData {
  const { students, hasPreviousMonthData } = dataset;
  const totalStudents = students.length;
  const totalEarnedCoins = students.reduce(
    (sum, s) => sum + s.currentMonthCoins,
    0
  );

  // 1. BẢNG 1: Top Xu Kiếm Được Nhiều Nhất Trong Tháng
  const sortedByCurrentCoins = [...students].sort((a, b) => {
    if (b.currentMonthCoins !== a.currentMonthCoins) {
      return b.currentMonthCoins - a.currentMonthCoins;
    }
    if (b.completedMissionsCount !== a.completedMissionsCount) {
      return b.completedMissionsCount - a.completedMissionsCount;
    }
    const timeDiff = compareReachedEarlier(
      a.lastAcademicCoinAt,
      b.lastAcademicCoinAt
    );
    if (timeDiff !== 0) return timeDiff;
    return a.studentId.localeCompare(b.studentId);
  });

  const topCoinsBoard: TopCoinsRankEntry[] = sortedByCurrentCoins.map(
    (s, index) => ({
      rank: index + 1,
      studentId: s.studentId,
      fullName: s.fullName,
      avatarUrl: s.avatarUrl,
      className: s.className,
      currentMonthCoins: s.currentMonthCoins,
      prevMonthCoins: hasPreviousMonthData ? s.prevMonthCoins : null,
      deltaCoins: hasPreviousMonthData
        ? s.currentMonthCoins - s.prevMonthCoins
        : null,
      completedMissionsCount: s.completedMissionsCount,
      totalMissionsCount: s.totalMissionsCount,
    })
  );

  // Nếu tháng trước chưa có dữ liệu (tháng đầu hệ thống khởi động) -> Chưa mở 2 bảng tiến bộ
  if (!hasPreviousMonthData || totalStudents === 0) {
    return {
      hasPreviousMonthData: false,
      totalStudents,
      totalEarnedCoins,
      improvedStudentsCount: 0,
      leadersGroupCount: 0,
      risersGroupCount: 0,
      topCoinsBoard,
      progressLeadersBoard: [],
      progressRisersBoard: [],
    };
  }

  // 2. Xếp hạng THÁNG TRƯỚC để chia 2 nhóm công bằng (cố định theo kết quả tháng trước)
  // - Học sinh mới vào trong tháng luôn xếp sau cùng để đẩy vào Nhóm Vươn Lên
  // - Nếu bằng xu tháng trước: xét đúng bộ tiêu chí của Top Xu tháng trước
  //   (số bài hoàn thành tháng trước -> thời điểm đạt xu tháng trước -> hạng snapshot đã chốt)
  // - Tuyệt đối không dùng xu tháng hiện tại để tránh xáo trộn 2 nhóm trong tháng
  const sortedByPrevCoins = [...students].sort((a, b) => {
    const aNew = Boolean(a.isNewStudent);
    const bNew = Boolean(b.isNewStudent);
    if (aNew !== bNew) return aNew ? 1 : -1;
    if (b.prevMonthCoins !== a.prevMonthCoins) {
      return b.prevMonthCoins - a.prevMonthCoins;
    }
    const prevMissionsA = a.prevCompletedMissionsCount ?? 0;
    const prevMissionsB = b.prevCompletedMissionsCount ?? 0;
    if (prevMissionsB !== prevMissionsA) {
      return prevMissionsB - prevMissionsA;
    }
    const prevTimeDiff = compareReachedEarlier(
      a.prevLastAcademicCoinAt,
      b.prevLastAcademicCoinAt
    );
    if (prevTimeDiff !== 0) return prevTimeDiff;
    const snapA = a.prevSnapshotRank ?? Number.MAX_SAFE_INTEGER;
    const snapB = b.prevSnapshotRank ?? Number.MAX_SAFE_INTEGER;
    if (snapA !== snapB) {
      return snapA - snapB;
    }
    return a.studentId.localeCompare(b.studentId);
  });

  // Chia đôi: nửa trên = floor(N/2) (không lấy học sinh mới vào Nhóm Dẫn Đầu),
  // phần còn lại + học sinh mới đẩy qua Nhóm Vươn Lên
  const existingStudentsCount = students.filter((s) => !s.isNewStudent).length;
  const leadersSplitIndex = Math.min(
    Math.floor(totalStudents / 2),
    existingStudentsCount
  );

  const prevRankMap = new Map<string, number>();
  sortedByPrevCoins.forEach((s, idx) => {
    prevRankMap.set(s.studentId, s.isNewStudent ? 0 : idx + 1);
  });

  const leadersRaw = sortedByPrevCoins.slice(0, leadersSplitIndex);
  const risersRaw = sortedByPrevCoins.slice(leadersSplitIndex);

  type ProgressDraft = Omit<ProgressRankEntry, "rank"> & {
    lastAcademicCoinAt?: string | null;
  };

  const toProgressDraft = (
    s: RawStudentMonthPerformance,
    group: "leaders" | "risers"
  ): ProgressDraft => {
    const isNewStudent = Boolean(s.isNewStudent);
    const deltaCoins = isNewStudent ? 0 : s.currentMonthCoins - s.prevMonthCoins;
    return {
      group,
      studentId: s.studentId,
      fullName: s.fullName,
      avatarUrl: s.avatarUrl,
      className: s.className,
      prevMonthRank: prevRankMap.get(s.studentId) ?? 0,
      prevMonthCoins: s.prevMonthCoins,
      currentMonthCoins: s.currentMonthCoins,
      deltaCoins,
      completedMissionsCount: s.completedMissionsCount,
      totalMissionsCount: s.totalMissionsCount,
      isImproved: !isNewStudent && deltaCoins > 0,
      isNewStudent,
      lastAcademicCoinAt: s.lastAcademicCoinAt,
    };
  };

  // Cả 2 bảng Tiến bộ đều đồng nhất sắp xếp thuần theo Số xu tăng thêm (deltaCoins) giảm dần
  // Học sinh mới vào trong tháng mặc định luôn xếp cuối bảng (sắp theo xu tháng này giữa các bạn mới)
  const sortProgressEntries = (
    entries: ProgressDraft[]
  ): ProgressRankEntry[] =>
    entries
      .sort((a, b) => {
        const aNew = Boolean(a.isNewStudent);
        const bNew = Boolean(b.isNewStudent);
        if (aNew !== bNew) return aNew ? 1 : -1;
        if (!aNew && b.deltaCoins !== a.deltaCoins) {
          return b.deltaCoins - a.deltaCoins;
        }
        if (b.currentMonthCoins !== a.currentMonthCoins) {
          return b.currentMonthCoins - a.currentMonthCoins;
        }
        if (b.completedMissionsCount !== a.completedMissionsCount) {
          return b.completedMissionsCount - a.completedMissionsCount;
        }
        const timeDiff = compareReachedEarlier(
          a.lastAcademicCoinAt,
          b.lastAcademicCoinAt
        );
        if (timeDiff !== 0) return timeDiff;
        return a.studentId.localeCompare(b.studentId);
      })
      .map((draft, idx) => {
        const { lastAcademicCoinAt: _ignored, ...entry } = draft;
        void _ignored;
        return { ...entry, rank: idx + 1 };
      });

  const progressLeadersBoard = sortProgressEntries(
    leadersRaw.map((s) => toProgressDraft(s, "leaders"))
  );

  const progressRisersBoard = sortProgressEntries(
    risersRaw.map((s) => toProgressDraft(s, "risers"))
  );

  const improvedStudentsCount = students.filter(
    (s) => !s.isNewStudent && s.currentMonthCoins > s.prevMonthCoins
  ).length;

  return {
    hasPreviousMonthData: true,
    totalStudents,
    totalEarnedCoins,
    improvedStudentsCount,
    leadersGroupCount: progressLeadersBoard.length,
    risersGroupCount: progressRisersBoard.length,
    topCoinsBoard,
    progressLeadersBoard,
    progressRisersBoard,
  };
}
