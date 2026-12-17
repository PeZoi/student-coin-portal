/**
 * ==============================================================================
 * MISSION MANAGEMENT TYPES (QUẢN LÝ & GIAO BÀI TẬP CHO HỌC SINH)
 * ==============================================================================
 * Rút gọn 100% theo dữ liệu thực sự hiển thị trên UI (`/teacher/missions`):
 * - Loại bỏ 7 trường dư thừa không hiển thị ở TeacherMissionItem
 * - Bổ sung `exempt_count` để đồng bộ thanh progress màu tím ở bảng ngoài & Modal
 * - Loại bỏ 9 trường dư thừa không hiển thị ở MissionStudentProgressItem
 * ==============================================================================
 */

import {
  MissionSubmissionType as MissionSubmissionTypeEnum,
  MissionSubmissionTypeValue,
  SubmissionApprovalStatus as SubmissionApprovalStatusEnum,
  SubmissionApprovalStatusType,
  AiGradingErrorType as AiGradingErrorTypeEnum,
  AiGradingErrorTypeValue,
  AutoApproveOperator,
} from "@/constants";

export type MissionSubmissionType = MissionSubmissionTypeValue;
export { MissionSubmissionTypeEnum as MissionSubmissionTypeConst };

export type AiGradingErrorType = AiGradingErrorTypeValue;
export { AiGradingErrorTypeEnum as AiGradingErrorTypeConst };

export type SubmissionApprovalStatus = SubmissionApprovalStatusType;
export { SubmissionApprovalStatusEnum as SubmissionApprovalStatusConst };

/**
 * Thông tin lớp học rút gọn được gán cho bài tập (JOIN từ `mission_classes` + `classes`)
 */
export interface MissionAssignedClass {
  id: string;
  class_name: string;
  student_count: number;
}

/**
 * Thực thể Bài tập Quản trị (TeacherMissionItem) — trả về từ RPC `get_teacher_missions_list`
 */
export interface TeacherMissionItem {
  id: string;
  title: string;
  description: string;
  submission_type: MissionSubmissionType;
  min_reward_coins: number;
  max_reward_coins: number;
  due_at: string;
  is_active: boolean;
  is_deleted: boolean;
  created_at: string;
  grading_focus: AiGradingErrorType[];
  allow_late_submission: boolean;
  enable_ai_grading: boolean;
  auto_approve_enabled: boolean;
  auto_approve_operator: AutoApproveOperator;
  auto_approve_min_score: number;
  custom_ai_prompt: string | null;

  // Dữ liệu quan hệ & thống kê tổng hợp
  creator_name: string;
  assigned_class_ids: string[];
  assigned_classes: MissionAssignedClass[];
  /** Tổng sĩ số học sinh được giao bài (KHÔNG trừ học sinh miễn) */
  total_students: number;
  /** Số học sinh thực sự đã nộp bài (loại trừ cancelled) */
  submitted_count: number;
  /** Số học sinh được miễn bài (chưa nộp) — cộng vào tiến độ và hiển thị đoạn màu tím */
  exempt_count: number;
  pending_review_count: number;
  approved_count: number;
  rejected_count: number;
  late_count: number;
  total_coins_awarded: number;
}

/**
 * Dữ liệu lớp học khả dụng để phân công bài tập
 */
export interface MissionAvailableClass {
  id: string;
  class_name: string;
  student_count: number;
  is_active: boolean;
}

/**
 * Dữ liệu Form tạo / chỉnh sửa bài tập
 */
export interface MissionFormValues {
  title: string;
  description: string;
  submission_type: MissionSubmissionType;
  min_reward_coins: number;
  max_reward_coins: number;
  due_at: string;
  is_active: boolean;
  assigned_class_ids: string[];
  grading_focus: AiGradingErrorType[];
  custom_ai_prompt: string;
  allow_late_submission: boolean;
  enable_ai_grading: boolean;
  auto_approve_enabled?: boolean;
  auto_approve_operator?: AutoApproveOperator;
  auto_approve_min_score?: number;
}

/**
 * Bộ lọc trạng thái bài tập trên Toolbar
 */
export type MissionStatusFilter = "recent" | "archived" | "all" | "deleted";

/**
 * Chế độ hiển thị danh sách bài tập: Bảng (Table) hoặc Thẻ Lưới (Grid)
 */
export type MissionViewMode = "table" | "grid";

/**
 * Trường sắp xếp trong bảng bài tập
 */
export type MissionSortField =
  | "title"
  | "max_reward_coins"
  | "submission_rate"
  | "due_at"
  | "created_at";

export type SortDirection = "asc" | "desc" | "none";

/**
 * Tab lọc trạng thái làm bài trong Modal Tiến độ làm bài
 */
export type MissionProgressFilterTab = "all" | "submitted" | "not_submitted";

/**
 * Bản ghi chi tiết tiến độ làm bài của từng học sinh — trả về từ RPC `get_mission_student_progress`
 * Chỉ gồm đúng 13 trường UI đang hiển thị
 */
export interface MissionStudentProgressItem {
  id: string;
  student_name: string;
  student_avatar: string | null;
  student_phone: string | null;
  class_id: string;
  class_name: string;
  submission_status: "submitted" | "not_submitted";
  is_exempt?: boolean;
  submitted_at?: string;
  is_late?: boolean;
  approval_status?: SubmissionApprovalStatus;
  ai_score?: number | null;
  final_coins?: number | null;
}

export type MissionBatchActionType =
  | "activate"
  | "deactivate"
  | "delete_soft"
  | "restore"
  | "delete_permanent";
