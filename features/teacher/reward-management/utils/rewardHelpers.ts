import {
  ExchangeChoiceType,
  REWARD_EXCEL_CONFIG,
} from "@/constants/rewards";
import { formatDate } from "@/lib/date";
import { ExchangeExportStatus } from "../types";

const EXPORT_STATUS_ORDER: readonly ExchangeExportStatus[] = [
  "completed",
  "pending",
  "rejected",
];

/**
 * Chuyển chuỗi tiếng Việt có dấu thành không dấu (ASCII) để tránh lỗi tên file khi tải xuống
 */
export function removeVietnameseAccents(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

/**
 * Kiểm tra đường dẫn URL quà tặng có hợp lệ và an toàn (chỉ cho phép http/https, chống javascript: XSS)
 */
export function isSafeHttpUrl(url?: string | null): url is string {
  return Boolean(url && /^https?:\/\//i.test(url.trim()));
}

/**
 * Kiểm tra hình thức đổi có phải là nhóm Quà tặng vật lý (tự chọn xu hoặc quà vòng quay Spin)
 */
export function isGiftChoiceType(choiceType: string): boolean {
  return (
    choiceType === ExchangeChoiceType.GIFT ||
    choiceType === ExchangeChoiceType.SPIN_GIFT
  );
}

/**
 * Tạo hậu tố tên file theo tập trạng thái đã chọn (nếu chọn đủ thì dùng "Tat_ca")
 */
export function buildExportScopeSuffix(
  statuses: ExchangeExportStatus[],
  isAllSelected: boolean
): string {
  if (isAllSelected || statuses.length === 0) {
    return REWARD_EXCEL_CONFIG.FILE_SUFFIX_BY_SCOPE.all;
  }

  const ordered = EXPORT_STATUS_ORDER.filter((s) => statuses.includes(s));
  if (ordered.length === EXPORT_STATUS_ORDER.length) {
    return REWARD_EXCEL_CONFIG.FILE_SUFFIX_BY_SCOPE.all;
  }

  return ordered
    .map((s) => REWARD_EXCEL_CONFIG.FILE_SUFFIX_BY_SCOPE[s])
    .join("_");
}

/**
 * Tạo tên file Excel mặc định (không kèm phần mở rộng .xlsx) theo lớp, kỳ chốt sổ và tập trạng thái
 * - Đặt ở helper nhẹ để Popup Xuất Excel dùng ngay mà không kéo bundle xlsx-js-style
 */
export function buildDefaultRewardExportBaseName(options: {
  className?: string;
  month?: number | "all";
  year?: number | "all";
  statuses?: ExchangeExportStatus[];
  isAllSelected?: boolean;
  now?: Date;
}): string {
  const {
    className,
    month,
    year,
    now = new Date(),
  } = options;
                                
  const safeClassName =
    className && className !== "all"
      ? `_${removeVietnameseAccents(className.trim()).replace(/\s+/g, "_")}`
      : "";

  const safeYear = year === "all" || !year ? "MoiNam" : year;
  const safePeriod =
    month === "all" || !month ? `_Nam_${safeYear}` : `_T${month}_${safeYear}`;
  const timestamp = formatDate(now, "yyyyMMdd_HHmm");

  return `Danh_sach_doi_thuong_${safeClassName}${safePeriod}_${timestamp}`;
}

/**
 * Làm sạch tên file giáo viên tự nhập và đảm bảo kết thúc đúng 1 lần bằng `.xlsx`
 */
export function sanitizeRewardExcelFileName(
  rawName: string | undefined,
  fallbackBaseName: string
): string {
  const withoutExt = (rawName ?? "").trim().replace(/\.xlsx$/i, "").trim();
  const asciiName = removeVietnameseAccents(withoutExt);
  const sanitized = asciiName
    .replace(/[^a-zA-Z0-9._\-\s]+/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  const finalBase = sanitized || fallbackBaseName;
  return `${finalBase}.xlsx`;
}
