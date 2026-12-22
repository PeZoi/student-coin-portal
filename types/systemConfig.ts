export type SessionDurationUnit = "minutes" | "hours" | "days";

export interface AuthSecurityConfig {
  max_failed_attempts: number;
  lockout_minutes: number;
  auto_reset_on_success: boolean;
  student_session_duration: number;
  student_session_unit: SessionDurationUnit;
  staff_session_duration: number;
  staff_session_unit: SessionDurationUnit;
}

export interface WheelSettingConfig {
  spin_cost: number;
  allow_free_spin: boolean;
  is_maintenance?: boolean;
}

export interface ExchangeSettingConfig {
  min_exchange_coins: number;
  step_coins: number;
  vnd_per_step: number;
  max_spin_gift_vnd: number;
  is_exchange_window_enabled: boolean;
  exchange_open_day: number;
  exchange_close_day: number;
}

export interface LeaderboardBoardRewardTier {
  top1_coins: number;
  top2_coins: number;
  top3_coins: number;
}

export type LeaderboardCutoffDayMode = "last_day_of_month" | "fixed_day";

export interface MonthlyRewardSettingConfig {
  /** Tương thích ngược với cấu hình cũ (đồng bộ từ boards.top_coins) */
  top1_bonus_coins: number;
  top2_bonus_coins: number;
  top3_bonus_coins: number;
  /** Chế độ chọn ngày chốt sổ: cuối tháng (28/29/30/31) hoặc ngày cố định (1-28) */
  cutoff_day_mode?: LeaderboardCutoffDayMode;
  /** Ngày chốt cố định trong tháng (1-28), áp dụng khi cutoff_day_mode === "fixed_day" */
  cutoff_day?: number;
  /** Giờ:phút chốt sổ theo múi giờ Việt Nam GMT+7 (định dạng HH:mm, mặc định 23:59) */
  cutoff_time?: string;
  /** Bật/tắt chế độ tự động chốt sổ cuối kỳ */
  auto_close_enabled?: boolean;
  /** Cơ cấu xu thưởng Top 1/2/3 riêng biệt cho cả 3 bảng xếp hạng */
  boards?: {
    top_coins: LeaderboardBoardRewardTier;
    progress_leaders: LeaderboardBoardRewardTier;
    progress_risers: LeaderboardBoardRewardTier;
  };
}

export interface MaintenanceSettingConfig {
  is_maintenance_mode: boolean;
  maintenance_message: string;
}

export interface PetSettingConfig {
  coin_to_exp_ratio: number;
  enable_starter_pet_gacha: boolean;
}

export type AiThinkingMode = "off" | "low" | "high";

export interface AiSystemSettingConfig {
  api_url: string;
  api_key: string;
  model_name: string;
  thinking_mode: AiThinkingMode;
  timeout_seconds: number;
  major_error_penalty: number;
  minor_error_penalty: number;
  feedback_style_guide: string;
}

export interface ReportEmailTemplateStoredConfig {
  subject_template: string;
  heading: string;
  intro_text: string;
  cta_label: string;
  detail_path: string;
  attach_excel: boolean;
  excel_file_name_prefix: string;
  footer_note: string;
}

export interface ReportEmailSettingConfig {
  brand_name: string;
  logo_url: string;
  portal_base_url: string;
  templates: {
    submissions: ReportEmailTemplateStoredConfig;
    rewards: ReportEmailTemplateStoredConfig;
  };
}

/**
 * Cấu hình phạm vi & chống spam thông báo Telegram lưu trong `system_settings`
 * (Bot Token, Chat ID / Channel ID và Topic ID luôn đọc từ `.env`)
 */
export interface TelegramSettingConfig {
  enabled: boolean;
  notify_api_500: boolean;
  notify_cron_errors: boolean;
  notify_cron_success: boolean;
  notify_ai_grading_failed: boolean;
  notify_business_events: boolean;
  error_cooldown_seconds: number;
  disable_notification: boolean;
  ignore_dev_api_errors: boolean;
}

/**
 * Toàn bộ cấu hình hệ thống công khai trả về cho client
 */
export interface SystemPublicConfigs {
  auth_security: AuthSecurityConfig;
  wheel_setting: WheelSettingConfig;
  exchange_setting: ExchangeSettingConfig;
  monthly_reward_setting: MonthlyRewardSettingConfig;
  maintenance_setting: MaintenanceSettingConfig;
  pet_setting?: PetSettingConfig;
  [key: string]: unknown;
}
