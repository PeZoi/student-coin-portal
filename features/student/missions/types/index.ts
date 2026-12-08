import {
  AiGradingErrorType,
  AiGradingSeverity,
  MissionSubmissionTypeValue,
  StudentMissionStatusType,
  SubmissionApprovalStatusType,
} from "@/constants/missions";

/**
 * Nhóm trạng thái hiển thị trên 3 Tab của Sổ Nhiệm Vụ:
 * - pending: Chưa xong (gồm chưa nộp còn hạn & bị yêu cầu sửa lại)
 * - completed: Đã xong (gồm chờ cô chấm & đã duyệt cộng xu)
 * - overdue: Quá hạn (chưa nộp và đã vượt mốc dueAt)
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
 * Thực thể Nhiệm vụ học tập phía Học sinh (dữ liệu thật từ DB)
 */
export interface StudentMissionItem {
  id: string;
  title: string;
  description: string;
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
  latestSubmission: StudentSubmissionSummary | null;
  isCompleted: boolean;
}

/** Alias giữ tương thích gọn cho các component UI nhiệm vụ */
export type MissionItem = StudentMissionItem;

export interface StudentMissionsPayload {
  missions: StudentMissionItem[];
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
