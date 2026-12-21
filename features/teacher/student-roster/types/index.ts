import {
  StudentMissionStatusType,
  MissionSubmissionTypeValue,
  ExchangeRequestStatusType,
  ExchangeChoiceTypeValue,
  PetExpSourceValue,
} from "@/constants";
import { StudentMonthlyLeaderboardSummary } from "@/features/teacher/leaderboard/types";

export type StudentRosterStatusFilter = "all" | "active" | "locked";
export type RosterExportSource = "table" | "selected";

export type StudentRosterSortField =
  | "full_name"
  | "current_coins"
  | "completed_missions_count"
  | "redeemed_rewards_count"
  | "monthly_leaderboard";

export type SortOrder = "asc" | "desc" | "none";

export type ExchangeChoiceType = ExchangeChoiceTypeValue | "save_piggy";
export type ExchangeRequestStatus = ExchangeRequestStatusType;

/**
 * Chi tiết phiếu đổi quà tinh gọn cho Modal Đổi quà trên Roster
 */
export interface MonthlyExchangeRequestItem {
  id: string;
  month: number;
  year: number;
  choice_type: ExchangeChoiceType;
  coins_to_exchange: number;
  amount_vnd: number;
  shopee_product_url?: string | null;
  shopee_note?: string | null;
  status: ExchangeRequestStatus;
}

/**
 * Thực thể Học sinh trong danh sách Roster theo lớp
 */
export interface TeacherRosterStudent {
  id: string;
  full_name: string;
  avatar_url: string;
  phone_zalo?: string;
  class_id?: string;
  class_name?: string;
  current_coins: number;
  total_earned_coins: number;
  free_spins: number;
  redeemed_rewards_count: number;
  pets_count?: number;
  completed_missions_count: number;
  total_missions_count: number;
  pending_missions_count?: number;
  exempt_missions_count?: number;
  late_missions_count?: number;
  last_login_at: string;
  last_login_at_iso?: string | null;
  joined_at_iso?: string | null;
  pin_status: "ok" | "locked" | "failed_attempts";
  failed_login_attempts: number;
  locked_until?: string | null;
  is_active: boolean;
  monthly_leaderboard?: StudentMonthlyLeaderboardSummary | null;
}

export type RosterMissionProgressStatus = StudentMissionStatusType;
export type RosterSubmissionType = MissionSubmissionTypeValue;

/**
 * Chi tiết bài tập đã giao tinh gọn cho Modal Tiến độ bài tập
 */
export interface RosterAssignedMissionItem {
  id: string;
  mission_id: string;
  title: string;
  description: string;
  submission_type: RosterSubmissionType;
  reward_coins: number;
  min_reward_coins?: number;
  max_reward_coins?: number;
  status: RosterMissionProgressStatus;
  is_late: boolean;
  assigned_at: string;
  deadline?: string;
  submitted_at?: string | null;
  earned_coins?: number;
  teacher_feedback?: string | null;
  proof_image_urls?: string[];
}

export type RosterPetExpSourceType = PetExpSourceValue;

/**
 * Bản ghi nhật ký nhận EXP tinh gọn của thú cưng
 */
export interface RosterPetExpLogItem {
  id: string;
  source_type: RosterPetExpSourceType;
  exp_amount: number;
  stage_before: number;
  stage_after: number;
  created_at_formatted: string;
}

export interface RosterPetExpLogsPageResponse {
  items: RosterPetExpLogItem[];
  hasMore: boolean;
  total: number;
}

export interface BatchAdjustCoinsPayload {
  student_ids: string[];
  type: "add" | "deduct";
  amount: number;
  spins_change?: number;
  reason: string;
  tx_type?: string;
}

export interface BatchInitCoinsItemPayload {
  student_id: string;
  target_coins: number;
}

export interface BatchInitCoinsPayload {
  items: BatchInitCoinsItemPayload[];
}

export interface AdjustedStudentCoinItem {
  student_id: string;
  new_coins: number;
  new_spins: number;
  new_total_earned: number;
}
