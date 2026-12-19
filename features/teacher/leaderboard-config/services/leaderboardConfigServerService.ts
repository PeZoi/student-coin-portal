import { supabase } from "@/lib/supabase/db";
import {
  getSystemSetting,
  invalidateSystemSettingCache,
} from "@/lib/system/serverConfig";
import { asRecord, logServerError } from "@/lib/utils";
import {
  getCurrentVietnamDateTimeParts,
  getNextMonthYear,
} from "@/lib/date";
import { MonthlyRewardSettingConfig } from "@/types/systemConfig";
import {
  DEFAULT_LEADERBOARD_CONFIG,
  DEFAULT_LEADERBOARD_CONFIG_PAYLOAD,
  LEADERBOARD_CONFIG_DB_KEY,
} from "../constants";
import {
  BoardRewardTierForm,
  LeaderboardConfigFormState,
  LeaderboardConfigPayload,
} from "../types";

function readCoinNumber(
  obj: Record<string, unknown>,
  key: string,
  fallback: number
): number {
  const val = obj[key];
  if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
    return Math.trunc(val);
  }
  return fallback;
}

function normalizeBoardTier(
  raw: unknown,
  fallback: BoardRewardTierForm
): BoardRewardTierForm {
  const rec = asRecord(raw);
  return {
    top1Coins: readCoinNumber(rec, "top1_coins", fallback.top1Coins),
    top2Coins: readCoinNumber(rec, "top2_coins", fallback.top2Coins),
    top3Coins: readCoinNumber(rec, "top3_coins", fallback.top3Coins),
  };
}

/**
 * Chuẩn hóa dữ liệu cấu hình từ `system_settings.monthly_reward_setting`
 * - Tương thích ngược hoàn toàn với cấu trúc cũ (`top1_bonus_coins`, `top2_bonus_coins`, `top3_bonus_coins`)
 */
export function normalizeLeaderboardConfig(
  rawInput?: Partial<MonthlyRewardSettingConfig> | Record<string, unknown> | null
): LeaderboardConfigFormState {
  const raw = asRecord(rawInput);

  // Fallback kế thừa từ cấu hình cũ nếu DB chưa có object `boards`
  const legacyTier: BoardRewardTierForm = {
    top1Coins: readCoinNumber(
      raw,
      "top1_bonus_coins",
      DEFAULT_LEADERBOARD_CONFIG.boards.top_coins.top1Coins
    ),
    top2Coins: readCoinNumber(
      raw,
      "top2_bonus_coins",
      DEFAULT_LEADERBOARD_CONFIG.boards.top_coins.top2Coins
    ),
    top3Coins: readCoinNumber(
      raw,
      "top3_bonus_coins",
      DEFAULT_LEADERBOARD_CONFIG.boards.top_coins.top3Coins
    ),
  };

  const boardsRaw = asRecord(raw.boards);
  const cutoffDayMode =
    raw.cutoff_day_mode === "fixed_day" ? "fixed_day" : "last_day_of_month";

  const rawCutoffDay = readCoinNumber(
    raw,
    "cutoff_day",
    DEFAULT_LEADERBOARD_CONFIG.cutoffDay
  );
  const cutoffDay = Math.min(28, Math.max(1, rawCutoffDay));

  const cutoffTime =
    typeof raw.cutoff_time === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.cutoff_time)
      ? raw.cutoff_time
      : DEFAULT_LEADERBOARD_CONFIG.cutoffTime;

  const autoCloseEnabled =
    typeof raw.auto_close_enabled === "boolean"
      ? raw.auto_close_enabled
      : DEFAULT_LEADERBOARD_CONFIG.autoCloseEnabled;

  return {
    cutoffDayMode,
    cutoffDay,
    cutoffTime,
    autoCloseEnabled,
    boards: {
      top_coins: normalizeBoardTier(boardsRaw.top_coins, legacyTier),
      progress_leaders: normalizeBoardTier(
        boardsRaw.progress_leaders,
        legacyTier
      ),
      progress_risers: normalizeBoardTier(
        boardsRaw.progress_risers,
        legacyTier
      ),
    },
  };
}

/**
 * Đọc nhanh chỉ object cấu hình Bảng xếp hạng qua RAM cache (`getSystemSetting`)
 * - Dùng cho Cron Job, chốt sổ theo lô và các dịch vụ không cần đếm số lớp đã chốt
 */
export async function getLeaderboardConfigOnlyServer(): Promise<LeaderboardConfigFormState> {
  const raw = await getSystemSetting<Partial<MonthlyRewardSettingConfig>>(
    LEADERBOARD_CONFIG_DB_KEY
  );
  return normalizeLeaderboardConfig(raw);
}

/**
 * Đọc cấu hình Bảng xếp hạng trực tiếp từ Supabase trên Server
 */
export async function getLeaderboardConfigServer(): Promise<LeaderboardConfigPayload> {
  const nowParts = getCurrentVietnamDateTimeParts();
  const { month, year, day, hour, minute } = nowParts;
  const currentMonthLabel = `Tháng ${String(month).padStart(2, "0")}/${year}`;
  const next = getNextMonthYear(month, year);
  const nextEffectiveMonthLabel = `Tháng ${String(next.month).padStart(2, "0")}/${next.year}`;

  const timeMeta = {
    currentMonthLabel,
    nextEffectiveMonthLabel,
    currentMonth: month,
    currentYear: year,
    currentDay: day,
    currentHour: hour,
    currentMinute: minute,
    nextMonth: next.month,
    nextYear: next.year,
  };

  try {
    const [settingRes, activeClassesRes, unclosedRes] = await Promise.all([
      supabase
        .from("system_settings")
        .select("value, updated_at")
        .eq("key", LEADERBOARD_CONFIG_DB_KEY)
        .maybeSingle(),
      supabase
        .from("classes")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
      supabase.rpc("get_unclosed_active_class_ids", {
        p_month: month,
        p_year: year,
      }),
    ]);

    const totalActiveClassesCount = activeClassesRes.count ?? 0;
    const unclosedIds = Array.isArray(unclosedRes.data)
      ? (unclosedRes.data as string[])
      : [];
    const closedClassesCount = Math.max(
      0,
      totalActiveClassesCount - unclosedIds.length
    );
    const isCurrentMonthClosed =
      totalActiveClassesCount > 0 && unclosedIds.length === 0;
    const isPartiallyClosed =
      closedClassesCount > 0 && unclosedIds.length > 0;

    if (settingRes.error || !settingRes.data) {
      if (settingRes.error) {
        logServerError(
          "[LeaderboardConfigServer] Lỗi đọc cấu hình bảng xếp hạng:",
          settingRes.error
        );
      }
      return {
        ...DEFAULT_LEADERBOARD_CONFIG_PAYLOAD,
        isCurrentMonthClosed,
        isPartiallyClosed,
        closedClassesCount,
        totalActiveClassesCount,
        ...timeMeta,
      };
    }

    return {
      config: normalizeLeaderboardConfig(
        settingRes.data.value as Record<string, unknown> | null
      ),
      updatedAt: (settingRes.data.updated_at as string | null) ?? null,
      isCurrentMonthClosed,
      isPartiallyClosed,
      closedClassesCount,
      totalActiveClassesCount,
      ...timeMeta,
    };
  } catch (err: unknown) {
    logServerError(
      "[LeaderboardConfigServer] Lỗi ngoại lệ getLeaderboardConfigServer:",
      err
    );
    return {
      ...DEFAULT_LEADERBOARD_CONFIG_PAYLOAD,
      isCurrentMonthClosed: false,
      isPartiallyClosed: false,
      closedClassesCount: 0,
      totalActiveClassesCount: 0,
      ...timeMeta,
    };
  }
}

/**
 * Cập nhật cấu hình thời gian chốt sổ & mức thưởng xu cho cả 3 bảng xếp hạng
 * - Tự động đồng bộ trường tương thích ngược (`top1_bonus_coins`, `top2_bonus_coins`, `top3_bonus_coins`)
 * - Tự động xóa RAM cache của `serverConfig` ngay sau khi lưu
 */
export async function updateLeaderboardConfigServer(
  config: LeaderboardConfigFormState,
  updatedByUserId: string,
  previousPayload?: LeaderboardConfigPayload
): Promise<LeaderboardConfigPayload> {
  const nowIso = new Date().toISOString();

  const dbValue: MonthlyRewardSettingConfig = {
    top1_bonus_coins: config.boards.top_coins.top1Coins,
    top2_bonus_coins: config.boards.top_coins.top2Coins,
    top3_bonus_coins: config.boards.top_coins.top3Coins,
    cutoff_day_mode: config.cutoffDayMode,
    cutoff_day: config.cutoffDay,
    cutoff_time: config.cutoffTime,
    auto_close_enabled: config.autoCloseEnabled,
    boards: {
      top_coins: {
        top1_coins: config.boards.top_coins.top1Coins,
        top2_coins: config.boards.top_coins.top2Coins,
        top3_coins: config.boards.top_coins.top3Coins,
      },
      progress_leaders: {
        top1_coins: config.boards.progress_leaders.top1Coins,
        top2_coins: config.boards.progress_leaders.top2Coins,
        top3_coins: config.boards.progress_leaders.top3Coins,
      },
      progress_risers: {
        top1_coins: config.boards.progress_risers.top1Coins,
        top2_coins: config.boards.progress_risers.top2Coins,
        top3_coins: config.boards.progress_risers.top3Coins,
      },
    },
  };

  const { error } = await supabase.from("system_settings").upsert(
    {
      key: LEADERBOARD_CONFIG_DB_KEY,
      value: dbValue,
      description:
        "Cấu hình thời gian chốt sổ và mức thưởng xu Top 1/2/3 cho cả 3 bảng xếp hạng hàng tháng",
      is_public: true,
      updated_at: nowIso,
      updated_by: updatedByUserId,
    },
    { onConflict: "key" }
  );

  if (error) {
    throw new Error(
      `Không thể lưu cấu hình bảng xếp hạng: ${error.message}`
    );
  }

  // Xóa cache RAM ngay lập tức để cổng học sinh & giáo viên nhận cấu hình mới tức thì
  invalidateSystemSettingCache(LEADERBOARD_CONFIG_DB_KEY);
  invalidateSystemSettingCache("__all_public_configs__");

  if (previousPayload) {
    return {
      ...previousPayload,
      config,
      updatedAt: nowIso,
    };
  }

  const fresh = await getLeaderboardConfigServer();
  return {
    ...fresh,
    config,
    updatedAt: nowIso,
  };
}
