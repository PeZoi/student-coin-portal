import { MissionSubmissionType, AiGradingErrorType } from "@/constants";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import type { TeacherSelectOption } from "@/components/ui/TeacherSelect";

export const DEFAULT_MISSION_PAGE_SIZE: number = TABLE_PAGINATION_DEFAULTS.PAGE_SIZE;

/**
 * Các giá trị mặc định dùng chung toàn phân hệ Giao bài tập (Zero Hardcode)
 */
export const MISSION_DEFAULTS = {
  LATE_SUBMISSION_GRACE_DAYS: 7,
  DEFAULT_DUE_OFFSET_DAYS: 2,
  DEFAULT_CREATOR_NAME: "Giáo viên",
  DEFAULT_CLASS_NAME: "Lớp học",
} as const;

/**
 * Đường dẫn hình ảnh tài nguyên dùng chung trong phân hệ Giao bài tập
 */
export const MISSION_MEDIA_PATHS = {
  WRITE_ICON: "/submissions/write.webp",
  CAPTURE_ICON: "/submissions/capture.webp",
  COIN_ICON: "/coin.webp",
  WHEEL_COIN_ICON: "/wheel/coin.webp",
} as const;

/**
 * Hằng số đường dẫn hình ảnh icon theo hình thức nộp bài (giữ alias tương thích)
 */
export const SUBMISSION_ICON_PATHS = {
  WRITE: MISSION_MEDIA_PATHS.WRITE_ICON,
  CAPTURE: MISSION_MEDIA_PATHS.CAPTURE_ICON,
} as const;

/**
 * Chuẩn hóa định dạng ngày giờ toàn phân hệ Giao bài tập
 */
export const MISSION_DATE_FORMATS = {
  DATE_ONLY: "dd/MM/yyyy",
  TIME_ONLY: "HH:mm",
  DUE_FULL: "HH:mm - dd/MM/yyyy",
  SUBMITTED_FULL: "dd/MM/yyyy HH:mm",
  DATETIME_LOCAL: "yyyy-MM-dd'T'HH:mm",
  NOTIF_DUE: "HH:mm dd/MM/yyyy",
} as const;

/**
 * Thông điệp lỗi dùng chung trên UI
 */
export const MISSION_ERROR_TEXTS = {
  LIST_LOAD_TITLE: "Không thể tải danh sách bài tập",
  LIST_LOAD_DESC:
    "Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử tải lại để xem tiến độ mới nhất.",
  PROGRESS_LOAD_TITLE: "Không thể tải tiến độ làm bài của học sinh",
  PROGRESS_LOAD_DESC:
    "Đã xảy ra lỗi kết nối máy chủ. Vui lòng bấm Thử lại để tải danh sách học sinh.",
} as const;

export interface SubmissionTypeConfigItem {
  type: MissionSubmissionType;
  label: string;
  description: string;
  iconSrc: string;
  bgClass: string;
  borderClass: string;
}

/**
 * Cấu hình hiển thị theo hình thức nộp bài (`missions.submission_type`)
 */
export const SUBMISSION_TYPE_OPTIONS: SubmissionTypeConfigItem[] = [
  {
    type: MissionSubmissionType.SUBJECTIVE_WRITING,
    label: "Vở viết tay (AI chấm)",
    description: "Học sinh viết vào vở ô ly, AI tự động quét lỗi & giáo viên duyệt",
    iconSrc: SUBMISSION_ICON_PATHS.WRITE,
    bgClass: "bg-purple-50",
    borderClass: "border-purple-200",
  },
  {
    type: MissionSubmissionType.PLATFORM_PROOF,
    label: "Chụp ảnh minh chứng",
    description: "Ảnh chụp màn hình điểm số Quizizz, Wordwall, Azota, Kahoot...",
    iconSrc: SUBMISSION_ICON_PATHS.CAPTURE,
    bgClass: "bg-sky-50",
    borderClass: "border-sky-200",
  },
];

export const SUBMISSION_TYPE_CONFIG: Record<
  MissionSubmissionType,
  SubmissionTypeConfigItem
> = {
  subjective_writing: SUBMISSION_TYPE_OPTIONS[0],
  platform_proof: SUBMISSION_TYPE_OPTIONS[1],
};

/**
 * Các tiêu chí trọng tâm AI chấm lỗi (Khớp `ai_submission_errors.error_type`)
 */
export const AI_GRADING_FOCUS_OPTIONS: {
  id: AiGradingErrorType;
  label: string;
  desc: string;
}[] = [
  {
    id: AiGradingErrorType.SPELLING,
    label: "Chính tả (Spelling)",
    desc: "Phát hiện viết sai chữ cái, thiếu nét, nhầm từ",
  },
  {
    id: AiGradingErrorType.GRAMMAR,
    label: "Ngữ pháp (Grammar)",
    desc: "Chia động từ, số ít/số nhiều, cấu trúc câu",
  },
  {
    id: AiGradingErrorType.VOCAB,
    label: "Từ vựng (Vocabulary)",
    desc: "Dùng từ đúng ngữ cảnh và chủ đề bài học",
  },
  {
    id: AiGradingErrorType.PUNCTUATION,
    label: "Dấu câu & Viết hoa",
    desc: "Chấm câu, viết hoa đầu câu và tên riêng",
  },
  {
    id: AiGradingErrorType.CONTENT,
    label: "Đúng yêu cầu đề bài",
    desc: "Đảm bảo đủ số câu và sát với đề bài cô giao",
  },
];

/**
 * Tùy chọn toán tử so sánh mốc điểm tự động duyệt
 */
export const AUTO_APPROVE_OPERATOR_OPTIONS: TeacherSelectOption[] = [
  { value: "gte", label: "Từ mốc điểm trở lên (≥)" },
  { value: "gt", label: "Lớn hơn hẳn mốc điểm (>)" },
];

/**
 * Tùy chọn lọc trạng thái bài tập trên Toolbar
 */
export const MISSION_STATUS_FILTER_OPTIONS: {
  value: "recent" | "archived" | "all";
  label: string;
}[] = [
  { value: "recent", label: "Hoạt động gần đây" },
  { value: "archived", label: "Lưu trữ" },
  { value: "all", label: "Tất cả trạng thái" },
];

/**
 * Tùy chọn tab chế độ xem danh sách bài tập (Bảng / Thẻ)
 */
export const MISSION_VIEW_MODE_OPTIONS = [
  { mode: "table", label: "Bảng" },
  { mode: "grid", label: "Thẻ" },
] as const;
