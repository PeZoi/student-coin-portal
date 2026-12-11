import { supabase } from "@/lib/supabase/db";
import { CoinReferenceType, CoinTxType } from "@/constants/coins";
import { notifyTeachersLeaderboardClosed } from "@/lib/notifications/teacherNotificationDispatcher";
import { asRecord } from "@/lib/utils";
import {
  getCurrentVietnamDateTimeParts,
  getPreviousMonthYear,
} from "@/lib/date";
import { computeLiveMonthlyLeaderboard } from "@/features/shared/leaderboard/services/leaderboardDataService";
import { getLeaderboardConfigServer } from "@/features/teacher/leaderboard-config/services/leaderboardConfigServerService";
import {
  BoardRewardTierForm,
  LeaderboardConfigFormState,
} from "@/features/teacher/leaderboard-config/types";
import { ProgressRankEntry } from "@/features/teacher/leaderboard/types";

const LEADERBOARD_CLOSE_LOCK_KEY = "leaderboard_closing_lock";
const LOCK_TIMEOUT_MS = 90000; // 90 giây timeout cho khoá phân tán chống chạy đồng thời
const BATCH_CONCURRENCY = 5; // Số lớp xử lý song song mỗi lô để tối ưu thời gian và tránh nghẽn DB

/**
 * Thử giành quyền giữ khoá phân tán trước khi bắt đầu chốt sổ
 */
async function acquireCloseLock(actor: string | null): Promise<boolean> {
  const now = Date.now();
  try {
    const { data } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", LEADERBOARD_CLOSE_LOCK_KEY)
      .maybeSingle();

    const rec = asRecord(data?.value);
    const lockedAt = Number(rec.locked_at) || 0;
    if (lockedAt > 0 && now - lockedAt < LOCK_TIMEOUT_MS) {
      return false; // Đang có một tiến trình khác đang thực thi chốt sổ
    }

    const { error } = await supabase.from("system_settings").upsert(
      {
        key: LEADERBOARD_CLOSE_LOCK_KEY,
        value: { locked_at: now, actor: actor ?? "cron" },
        description:
          "Khoá phân tán chống race-condition chạy đồng thời khi chốt sổ bảng xếp hạng",
        is_public: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    return !error;
  } catch (err: unknown) {
    console.error("[LeaderboardLock] Lỗi acquireCloseLock:", err);
    return true; // Fallback nếu bảng system_settings tạm thời lỗi mạng
  }
}

/**
 * Giải phóng khoá phân tán sau khi hoàn tất chốt sổ
 */
async function releaseCloseLock(): Promise<void> {
  try {
    await supabase
      .from("system_settings")
      .update({
        value: { locked_at: 0, actor: null },
        updated_at: new Date().toISOString(),
      })
      .eq("key", LEADERBOARD_CLOSE_LOCK_KEY);
  } catch (err: unknown) {
    console.error("[LeaderboardLock] Lỗi releaseCloseLock:", err);
  }
}

export interface CloseLeaderboardClassDetail {
  classId: string;
  className: string;
  status: "closed" | "skipped" | "empty";
  rewardedStudents: number;
  awardedCoins: number;
}

export interface CloseLeaderboardSummary {
  month: number;
  year: number;
  monthLabel: string;
  scope: "single_class" | "all_classes";
  totalClasses: number;
  closedClassesCount: number;
  skippedClassesCount: number;
  emptyClassesCount: number;
  totalRewardedStudents: number;
  totalAwardedCoins: number;
  closedAt: string;
  details: CloseLeaderboardClassDetail[];
}

export interface ScheduledCloseResult {
  triggered: boolean;
  reason:
    | "closed_current_month"
    | "closed_previous_month_catchup"
    | "auto_close_disabled"
    | "not_due_yet";
  vietnamNow: string;
  summary: CloseLeaderboardSummary | null;
}

interface UpsertedLeaderboardRow {
  id: string;
  student_id: string;
  bonus_rank_coins: number;
  bonus_progress_coins: number;
  is_rewarded: boolean | null;
}

function resolveTierCoins(
  rank: number | null | undefined,
  tier: BoardRewardTierForm
): number {
  if (rank === 1 && tier.top1Coins > 0) return tier.top1Coins;
  if (rank === 2 && tier.top2Coins > 0) return tier.top2Coins;
  if (rank === 3 && tier.top3Coins > 0) return tier.top3Coins;
  return 0;
}

function parseCutoffTime(cutoffTime: string): { hour: number; minute: number } {
  const [hStr, mStr] = cutoffTime.split(":");
  const hour = Number(hStr);
  const minute = Number(mStr);
  return {
    hour: Number.isFinite(hour) && hour >= 0 && hour <= 23 ? hour : 23,
    minute: Number.isFinite(minute) && minute >= 0 && minute <= 59 ? minute : 59,
  };
}

/**
 * Kiểm tra thời điểm hiện tại (GMT+7) đã đến hoặc vượt quá mốc chốt sổ của tháng hiện tại hay chưa
 */
export function isCurrentMonthCutoffReached(
  config: LeaderboardConfigFormState,
  nowParts: { year: number; month: number; day: number; hour: number; minute: number }
): boolean {
  const lastDayOfMonth = new Date(nowParts.year, nowParts.month, 0).getDate();
  const targetDay =
    config.cutoffDayMode === "fixed_day"
      ? Math.min(config.cutoffDay, lastDayOfMonth)
      : lastDayOfMonth;

  if (nowParts.day > targetDay) return true;
  if (nowParts.day < targetDay) return false;

  const { hour, minute } = parseCutoffTime(config.cutoffTime);
  if (nowParts.hour > hour) return true;
  if (nowParts.hour < hour) return false;
  return nowParts.minute >= minute;
}

/**
 * Trao thưởng xu tự động cho các học sinh đạt giải trong một lớp vừa chốt sổ
 * - Chống cộng trùng bằng cờ `is_rewarded` trên bảng `monthly_leaderboard`
 * - Ghi 1 giao dịch gộp chung vào `coin_transactions` cho tổng số xu thưởng của học sinh trong kỳ
 */
async function awardLeaderboardCoinsForRows(params: {
  rows: UpsertedLeaderboardRow[];
  month: number;
  year: number;
  actorUserId: string | null;
  nowIso: string;
}): Promise<{ rewardedStudents: number; awardedCoins: number }> {
  const { rows, month, year, actorUserId, nowIso } = params;
  const paddedMonth = String(month).padStart(2, "0");

  const pendingRewardRows = rows.filter(
    (row) =>
      !row.is_rewarded &&
      (row.bonus_rank_coins > 0 || row.bonus_progress_coins > 0)
  );

  if (pendingRewardRows.length === 0) {
    return { rewardedStudents: 0, awardedCoins: 0 };
  }

  const studentIds = pendingRewardRows.map((row) => row.student_id);
  const { data: usersData, error: usersErr } = await supabase
    .from("users")
    .select("id, current_coins, total_earned_coins")
    .in("id", studentIds);

  if (usersErr) {
    throw new Error(`Không thể đọc số dư học sinh để trao thưởng: ${usersErr.message}`);
  }

  const userBalanceMap = new Map<
    string,
    { currentCoins: number; totalEarnedCoins: number }
  >();
  for (const u of (usersData ?? []) as {
    id: string;
    current_coins: number | null;
    total_earned_coins: number | null;
  }[]) {
    const current = u.current_coins ?? 0;
    userBalanceMap.set(u.id, {
      currentCoins: current,
      totalEarnedCoins: u.total_earned_coins ?? current,
    });
  }

  let rewardedStudents = 0;
  let awardedCoins = 0;

  for (const row of pendingRewardRows) {
    const balance = userBalanceMap.get(row.student_id);
    if (!balance) continue;

    const totalBonus = row.bonus_rank_coins + row.bonus_progress_coins;
    if (totalBonus <= 0) continue;

    const newCurrentCoins = balance.currentCoins + totalBonus;
    const newTotalEarned = balance.totalEarnedCoins + totalBonus;

    // 1. Atomic claim: Cập nhật is_rewarded = true TRƯỚC (chỉ khi is_rewarded đang là false)
    // Dựa trên DB row-lock của PostgreSQL: chỉ 1 tiến trình duy nhất claim thành công dòng này
    const { data: claimedRow, error: claimErr } = await supabase
      .from("monthly_leaderboard")
      .update({
        is_rewarded: true,
        updated_at: nowIso,
      })
      .eq("id", row.id)
      .eq("is_rewarded", false)
      .select("id")
      .maybeSingle();

    if (claimErr || !claimedRow) {
      // Đã có tiến trình khác vừa claim trước đó -> bỏ qua ngay để chống cộng trùng
      continue;
    }

    // 2. Cập nhật số dư trong bảng users
    const { error: updateUserErr } = await supabase
      .from("users")
      .update({
        current_coins: newCurrentCoins,
        total_earned_coins: newTotalEarned,
        updated_at: nowIso,
        updated_by: actorUserId,
      })
      .eq("id", row.student_id);

    if (updateUserErr) {
      console.error(
        `[LeaderboardClose] Lỗi cộng xu cho học sinh ${row.student_id}:`,
        updateUserErr.message
      );
      // Rollback claim nếu ghi nhận users thất bại
      await supabase
        .from("monthly_leaderboard")
        .update({ is_rewarded: false })
        .eq("id", row.id);
      continue;
    }

    // 3. Ghi 1 giao dịch chung vào sổ cái coin_transactions cho tổng xu thưởng kỳ này
    const { error: txErr } = await supabase.from("coin_transactions").insert({
      user_id: row.student_id,
      amount: totalBonus,
      balance_before: balance.currentCoins,
      balance_after: newCurrentCoins,
      tx_type: CoinTxType.TOP_RANK_BONUS,
      reference_type: CoinReferenceType.MONTHLY_LEADERBOARD,
      reference_id: row.id,
      description: `Thưởng Bảng xếp hạng tháng ${paddedMonth}/${year}`,
      created_by: actorUserId,
    });

    if (txErr) {
      console.error(
        `[LeaderboardClose] Lỗi ghi lịch sử coin_transactions cho ${row.student_id}:`,
        txErr.message
      );
    }

    const { error: notifErr } = await supabase.from("notifications").insert({
      user_id: row.student_id,
      title: `Vinh danh Bảng xếp hạng tháng ${paddedMonth}/${year}!`,
      content: `Chúc mừng bạn đã lọt Top Bảng vàng và nhận thưởng +${totalBonus.toLocaleString("vi-VN")} xu vào Heo Đất!`,
      type: "leaderboard_rewarded",
      icon_type: "trophy",
      reference_type: "monthly_leaderboard",
      reference_id: row.id,
      created_by: actorUserId,
    });

    if (notifErr) {
      console.error(
        `[LeaderboardClose] Lỗi tạo thông báo vinh danh cho ${row.student_id}:`,
        notifErr.message
      );
    }

    rewardedStudents += 1;
    awardedCoins += totalBonus;
  }

  return { rewardedStudents, awardedCoins };
}

/**
 * Chốt sổ bảng xếp hạng tháng cho MỘT lớp cụ thể:
 * - Bỏ qua nếu lớp & kỳ này đã chốt trước đó (idempotent)
 * - Lưu snapshot vào `monthly_leaderboard` kèm mức xu thưởng theo cấu hình
 * - Tự động cộng xu vào tài khoản học sinh đạt giải Top 1/2/3 của cả 3 bảng
 */
export async function closeSingleClassMonthlyLeaderboard(params: {
  classId: string;
  className?: string;
  month: number;
  year: number;
  actorUserId: string | null;
  config?: LeaderboardConfigFormState;
}): Promise<CloseLeaderboardClassDetail> {
  const { classId, month, year, actorUserId } = params;
  let className = params.className ?? "";

  if (!className) {
    const { data: cls } = await supabase
      .from("classes")
      .select("class_name")
      .eq("id", classId)
      .maybeSingle();
    className = (cls?.class_name as string) || "Lớp học";
  }

  // 1. Kiểm tra đã chốt sổ trước đó chưa (Idempotency guard)
  const { data: existingClosed } = await supabase
    .from("monthly_leaderboard")
    .select("id")
    .eq("class_id", classId)
    .eq("month", month)
    .eq("year", year)
    .not("closed_at", "is", null)
    .limit(1);

  if (existingClosed && existingClosed.length > 0) {
    return {
      classId,
      className,
      status: "skipped",
      rewardedStudents: 0,
      awardedCoins: 0,
    };
  }

  // 2. Lấy cấu hình thưởng xu mới nhất
  const config = params.config ?? (await getLeaderboardConfigServer()).config;

  // 3. Tính toán bảng xếp hạng real-time cho lớp này
  const prev = getPreviousMonthYear(month, year);
  const monthLabel = `Tháng ${String(month).padStart(2, "0")}/${year}`;
  const previousMonthLabel = `Tháng ${String(prev.month).padStart(2, "0")}/${prev.year}`;

  const { computed } = await computeLiveMonthlyLeaderboard({
    classId,
    targetMonth: month,
    targetYear: year,
    monthLabel,
    previousMonthLabel,
  });

  if (computed.topCoinsBoard.length === 0) {
    return {
      classId,
      className,
      status: "empty",
      rewardedStudents: 0,
      awardedCoins: 0,
    };
  }

  const progressMap = new Map<string, ProgressRankEntry>();
  for (const item of computed.progressLeadersBoard) {
    progressMap.set(item.studentId, item);
  }
  for (const item of computed.progressRisersBoard) {
    progressMap.set(item.studentId, item);
  }

  const nowIso = new Date().toISOString();

  const rowsToUpsert = computed.topCoinsBoard.map((topEntry) => {
    const prog = progressMap.get(topEntry.studentId);

    // Chỉ thưởng Top Xu khi học sinh có ít nhất 1 xu học tập trong tháng
    const bonusRankCoins =
      topEntry.currentMonthCoins > 0
        ? resolveTierCoins(topEntry.rank, config.boards.top_coins)
        : 0;

    // Chỉ thưởng Tiến Bộ khi có cải thiện thực sự và không phải học sinh mới
    let bonusProgressCoins = 0;
    if (prog && prog.isImproved && !prog.isNewStudent) {
      const groupTier =
        prog.group === "leaders"
          ? config.boards.progress_leaders
          : config.boards.progress_risers;
      bonusProgressCoins = resolveTierCoins(prog.rank, groupTier);
    }

    const hasAnyReward = bonusRankCoins > 0 || bonusProgressCoins > 0;

    return {
      month,
      year,
      class_id: classId,
      student_id: topEntry.studentId,
      monthly_earned_coins: topEntry.currentMonthCoins,
      rank_coins: topEntry.rank,
      bonus_rank_coins: bonusRankCoins,
      delta_coins: prog ? prog.deltaCoins : 0,
      progress_group: prog ? prog.group : null,
      rank_progress: prog ? prog.rank : null,
      bonus_progress_coins: bonusProgressCoins,
      prev_month_coins: prog ? prog.prevMonthCoins : 0,
      prev_month_rank: prog ? prog.prevMonthRank : null,
      completed_missions_count: topEntry.completedMissionsCount,
      total_missions_count: topEntry.totalMissionsCount,
      is_rewarded: !hasAnyReward,
      closed_at: nowIso,
      updated_by: actorUserId,
      updated_at: nowIso,
    };
  });

  const { data: upsertedRows, error: upsertError } = await supabase
    .from("monthly_leaderboard")
    .upsert(rowsToUpsert, {
      onConflict: "month,year,class_id,student_id",
    })
    .select(
      "id, student_id, bonus_rank_coins, bonus_progress_coins, is_rewarded"
    );

  if (upsertError) {
    throw new Error(
      `Không thể lưu snapshot bảng xếp hạng lớp ${className}: ${upsertError.message}`
    );
  }

  // 4. Trao thưởng xu tự động cho các học sinh đạt giải
  const { rewardedStudents, awardedCoins } = await awardLeaderboardCoinsForRows({
    rows: (upsertedRows ?? []) as UpsertedLeaderboardRow[],
    month,
    year,
    actorUserId,
    nowIso,
  });

  return {
    classId,
    className,
    status: "closed",
    rewardedStudents,
    awardedCoins,
  };
}

/**
 * Chốt sổ bảng xếp hạng tháng cho TOÀN BỘ các lớp đang hoạt động hoặc 1 lớp cụ thể
 * - Bảo vệ bằng Distributed Lock chống chạy trùng khi nhiều Cron/Admin gọi đồng thời
 * - Xử lý song song theo từng lô (Batch Concurrency) để tối ưu tốc độ và tránh timeout Vercel
 */
export async function closeMonthlyLeaderboardBatch(params: {
  classId?: string | null;
  month: number;
  year: number;
  actorUserId: string | null;
}): Promise<CloseLeaderboardSummary> {
  const { classId, month, year, actorUserId } = params;
  const paddedMonth = String(month).padStart(2, "0");
  const monthLabel = `Tháng ${paddedMonth}/${year}`;
  const nowIso = new Date().toISOString();

  const hasLock = await acquireCloseLock(actorUserId);
  if (!hasLock) {
    throw new Error(
      "Một tiến trình chốt sổ khác đang được thực thi. Vui lòng chờ 1-2 phút rồi thử lại."
    );
  }

  try {
    const { config } = await getLeaderboardConfigServer();

    // Trường hợp chốt 1 lớp cụ thể
    if (classId && classId !== "all") {
      const detail = await closeSingleClassMonthlyLeaderboard({
        classId,
        month,
        year,
        actorUserId,
        config,
      });

      if (detail.status === "closed") {
        await notifyTeachersLeaderboardClosed({
          monthLabel,
          closedDetails: [detail],
          actorUserId,
        });
      }

      return {
        month,
        year,
        monthLabel,
        scope: "single_class",
        totalClasses: 1,
        closedClassesCount: detail.status === "closed" ? 1 : 0,
        skippedClassesCount: detail.status === "skipped" ? 1 : 0,
        emptyClassesCount: detail.status === "empty" ? 1 : 0,
        totalRewardedStudents: detail.rewardedStudents,
        totalAwardedCoins: detail.awardedCoins,
        closedAt: nowIso,
        details: [detail],
      };
    }

    // Trường hợp chốt toàn bộ các lớp đang hoạt động
    const { data: activeClasses, error: classesError } = await supabase
      .from("classes")
      .select("id, class_name")
      .eq("is_active", true)
      .eq("is_deleted", false)
      .order("class_name", { ascending: true });

    if (classesError) {
      throw new Error(
        `Không thể lấy danh sách lớp đang hoạt động: ${classesError.message}`
      );
    }

    const classesList = (activeClasses ?? []) as {
      id: string;
      class_name: string;
    }[];
    const details: CloseLeaderboardClassDetail[] = [];

    // Xử lý song song theo từng lô BATCH_CONCURRENCY để giảm thời gian xử lý 5-10 lần
    for (let i = 0; i < classesList.length; i += BATCH_CONCURRENCY) {
      const chunk = classesList.slice(i, i + BATCH_CONCURRENCY);
      const chunkResults = await Promise.all(
        chunk.map((cls) =>
          closeSingleClassMonthlyLeaderboard({
            classId: cls.id,
            className: cls.class_name,
            month,
            year,
            actorUserId,
            config,
          })
        )
      );
      details.push(...chunkResults);
    }

    const closedClassesCount = details.filter((d) => d.status === "closed").length;
    const skippedClassesCount = details.filter((d) => d.status === "skipped").length;
    const emptyClassesCount = details.filter((d) => d.status === "empty").length;
    const totalRewardedStudents = details.reduce(
      (sum, d) => sum + d.rewardedStudents,
      0
    );
    const totalAwardedCoins = details.reduce(
      (sum, d) => sum + d.awardedCoins,
      0
    );

    const closedDetails = details.filter((d) => d.status === "closed");
    if (closedDetails.length > 0) {
      await notifyTeachersLeaderboardClosed({
        monthLabel,
        closedDetails,
        actorUserId,
      });
    }

    return {
      month,
      year,
      monthLabel,
      scope: "all_classes",
      totalClasses: classesList.length,
      closedClassesCount,
      skippedClassesCount,
      emptyClassesCount,
      totalRewardedStudents,
      totalAwardedCoins,
      closedAt: nowIso,
      details,
    };
  } finally {
    await releaseCloseLock();
  }
}

/**
 * Kiểm tra xem kỳ (month, year) có còn lớp hoạt động nào chưa được chốt sổ hay không
 */
async function hasUnclosedActiveClasses(
  month: number,
  year: number
): Promise<boolean> {
  const [classesRes, closedRes] = await Promise.all([
    supabase
      .from("classes")
      .select("id")
      .eq("is_active", true)
      .eq("is_deleted", false),
    supabase
      .from("monthly_leaderboard")
      .select("class_id")
      .eq("month", month)
      .eq("year", year)
      .not("closed_at", "is", null),
  ]);

  const activeIds = new Set(
    ((classesRes.data ?? []) as { id: string }[]).map((c) => c.id)
  );
  if (activeIds.size === 0) return false;

  const closedIds = new Set(
    ((closedRes.data ?? []) as { class_id: string }[]).map((r) => r.class_id)
  );

  for (const id of activeIds) {
    if (!closedIds.has(id)) return true;
  }
  return false;
}

/**
 * Hàm chạy tự động dành cho Cron Job (`/api/cron/close-leaderboard`):
 * - Kiểm tra cờ `autoCloseEnabled` từ `system_settings`
 * - So sánh giờ Việt Nam GMT+7 với mốc chốt sổ đã cấu hình
 * - Tự động chốt kỳ hiện tại nếu đã đến giờ chốt; hoặc chốt bù tháng trước nếu bị trễ qua nửa đêm
 */
export async function runScheduledLeaderboardClose(options?: {
  force?: boolean;
}): Promise<ScheduledCloseResult> {
  const force = Boolean(options?.force);
  const nowParts = getCurrentVietnamDateTimeParts();
  const vietnamNow = `${String(nowParts.hour).padStart(2, "0")}:${String(
    nowParts.minute
  ).padStart(2, "0")} ${String(nowParts.day).padStart(2, "0")}/${String(
    nowParts.month
  ).padStart(2, "0")}/${nowParts.year} (GMT+7)`;

  const { config } = await getLeaderboardConfigServer();

  if (!force && !config.autoCloseEnabled) {
    return {
      triggered: false,
      reason: "auto_close_disabled",
      vietnamNow,
      summary: null,
    };
  }

  // 1. Nếu ép chạy (force) hoặc đã đến mốc chốt sổ của tháng hiện tại -> kiểm tra chốt tháng hiện tại
  if (force || isCurrentMonthCutoffReached(config, nowParts)) {
    const needCurrentClose = await hasUnclosedActiveClasses(
      nowParts.month,
      nowParts.year
    );

    if (needCurrentClose || force) {
      const summary = await closeMonthlyLeaderboardBatch({
        classId: "all",
        month: nowParts.month,
        year: nowParts.year,
        actorUserId: null,
      });

      return {
        triggered: true,
        reason: "closed_current_month",
        vietnamNow,
        summary,
      };
    }
  }

  // 2. Phòng trường hợp Cron chạy qua 00:00 sang đầu tháng mới: kiểm tra chốt bù tháng trước
  const prev = getPreviousMonthYear(nowParts.month, nowParts.year);
  const needPrevCatchup = await hasUnclosedActiveClasses(prev.month, prev.year);
  if (needPrevCatchup) {
    const summary = await closeMonthlyLeaderboardBatch({
      classId: "all",
      month: prev.month,
      year: prev.year,
      actorUserId: null,
    });

    return {
      triggered: true,
      reason: "closed_previous_month_catchup",
      vietnamNow,
      summary,
    };
  }

  return {
    triggered: false,
    reason: "not_due_yet",
    vietnamNow,
    summary: null,
  };
}
