import { AI_ERROR_TYPE_META } from "@/constants";

export { AI_ERROR_TYPE_META };

/**
 * ==============================================================================
 * CẤU HÌNH TẬP TRUNG PHÂN HỆ DUYỆT BÀI TẬP (ZERO HARDCODE)
 * - Mọi ngưỡng điểm, giới hạn xu, thông số AI polling, zoom ảnh, định dạng ngày
 *   và câu nhận xét mặc định đều quản lý tập trung tại đây
 * ==============================================================================
 */
export const SUBMISSION_GRADING_CONFIG = {
  /** Giá trị fallback khi chưa đọc được cấu hình `late_submission_grace_days` từ System Settings */
  OVERVIEW_EXPIRED_WINDOW_DAYS: 7,
  /** Ngưỡng điểm AI tối thiểu để đủ điều kiện "Duyệt nhanh bài hợp lệ" */
  VALID_AI_BATCH_APPROVE_MIN_SCORE: 8.0,
  /** Mức trừ điểm mặc định cho lỗi AI (fallback nếu chưa tải được từ System Settings) */
  DEFAULT_MAJOR_ERROR_PENALTY: 1,
  DEFAULT_MINOR_ERROR_PENALTY: 0.5,
  /** Điểm tối thiểu / tối đa thang 10 */
  MIN_SCORE: 0,
  MAX_SCORE: 10,
  SCORE_STEP: 0.1,
  /** Các mức điểm chọn nhanh trong bảng chấm bài */
  SCORE_PRESETS: [10, 9.5, 9, 8.5] as readonly number[],
  /** Giới hạn xu thưởng thủ công */
  MIN_COINS: 0,
  MAX_MANUAL_COINS: 500,
  /** Bước cộng thêm xu khích lệ & mức vượt trần tối đa cho phép */
  BONUS_STEP_COINS: 5,
  MAX_BONUS_OVER_CAP: 10,
  /** Số câu hỏi tối đa cho input chỉnh sửa số câu đúng/tổng số câu */
  MAX_QUESTION_COUNT: 999,
  /** Nhãn mặc định khi không có tên giáo viên duyệt */
  DEFAULT_REVIEWER_NAME: "Giáo viên",
  /** Nhãn mặc định khi không có tên học sinh */
  DEFAULT_STUDENT_NAME: "Học sinh",
  /** Lời phê mặc định khi duyệt 1 bài nếu cô không nhập */
  DEFAULT_APPROVE_FEEDBACK:
    "Cô đã kiểm tra bài làm, con hoàn thành rất tốt! 🌟",
  /** Lý do mặc định khi yêu cầu học sinh nộp lại nếu cô không nhập */
  DEFAULT_REJECT_FEEDBACK:
    "Ảnh bài làm chưa rõ hoặc chưa đủ yêu cầu, con kiểm tra và nộp lại giúp cô nhé!",
  /** Lời phê mặc định khi duyệt nhanh hàng loạt */
  DEFAULT_BATCH_APPROVE_FEEDBACK:
    "Bài làm đạt chuẩn, cô duyệt thưởng xu theo đề xuất của AI! 🌟",
  /** Số bài tối đa cho mỗi lượt Chấm AI hàng loạt để đảm bảo thời gian phản hồi */
  MAX_BATCH_AI_GRADE_COUNT: 15,
  /** Số lượng luồng AI chạy song song mỗi nhịp trong Chấm AI hàng loạt */
  BATCH_AI_CONCURRENCY: 2,
  /** Khoảng nghỉ (ms) giữa các chunk khi Chấm AI hàng loạt để tránh Rate Limit 429 */
  BATCH_AI_CHUNK_DELAY_MS: 300,
  /** Thông số tự động poll trạng thái AI đang chấm nền trên Level 2 */
  AI_POLLING_INTERVAL_MS: 4000,
  AI_POLLING_MAX_AGE_MS: 5 * 60 * 1000,
} as const;

/**
 * Tham số cấu hình cho bộ Soi ảnh đa trang (`useImageViewer`)
 */
export const IMAGE_VIEWER_CONFIG = {
  MIN_ZOOM: 50,
  MAX_ZOOM: 350,
  DEFAULT_ZOOM: 100,
  DOUBLE_CLICK_ZOOM: 200,
  BUTTON_ZOOM_STEP: 25,
  WHEEL_ZOOM_STEP: 15,
  PRELOAD_NEXT_IMAGES_COUNT: 3,
} as const;

/**
 * Chuẩn hóa định dạng ngày tháng dùng chung toàn phân hệ Duyệt bài tập
 */
export const SUBMISSION_DATE_FORMATS = {
  DUE_FULL: "HH:mm - dd/MM/yyyy",
  SHORT: "HH:mm - dd/MM",
  VIEWER_SUBMITTED: "HH:mm dd/MM/yyyy",
  MEDIA_PURGED: "dd/MM/yyyy HH:mm",
} as const;

/**
 * Đường dẫn tài nguyên hình ảnh dùng trong phân hệ Duyệt bài tập
 */
export const SUBMISSION_MEDIA_PATHS = {
  PLATFORM_PROOF_THUMBNAIL: "/submissions/capture.webp",
  SUBJECTIVE_WRITING_THUMBNAIL: "/submissions/write.webp",
  COIN_ICON: "/coin.webp",
  FALLBACK_PROOF_IMAGE: "/book/book.svg",
} as const;

/**
 * Các thông điệp trạng thái lỗi dùng chung (Overview & Detail)
 */
export const SUBMISSION_ERROR_TEXTS = {
  OVERVIEW_LOAD_TITLE: "Không thể tải danh sách bài tập cần duyệt",
  OVERVIEW_LOAD_DESC:
    "Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử tải lại để xem tiến độ nộp bài mới nhất.",
  DETAIL_LOAD_TITLE: "Không thể tải chi tiết bài tập",
  DETAIL_LOAD_DESC:
    "Đã xảy ra lỗi khi tải danh sách học sinh và bài nộp. Vui lòng thử lại.",
} as const;

/**
 * Gợi ý nhận xét nhanh 1-click dành cho Giáo viên khi duyệt bài
 */
export const QUICK_TEACHER_FEEDBACKS: readonly string[] = [
  "Chữ viết rất nắn nót, trình bày vở sạch đẹp! Cô khen con nhé 🌟",
  "Bài làm đúng yêu cầu, con chú ý ôn lại các lỗi ngữ pháp AI đã gạch chân nhé.",
  "Vốn từ vựng phong phú, đặt câu tự nhiên và sáng tạo!",
  "Hoàn thành xuất sắc 100% câu hỏi, tiếp tục phát huy nhé con!",
];

/**
 * Gợi ý lý do yêu cầu học sinh làm lại / chụp lại bài (`rejected`)
 */
export const QUICK_REJECT_REASONS: readonly string[] = [
  "Ảnh chụp bị mờ và thiếu ánh sáng, con chụp lại rõ nét dưới ánh đèn nhé!",
  "Con chụp thiếu trang vở bài làm, vui lòng chụp đủ các trang và nộp lại.",
  "Ảnh chụp bị ngược/nghiêng mất góc chữ, con chụp thẳng trang vở giúp cô nhé.",
  "Bài làm chưa đúng yêu cầu đề bài, con đọc kỹ hướng dẫn rồi viết lại nhé.",
];
