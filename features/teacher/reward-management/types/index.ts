import {
  ExchangeChoiceTypeValue,
  ExchangeRequestStatusType,
} from "@/constants/rewards";

export type ExchangeFilterStatus = "all" | "pending" | "completed" | "rejected";
export type ExchangeExportStatus = "pending" | "completed" | "rejected";
export type ExchangeExportScope = ExchangeFilterStatus;
export type ExchangeExportSource = "table" | "selected";
export type ExchangeFilterChoiceType = "all" | "cash" | "gift" | "spin_gift";
export type ExchangeViewMode = "table" | "grid";

export type ExchangeSortField =
  | "student_name"
  | "choice_type"
  | "amount_vnd"
  | "status"
  | "created_at";

export type SortOrder = "asc" | "desc" | "none";

/**
 * Dữ liệu yêu cầu đổi quà tinh gọn trả về cho Cổng Giáo viên (đã loại bỏ 4 cột audit nội bộ)
 */
export interface TeacherExchangeRequestItem {
  id: string;
  month: number;
  year: number;
  student_id: string;
  choice_type: ExchangeChoiceTypeValue;
  coins_to_exchange: number;
  amount_vnd: number;
  shopee_product_url?: string | null;
  shopee_note?: string | null;
  rejection_reason?: string | null;
  status: ExchangeRequestStatusType;
  processed_at?: string | null;
  created_at: string;
  student_name: string;
  student_avatar?: string | null;
  class_id?: string | null;
  class_name?: string | null;
  phone_zalo?: string | null;
  processor_name?: string | null;
}

export interface RewardActionResult {
  processed_at: string;
  processor_name: string | null;
}

export interface BatchApproveResult extends RewardActionResult {
  approved_ids: string[];
}
