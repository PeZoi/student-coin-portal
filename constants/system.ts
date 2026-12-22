import {
  AuthSecurityConfig,
  MaintenanceSettingConfig,
} from "@/types/systemConfig";

/**
 * ==============================================================================
 * SYSTEM & CACHE CONSTANTS
 * ==============================================================================
 */

/**
 * Cấu hình phân trang dùng chung cho toàn bộ các bảng dữ liệu (Tables)
 */
export const TABLE_PAGINATION_DEFAULTS = {
  PAGE: 1,
  PAGE_SIZE: 5,
  MIN_PAGE_SIZE: 5,
  MAX_PAGE_SIZE: 100,
  PAGE_SIZE_OPTIONS: [5, 10, 20, 50] as readonly number[],
} as const;

/**
 * Thời gian sống mặc định của In-Memory Cache trên Server: 5 phút (300.000 ms)
 */
export const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Giá trị cấu hình bảo mật mặc định (Fallback an toàn khi mất kết nối DB)
 */
export const DEFAULT_AUTH_SECURITY_CONFIG: AuthSecurityConfig = {
  max_failed_attempts: 5,
  lockout_minutes: 15,
  auto_reset_on_success: true,
  student_session_duration: 30,
  student_session_unit: "days",
  staff_session_duration: 7,
  staff_session_unit: "days",
};

/**
 * Giá trị cấu hình chế độ bảo trì cổng học sinh mặc định
 */
export const DEFAULT_MAINTENANCE_SETTING_CONFIG: MaintenanceSettingConfig = {
  is_maintenance_mode: false,
  maintenance_message:
    "Hệ thống đang tạm nghỉ để tổng kết xu cuối tháng và nâng cấp tính năng mới. Các con vui lòng quay lại sau nhé!",
};
