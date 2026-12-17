import {
  MissionSubmissionType,
  SubmissionApprovalStatus,
  AiGradingErrorType,
  AiGradingSeverity,
  AiGradingStatus,
} from "@/constants";

export type {
  MissionSubmissionType,
  SubmissionApprovalStatus,
  AiGradingErrorType,
  AiGradingSeverity,
  AiGradingStatus,
};

/**
 * Chi tiết lỗi sai do AI phát hiện (Khớp 100% bảng `public.ai_submission_errors`)
 */
export interface GradingSubmissionErrorItem {
  id: string;
  submission_id: string;
  line_number: number | null;
  student_text: string;
  correction_text: string;
  error_type: AiGradingErrorType;
  severity: AiGradingSeverity;
  explanation: string | null;
  is_dismissed?: boolean;
}

/**
 * Kết quả rút gọn từ `PATCH /api/teacher/submissions/[id]/errors/[errorId]`
 */
export interface ToggleAiErrorDismissResult {
  ai_score: number | null;
  ai_suggested_coins: number;
}

/**
 * Cấu trúc JSON phản hồi từ AI (`homework_submissions.ai_raw_response`)
 * - Đã loại bỏ `readable` & `unreadable_reason` trùng lặp với cột gốc trên submission
 */
export interface AiRawResponseData {
  possibly_truncated?: boolean;
  transcribed_text?: string;
  uncertainties?: string[];
  suggested_revision?: string;
  overall_comment?: string;
}

export interface AiPenaltyDisplayConfig {
  majorErrorPenalty: number;
  minorErrorPenalty: number;
}

/**
 * Bản ghi Bài nộp trong Studio Duyệt Bài Tập
 * - Đã rút gọn toàn bộ 7 trường thừa (`cancelled_at`, `ai_model_used`, và các trường lặp từ `mission`)
 */
export interface TeacherGradingSubmissionItem {
  id: string;
  attempt_number: number;
  mission_id: string;
  student_id: string;
  submission_type: MissionSubmissionType;
  is_late: boolean;
  proof_image_urls: string[];
  readable: boolean;
  unreadable_reason: string | null;
  ai_raw_response: AiRawResponseData | null;
  ai_score: number | null;
  correct_count: number | null;
  total_questions: number | null;
  ai_suggested_coins: number;
  final_coins: number | null;
  final_score: number | null;
  student_note: string | null;
  teacher_feedback: string | null;
  approval_status: SubmissionApprovalStatus;
  reviewed_by: string | null;
  reviewed_by_name?: string | null;
  reviewed_at: string | null;
  is_media_purged: boolean;
  media_purged_at: string | null;
  ai_grading_status: AiGradingStatus;
  ai_grading_error: string | null;
  ai_graded_at: string | null;
  created_at: string;

  // --- Thông tin Học sinh (JOIN `public.users`) ---
  student_name: string;
  student_avatar: string | null;
  student_phone: string | null;

  // --- Khung thưởng của bài tập (dùng tính xu realtime khi toggle lỗi AI & form thưởng) ---
  min_reward_coins: number;
  max_reward_coins: number;

  // --- Danh sách lỗi AI bóc tách (`public.ai_submission_errors`) ---
  errors: GradingSubmissionErrorItem[];
}

/**
 * Thông tin tổng hợp một Bài tập trên Màn hình Tổng quan & Header Level 2
 * - Đã loại bỏ các trường thừa không dùng trên UI (`allow_late_submission`, `enable_ai_grading`, `grading_focus`, `exempt_count`)
 */
export interface MissionSubmissionSummary {
  id: string;
  title: string;
  /** Chỉ trả về ở Level 2 (`MissionDetailHeader`), không truyền thừa ở Level 1 */
  description?: string | null;
  due_at: string;
  min_reward_coins: number;
  max_reward_coins: number;
  submission_type: MissionSubmissionType;
  total_students: number;
  submitted_count: number;
  pending_count: number;
  approved_count: number;
  rejected_count: number;
  is_expired?: boolean;
}

/**
 * Từng học sinh trong danh sách Học sinh của Bài tập (Bao gồm cả Đã nộp và Chưa nộp)
 */
export interface StudentRosterItem {
  id: string;
  student_id: string;
  student_name: string;
  student_avatar: string | null;
  student_phone: string | null;
  submission_id: string | null;
  attempt_number: number;
  has_submitted: boolean;
  submitted_at: string | null;
  is_late: boolean;
  proof_image_count: number;
  correct_count?: number | null;
  total_questions?: number | null;
  error_count?: number;
  ai_score: number | null;
  approval_status: SubmissionApprovalStatus | "unsubmitted";
  ai_suggested_coins?: number | null;
  final_coins: number | null;
  final_score: number | null;
  readable: boolean;
  teacher_feedback?: string | null;
  reviewed_by?: string | null;
  reviewed_by_name?: string | null;
  reviewed_at?: string | null;
}

/**
 * Gói dữ liệu đầy đủ cho màn hình Chi tiết Bài tập (Level 2: Roster & Grading Studio)
 */
export interface MissionSubmissionDetailPayload {
  mission: MissionSubmissionSummary;
  roster: StudentRosterItem[];
  submissions: TeacherGradingSubmissionItem[];
  aiPenaltyConfig?: AiPenaltyDisplayConfig;
}

/**
 * Kết quả rút gọn từ `POST /api/teacher/submissions/batch-grade-ai` (bỏ `skipped` thừa)
 */
export interface BatchGradeAiSubmissionsResult {
  total: number;
  succeeded: number;
  failed: number;
  auto_approved: number;
}

/**
 * Kết quả rút gọn từ `POST /api/teacher/submissions/[id]/approve`
 * (chỉ giữ các trường cần patch SWR cache tức thì trên Client)
 */
export interface ApproveSubmissionResult {
  final_coins: number;
  final_score: number | null;
  correct_count: number | null;
  total_questions: number | null;
  reviewed_at: string;
}

/**
 * Kết quả rút gọn từ `POST /api/teacher/submissions/[id]/reject`
 */
export interface RejectSubmissionResult {
  teacher_feedback: string;
  reviewed_at: string;
}

/**
 * Kết quả trả về từ `POST /api/teacher/submissions/batch-approve`
 */
export interface BatchApproveSubmissionsResult {
  approved_count: number;
  approved_ids: string[];
  total_coins_awarded: number;
}

/**
 * Chế độ hiển thị trong màn hình Chi tiết Bài tập
 */
export type MissionDetailViewMode = "studio" | "roster";

/**
 * Bộ lọc trạng thái duyệt bài trên Student Roster
 */
export type SubmissionStatusFilter =
  | SubmissionApprovalStatus
  | "all"
  | "unsubmitted";
