import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";

/**
 * Các hằng số cấu hình phân hệ Hồ sơ & Danh sách học sinh theo lớp
 */

export const ROSTER_PAGE_SIZE_OPTIONS: number[] = [
  ...TABLE_PAGINATION_DEFAULTS.PAGE_SIZE_OPTIONS,
];
export const DEFAULT_ROSTER_PAGE_SIZE: number =
  TABLE_PAGINATION_DEFAULTS.PAGE_SIZE;
