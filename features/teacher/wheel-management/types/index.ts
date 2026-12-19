import { WheelPrizeTypeValue } from "@/constants/wheel";

export type WheelPrizeType = WheelPrizeTypeValue;

export interface WheelSlotItem {
  id: string;
  slot_order: number;
  label: string;
  short_label: string;
  prize_type: WheelPrizeType;
  reward_coins: number;
  reward_free_spins: number;
  probability_weight: number;
  is_active: boolean;
  is_locked?: boolean;
  stats?: {
    total_hits: number;
    actual_rate: number;
  };
}

export interface WheelGeneralSettings {
  spin_cost: number;
  allow_free_spin: boolean;
  is_maintenance: boolean;
}

export interface WheelCategoryDistribution {
  type: WheelPrizeType;
  label: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  total_weight: number;
  percentage: number;
  slot_count: number;
}

export interface TopFrequentItem {
  slot_order: number;
  id: string;
  label: string;
  short_label: string;
  prize_type: WheelPrizeType;
  expected_rate: number;
  actual_rate: number;
  total_hits: number;
  diff_percent: number;
}

export interface WheelStatisticsData {
  total_historical_spins: number;
  net_coins_flow: number;
  rtp_rate: number;
  total_weight: number;
  is_weight_balanced: boolean;
  categories: WheelCategoryDistribution[];
  top_frequent_items: TopFrequentItem[];
}

/**
 * Bản ghi lịch sử lượt quay thực tế của học sinh (đã rút gọn các trường không hiển thị trên UI)
 */
export interface WheelSpinHistoryItem {
  id: string;
  student_name: string;
  class_name: string;
  avatar_url: string;
  prize_label_snapshot: string;
  prize_type_snapshot: WheelPrizeType;
  spin_cost: number;
  reward_coins: number;
  reward_free_spins: number;
  is_free_spin: boolean;
  created_at: string;
}

/**
 * Dữ liệu phân trang cho danh sách Lịch sử vòng quay (hỗ trợ keyset cursor + offset)
 */
export interface WheelSpinHistoryPageData {
  items: WheelSpinHistoryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    has_more: boolean;
    next_cursor: string | null;
  };
}
