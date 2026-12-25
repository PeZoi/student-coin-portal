import {
  AiGradingErrorType,
  AiGradingSeverity,
  MissionSubmissionTypeValue,
  StudentMissionStatusType,
  SubmissionApprovalStatusType,
} from "@/constants/missions";

/**
 * Nhóm trạng thái hiển thị trên 3 Tab của Sổ Nhiệm Vụ:
 * - pending: Còn hạn (tất cả bài tập còn trong hạn nộp, gồm cả đã nộp và chưa nộp)
 * - completed: Đã nộp (gồm chờ cô chấm & đã duyệt cộng xu)
 * - overdue: Chưa nộp (chưa nộp hoặc cần sửa lại nhưng đã vượt mốc dueAt)
 */
export type MissionStatus = "pending" | "completed" | "overdue";
export type MissionFilter = MissionStatus;

/**
 * Chi tiết lỗi sai AI đã chỉ ra (đã loại bỏ các lỗi được giáo viên bỏ qua)
 */
export interface StudentSubmissionAiErrorItem {
  id: string;
  lineNumber: number | null;
  studentText: string;
  correctionText: string;
  errorType: AiGradingErrorType;
  severity: AiGradingSeverity;
  explanation: string | null;
}

/**
 * Bản tóm tắt lần nộp bài gần nhất của học sinh
 */
export interface StudentSubmissionSummary {
  id: string;
  attemptNumber: number;
  approvalStatus: SubmissionApprovalStatusType;
  proofImageUrls: string[];
  finalCoins: number | null;
  finalScore: number | null;
  correctCount: number | null;
  totalQuestions: number | null;
  suggestedRevision: string | null;
  studentNote: string | null;
  teacherFeedback: string | null;
  isLate: boolean;
  createdAt: string;
  reviewedAt: string | null;
  isMediaPurged: boolean;
  mediaPurgedAt: string | null;
  aiErrors: StudentSubmissionAiErrorItem[];
}

/**
 * Thực thể Nhiệm vụ rút gọn dùng cho Danh sách (phân trang server siêu nhẹ)
 * - Không chứa `description`, `latestSubmission`, `ai_raw_response`, `aiErrors`
 */
export interface StudentMissionListItem {
  id: string;
  title: string;
  submissionType: MissionSubmissionTypeValue;
  minRewardCoins: number;
  maxRewardCoins: number;
  /** Số xu hiển thị (ưu tiên finalCoins nếu đã duyệt, ngược lại maxRewardCoins) */
  rewardCoins: number;
  /** Trạng thái thật trong DB `student_missions.status` */
  studentStatus: StudentMissionStatusType;
  /** Trạng thái phân loại vào 3 tab UI */
  status: MissionStatus;
  assignedAt: string;
  dueAt: string;
  submittedAt: string | null;
  completedAt: string | null;
  isActive: boolean;
  allowLateSubmission: boolean;
  enableAiGrading: boolean;
  isLate: boolean;
  isOverdue: boolean;
  isArchived: boolean;
  canSubmit: boolean;
  canResubmit: boolean;
  isCompleted: boolean;
}

/**
 * Thực thể Nhiệm vụ học tập đầy đủ phía Học sinh (lazy-load khi bấm mở chi tiết)
 */
export interface StudentMissionItem extends StudentMissionListItem {
  description: string;
  latestSubmission: StudentSubmissionSummary | null;
}

/** Alias giữ tương thích gọn cho các component UI nhiệm vụ */
export type MissionItem = StudentMissionItem;

export interface StudentMissionFilterCounts {
  pending: number;
  completed: number;
  overdue: number;
}

export interface StudentMissionsPagination {
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface StudentMissionsPagePayload {
  missions: StudentMissionListItem[];
  counts: StudentMissionFilterCounts;
  pagination: StudentMissionsPagination;
  tab: MissionFilter;
  maxUploadFileSizeMb: number;
  maxUploadImages: number;
  lateSubmissionGraceDays: number;
  serverNowIso: string;
}

export interface StudentMissionDetailPayload {
  mission: StudentMissionItem;
  maxUploadFileSizeMb: number;
  maxUploadImages: number;
  lateSubmissionGraceDays: number;
  serverNowIso: string;
}

export type UploadFileStage =
  | "idle"
  | "compressing"
  | "uploading"
  | "done"
  | "error";

export interface UploadFileProgress {
  fileIndex: number;
  fileName: string;
  stage: UploadFileStage;
  uploadedUrl?: string;
  errorMessage?: string;
}
