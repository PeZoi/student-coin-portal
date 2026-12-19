import { unstable_rethrow } from "next/navigation";
import { supabase } from "@/lib/supabase/db";
import { MaybeArray, unwrapFirst } from "@/lib/supabase/helpers";
import { getWheelSettingConfig } from "@/lib/system/serverConfig";
import {
  WHEEL_CONSTANTS,
  WHEEL_ASSETS,
  WHEEL_PRIZE_TYPES,
} from "@/constants/wheel";
import { formatShortDateTime } from "@/lib/date";
import { escapeSqlWildcards, logServerError } from "@/lib/utils";
import {
  WheelSlotItem,
  WheelGeneralSettings,
  WheelStatisticsData,
  WheelPrizeType,
  WheelSpinHistoryItem,
  WheelSpinHistoryPageData,
} from "../types";
import {
  DEFAULT_WHEEL_SETTINGS,
  EMPTY_WHEEL_STATISTICS,
} from "../constants/prizeConfig";
import {
  buildWheelCategories,
  buildTopFrequentItems,
  calculateTheoreticalRtp,
} from "../utils/wheelUtils";

export interface InitialWheelConfigData {
  slots: WheelSlotItem[];
  settings: WheelGeneralSettings;
  stats: WheelStatisticsData;
}

interface DbWheelStatsSummary {
  total_historical_spins: number;
  all_time_rewarded_coins: number;
  all_time_spin_fee_collected: number;
  all_time_total_collected?: number;
  all_time_net_coins_flow?: number;
  hit_counts: Record<string, number>;
}

interface JoinedSpinHistoryRow {
  id: string;
  prize_label_snapshot: string;
  prize_type_snapshot: string;
  spin_cost: number;
  reward_coins: number;
  reward_free_spins: number;
  is_free_spin: boolean;
  created_at: string;
  users?: MaybeArray<{
    full_name?: string | null;
    avatar_url?: string | null;
    classes?: MaybeArray<{
      class_name?: string | null;
    }>;
  }>;
}

export interface GetWheelSpinHistoryParams {
  page?: number;
  limit?: number;
  cursor?: string;
  search?: string;
  prizeType?: "all" | WheelPrizeType;
}

function encodeSpinCursor(createdAt: string, id: string): string {
  return `${createdAt}|${id}`;
}

function decodeSpinCursor(
  cursor?: string
): { createdAt: string; id: string } | null {
  if (!cursor) return null;
  const sepIndex = cursor.lastIndexOf("|");
  if (sepIndex <= 0) return null;
  const createdAt = cursor.slice(0, sepIndex).trim();
  const id = cursor.slice(sepIndex + 1).trim();
  if (!createdAt || !id) return null;
  return { createdAt, id };
}

/**
 * Truy xuất lịch sử quay thưởng theo keyset cursor (chống trùng dòng khi có lượt quay mới)
 * kèm bộ lọc theo loại giải thưởng & tìm kiếm tên học sinh / giải thưởng
 */
export async function getWheelSpinHistoryPageServer(
  params: GetWheelSpinHistoryParams = {}
): Promise<WheelSpinHistoryPageData> {
  const safePage = Math.max(1, params.page ?? 1);
  const safeLimit = Math.min(
    WHEEL_CONSTANTS.MAX_SPINS_PAGE_LIMIT,
    Math.max(1, params.limit ?? WHEEL_CONSTANTS.RECENT_WINNERS_LIMIT)
  );
  const parsedCursor = decodeSpinCursor(params.cursor);
  const prizeType = params.prizeType ?? "all";
  const search = params.search?.trim() ?? "";

  let matchedStudentIds: string[] | null = null;
  if (search) {
    const pattern = `%${escapeSqlWildcards(search)}%`;
    const { data: matchedUsers } = await supabase
      .from("users")
      .select("id")
      .eq("role", "student")
      .ilike("full_name", pattern)
      .limit(200);
    matchedStudentIds = (matchedUsers ?? []).map((u) => u.id);
  }

  let query = supabase
    .from("wheel_spins")
    .select(
      "id, prize_label_snapshot, prize_type_snapshot, spin_cost, reward_coins, reward_free_spins, is_free_spin, created_at, users(full_name, avatar_url, classes!users_class_id_fkey(class_name))",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (prizeType !== "all") {
    query = query.eq("prize_type_snapshot", prizeType);
  }

  if (search) {
    const pattern = `%${escapeSqlWildcards(search)}%`;
    if (matchedStudentIds && matchedStudentIds.length > 0) {
      query = query.or(
        `prize_label_snapshot.ilike.${pattern},student_id.in.(${matchedStudentIds.join(",")})`
      );
    } else {
      query = query.ilike("prize_label_snapshot", pattern);
    }
  }

  if (parsedCursor) {
    query = query
      .or(
        `created_at.lt.${parsedCursor.createdAt},and(created_at.eq.${parsedCursor.createdAt},id.lt.${parsedCursor.id})`
      )
      .limit(safeLimit + 1);
  } else {
    const offset = (safePage - 1) * safeLimit;
    query = query.range(offset, offset + safeLimit);
  }

  const { data, count, error } = await query;

  if (error || !data) {
    if (error) {
      logServerError("Lỗi truy vấn lịch sử vòng quay:", error);
    }
    return {
      items: [],
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: 0,
        has_more: false,
        next_cursor: null,
      },
    };
  }

  const rawRows = data as unknown as JoinedSpinHistoryRow[];
  const has_more = rawRows.length > safeLimit;
  const pageRows = has_more ? rawRows.slice(0, safeLimit) : rawRows;
  const lastRow = pageRows[pageRows.length - 1];
  const next_cursor =
    has_more && lastRow
      ? encodeSpinCursor(lastRow.created_at, lastRow.id)
      : null;

  const items: WheelSpinHistoryItem[] = pageRows.map((row) => {
    const userObj = unwrapFirst(row.users);
    const classObj = unwrapFirst(userObj?.classes);

    return {
      id: row.id,
      student_name: userObj?.full_name || "Học sinh",
      class_name: classObj?.class_name || "Chưa xếp lớp",
      avatar_url: userObj?.avatar_url || WHEEL_ASSETS.DEFAULT_AVATAR,
      prize_label_snapshot: row.prize_label_snapshot,
      prize_type_snapshot:
        (row.prize_type_snapshot as WheelPrizeType) || WHEEL_PRIZE_TYPES.COIN,
      spin_cost: row.spin_cost || 0,
      reward_coins: row.reward_coins || 0,
      reward_free_spins: row.reward_free_spins || 0,
      is_free_spin: Boolean(row.is_free_spin),
      created_at: formatShortDateTime(row.created_at),
    };
  });

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: count ?? items.length,
      has_more,
      next_cursor,
    },
  };
}

/**
 * Server Service: Truy xuất dữ liệu cấu hình vòng quay trực tiếp từ CSDL Supabase
 * - Chỉ lấy các ô chưa bị xóa mềm (`is_deleted = false`)
 * - Dùng `getWheelSettingConfig()` có RAM cache 5 phút
 * - Đẩy phép gộp thống kê xuống Postgres RPC `get_wheel_config_stats` (1 scan duy nhất)
 * - KHÔNG tải lịch sử `wheel_spins` trên SSR (lazy-load khi người dùng bấm sang Tab 2)
 */
export async function getInitialWheelConfigServer(): Promise<InitialWheelConfigData> {
  try {
    const [prizesRes, settings, statsRpcRes] = await Promise.all([
      supabase
        .from("wheel_prizes")
        .select(
          "id, slot_order, label, short_label, prize_type, reward_coins, reward_free_spins, probability_weight, is_active, is_locked"
        )
        .eq("is_deleted", false)
        .order("slot_order", { ascending: true }),

      getWheelSettingConfig(),

      supabase.rpc("get_wheel_config_stats"),
    ]);

    const dbSummary = (statsRpcRes.data as DbWheelStatsSummary | null) || {
      total_historical_spins: 0,
      all_time_rewarded_coins: 0,
      all_time_spin_fee_collected: 0,
      hit_counts: {},
    };

    const totalSpinsCount = Number(dbSummary.total_historical_spins) || 0;
    const hitCounts = dbSummary.hit_counts || {};

    let slots: WheelSlotItem[] = [];
    if (prizesRes.data && prizesRes.data.length > 0) {
      slots = prizesRes.data.map((p, idx) => {
        const hits = Number(hitCounts[p.id]) || 0;
        const actualRate =
          totalSpinsCount > 0
            ? Number(((hits / totalSpinsCount) * 100).toFixed(1))
            : 0;

        return {
          id: p.id,
          slot_order: p.slot_order || idx + 1,
          label: p.label,
          short_label: p.short_label,
          prize_type: p.prize_type as WheelPrizeType,
          reward_coins: p.reward_coins || 0,
          reward_free_spins: p.reward_free_spins || 0,
          probability_weight: Math.max(
            WHEEL_CONSTANTS.MIN_SLOT_WEIGHT,
            p.probability_weight || WHEEL_CONSTANTS.MIN_SLOT_WEIGHT
          ),
          is_active: p.is_active ?? true,
          is_locked: p.is_locked ?? false,
          stats: {
            total_hits: hits,
            actual_rate: actualRate,
          },
        };
      });
    }

    const allTimeRewardedCoins = Number(dbSummary.all_time_rewarded_coins) || 0;
    const allTimeSpinFeeCollected =
      Number(dbSummary.all_time_spin_fee_collected) || 0;

    const netCoinsFlow =
      typeof dbSummary.all_time_net_coins_flow === "number"
        ? Number(dbSummary.all_time_net_coins_flow)
        : allTimeRewardedCoins -
          (Number(dbSummary.all_time_total_collected) ||
            allTimeSpinFeeCollected);

    const activeSlots = slots.filter((s) => s.is_active);
    const totalWeight = activeSlots.reduce(
      (sum, s) => sum + s.probability_weight,
      0
    );

    const rtpRate =
      allTimeSpinFeeCollected > 0
        ? Number(
            ((allTimeRewardedCoins / allTimeSpinFeeCollected) * 100).toFixed(1)
          )
        : calculateTheoreticalRtp(activeSlots, totalWeight, settings.spin_cost);

    const stats: WheelStatisticsData = {
      total_historical_spins: totalSpinsCount,
      net_coins_flow: netCoinsFlow,
      rtp_rate: rtpRate,
      total_weight: totalWeight,
      is_weight_balanced: totalWeight === WHEEL_CONSTANTS.TARGET_TOTAL_WEIGHT,
      categories: buildWheelCategories(activeSlots, totalWeight),
      top_frequent_items: buildTopFrequentItems(
        slots,
        totalWeight,
        totalSpinsCount
      ),
    };

    return {
      slots,
      settings,
      stats,
    };
  } catch (error) {
    unstable_rethrow(error);
    logServerError("Lỗi khi tải cấu hình vòng quay trên server:", error);
    return {
      slots: [],
      settings: DEFAULT_WHEEL_SETTINGS,
      stats: EMPTY_WHEEL_STATISTICS,
    };
  }
}
