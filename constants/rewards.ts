/**
 * ==============================================================================
 * REWARDS & COIN EXCHANGE CONSTANTS & ENUMS
 * - Định nghĩa tập trung các hằng số quy chuẩn đổi thưởng
 * - Đồng bộ 100% với Postgres ENUM trong CSDL:
 *   + monthly_exchange_status
 *   + monthly_exchange_choice
 * ==============================================================================
 */

export const REWARD_CONFIG = {
  /** Bước quy đổi xu mặc định (Ví dụ: 5.000 xu) */
  DEFAULT_COIN_STEP: 5000,
  /** Số tiền VND tương ứng với mỗi bước quy đổi (Ví dụ: 25.000 VNĐ) */
  DEFAULT_VND_PER_STEP: 25000,
  /** Số xu tối thiểu để có thể gửi yêu cầu đổi thưởng */
  MIN_EXCHANGE_COINS: 5000,
  /** Hạn mức tối đa cho mỗi Hộp quà trúng thưởng Vòng quay (VNĐ) */
  MAX_SPIN_GIFT_VND: 25000,
  /** Số xu quy đổi tương đương của mỗi Hộp quà trúng thưởng Vòng quay */
  SPIN_GIFT_EQUIVALENT_COINS: 5000,
} as const;

export const COIN_STEP = REWARD_CONFIG.DEFAULT_COIN_STEP;
export const VND_PER_STEP = REWARD_CONFIG.DEFAULT_VND_PER_STEP;
export const MAX_SPIN_GIFT_VND = REWARD_CONFIG.MAX_SPIN_GIFT_VND;
export const SPIN_GIFT_EQUIVALENT_COINS = REWARD_CONFIG.SPIN_GIFT_EQUIVALENT_COINS;

/**
 * 1. Trạng thái yêu cầu đổi quà hàng tháng (monthly_exchange_requests.status)
 */
export const ExchangeRequestStatus = {
  /** Đang chờ giáo viên / admin xét duyệt */
  PENDING: "pending",
  /** Đã trao tiền / quà thực tế thành công (quy trình 1 chạm: duyệt là trao quà hoàn tất) */
  COMPLETED: "completed",
  /** Từ chối yêu cầu đổi quà (hoàn lại xu) */
  REJECTED: "rejected",
  /** Học sinh hoặc phụ huynh tự hủy yêu cầu */
  CANCELLED: "cancelled",
} as const;

export type ExchangeRequestStatusType =
  (typeof ExchangeRequestStatus)[keyof typeof ExchangeRequestStatus];
export type ExchangeRequestStatus = ExchangeRequestStatusType;

export const ALL_EXCHANGE_REQUEST_STATUSES: readonly ExchangeRequestStatusType[] = [
  ExchangeRequestStatus.PENDING,
  ExchangeRequestStatus.COMPLETED,
  ExchangeRequestStatus.REJECTED,
  ExchangeRequestStatus.CANCELLED,
] as const;

export const EXCHANGE_REQUEST_STATUS_LABELS: Record<ExchangeRequestStatusType, string> = {
  [ExchangeRequestStatus.PENDING]: "Chờ duyệt",
  [ExchangeRequestStatus.COMPLETED]: "Đã duyệt",
  [ExchangeRequestStatus.REJECTED]: "Từ chối",
  [ExchangeRequestStatus.CANCELLED]: "Đã hủy",
};

/**
 * Trọng số sắp xếp mặc định theo trạng thái đơn đổi quà
 */
export const EXCHANGE_STATUS_SORT_WEIGHT: Record<ExchangeRequestStatusType, number> = {
  [ExchangeRequestStatus.PENDING]: 1,
  [ExchangeRequestStatus.COMPLETED]: 2,
  [ExchangeRequestStatus.REJECTED]: 3,
  [ExchangeRequestStatus.CANCELLED]: 4,
};

/**
 * 2. Hình thức nhận quà đổi thưởng (monthly_exchange_requests.choice_type)
 */
export const ExchangeChoiceType = {
  /** Đổi thành tiền thật (VNĐ) qua hình thức nhận tiền mặt hoặc chuyển khoản */
  CASH: "cash",
  /** Đổi thành quà tặng tự chọn (sách vở, đồ chơi, link sản phẩm Shopee/Tiki...) */
  GIFT: "gift",
  /** Quà tặng tự chọn trúng từ Vòng quay may mắn (Miễn phí xu, giới hạn theo hộp quà) */
  SPIN_GIFT: "spin_gift",
} as const;

export type ExchangeChoiceTypeValue = "cash" | "gift" | "spin_gift";
export type ExchangeChoiceType = ExchangeChoiceTypeValue;

export const ALL_EXCHANGE_CHOICE_TYPES: readonly ExchangeChoiceTypeValue[] = [
  ExchangeChoiceType.CASH,
  ExchangeChoiceType.GIFT,
  ExchangeChoiceType.SPIN_GIFT,
] as const;

export const EXCHANGE_CHOICE_TYPE_LABELS: Record<ExchangeChoiceTypeValue, string> = {
  [ExchangeChoiceType.CASH]: "Tiền mặt",
  [ExchangeChoiceType.GIFT]: "Quà tự chọn",
  [ExchangeChoiceType.SPIN_GIFT]: "Quà tuỳ chọn (Spin)",
};

/**
 * 3. Lý do gợi ý nhanh khi từ chối đơn đổi quà (Tách thông minh theo Tiền mặt vs Quà tặng)
 */
export const REWARD_REJECT_QUICK_REASONS = {
  DEFAULT_REASON: "Yêu cầu đổi quà chưa phù hợp.",
  CASH: [
    "Thông tin nhận tiền chưa chính xác",
    "Phụ huynh muốn đổi sang nhận quà tự chọn",
    "Số xu quy đổi cần kiểm tra lại",
    "Tạm hoãn đối soát cuối tháng",
  ],
  GIFT: [
    "Link món quà bị lỗi hoặc hết hàng",
    "Sản phẩm đổi giá vượt quá mức quy đổi",
    "Sản phẩm này không phù hợp với em",
    "Thiếu ghi chú phân loại (màu sắc, kích cỡ)",
  ],
} as const;

/**
 * 4. Cấu hình xuất file Excel danh sách chi trả thưởng
 */
export const REWARD_EXCEL_CONFIG = {
  ORG_TITLE: "HỆ THỐNG QUẢN LÝ ĐỔI THƯỞNG HEO ĐẤT - SPARK THE PRESENT",
  REPORT_TITLE: "DANH SÁCH CHI TRẢ THƯỞNG HEO ĐẤT (ĐÃ DUYỆT)",
  REPORT_TITLES: {
    all: "DANH SÁCH YÊU CẦU ĐỔI THƯỞNG HEO ĐẤT (TẤT CẢ ĐANG LỌC)",
    completed: "DANH SÁCH CHI TRẢ THƯỞNG HEO ĐẤT (ĐÃ DUYỆT)",
    pending: "DANH SÁCH YÊU CẦU ĐỔI THƯỞNG HEO ĐẤT (CHỜ DUYỆT)",
    rejected: "DANH SÁCH YÊU CẦU ĐỔI THƯỞNG HEO ĐẤT (ĐÃ TỪ CHỐI)",
  },
  FILE_SUFFIX_BY_SCOPE: {
    all: "Tat_ca",
    completed: "Da_duyet",
    pending: "Cho_duyet",
    rejected: "Da_tu_choi",
  },
  SHEET_NAME: "Doi_Thuong_Heo_Dat",
  SIGNER_LEFT_TITLE: "NGƯỜI LẬP DANH SÁCH",
  SIGNER_RIGHT_TITLE: "GIÁO VIÊN PHỤ TRÁCH / BỘ PHẬN THƯỞNG",
  PRIMARY_HEX: "0A62D6",
  PRIMARY_DARK_HEX: "084DB0",
} as const;

/**
 * Lấy nhãn hiển thị chuẩn cho hình thức đổi quà
 */
export function getExchangeChoiceTypeLabel(choiceType: string): string {
  if (choiceType === ExchangeChoiceType.CASH) {
    return EXCHANGE_CHOICE_TYPE_LABELS[ExchangeChoiceType.CASH];
  }
  if (choiceType === ExchangeChoiceType.SPIN_GIFT) {
    return EXCHANGE_CHOICE_TYPE_LABELS[ExchangeChoiceType.SPIN_GIFT];
  }
  return EXCHANGE_CHOICE_TYPE_LABELS[ExchangeChoiceType.GIFT];
}
