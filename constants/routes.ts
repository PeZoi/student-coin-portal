import { UserRole } from "./auth";

/**
 * ==============================================================================
 * APPLICATION ROUTES CONSTANTS
 * - Tập trung toàn bộ đường dẫn Routing thực tế đã triển khai trong hệ thống
 * - Giáo viên và Quản trị viên (Admin) dùng chung cổng điều khiển /teacher
 * ==============================================================================
 */

export const AppRoutes = {
  // Trang chủ & Xác thực công khai
  HOME: "/",
  LOGIN: "/login",

  // Phân hệ Học sinh (Student Portal) - Đã triển khai
  STUDENT: {
    DASHBOARD: "/student",
    MISSIONS: "/student/missions",
    WHEEL: "/student/wheel",
    REWARDS: "/student/rewards",
    LEADERBOARD: "/student/leaderboard",
    PET_SHOP: "/student/pet-shop",
    PETS: "/student/pets",
    NOTIFICATIONS: "/student/notifications",
  },

  // Phân hệ Quản trị & Giáo viên dùng chung (Staff / Teacher Portal) - Đã triển khai
  TEACHER: {
    DASHBOARD: "/teacher",
    SUBMISSIONS: "/teacher/submissions",
    SUBMISSION_DETAIL: (id: string) => `/teacher/submissions/${id}`,
    STUDENT_GRADING: (missionId: string, studentId: string) =>
      `/teacher/submissions/${missionId}/${studentId}`,
    MISSIONS: "/teacher/missions",
    REWARDS: "/teacher/rewards",
    STUDENTS: "/teacher/students",
    LEADERBOARD: "/teacher/leaderboard",
    // Quản lý cấp Trường (Dành cho Super-Teacher & Admin)
    CLASSES: "/teacher/manage-classes",
    MANAGE_STUDENTS: "/teacher/manage-students",
    MANAGE_TEACHERS: "/teacher/manage-teachers",
    SYSTEM_SETTINGS: "/teacher/system-settings",
    WHEEL_CONFIG: "/teacher/wheel-config",
    LEADERBOARD_CONFIG: "/teacher/leaderboard-config",
    PET_MANAGEMENT: "/teacher/manage-pets",
    // Quản trị Hệ thống Tối cao (Độc quyền Admin)
    ADMIN_DASHBOARD: "/teacher/admin-dashboard",
    REPORT_CONFIG: "/teacher/report-config",
    NOTIFICATIONS: "/teacher/notifications",
    AI_LOGS: "/teacher/ai-logs",
    AUDIT_LOGS: "/teacher/audit-logs",
    CRON_JOBS: "/teacher/cron-jobs",
  },

  // API Endpoints nội bộ - Đã triển khai
  API: {
    AUTH: {
      LOGIN: "/api/auth/login",
      STAFF_LOGIN: "/api/auth/staff-login",
      REGISTER: "/api/auth/register",
      LOGOUT: "/api/auth/logout",
      LOOKUP: "/api/auth/lookup",
      ME: "/api/auth/me",
      CHANGE_PASSWORD: "/api/auth/change-password",
      CHANGE_PIN: "/api/auth/change-pin",
    },
    CLASSES: "/api/classes",
    STUDENT: {
      MISSIONS: "/api/student/missions",
      MISSION_DETAIL: (missionId: string) =>
        `/api/student/missions/${missionId}`,
      MISSION_UPLOAD_PROOF: (missionId: string) =>
        `/api/student/missions/${missionId}/upload-proof`,
      MISSION_SUBMIT: (missionId: string) =>
        `/api/student/missions/${missionId}/submit`,
      WHEEL: "/api/student/wheel",
      WHEEL_SPIN: "/api/student/wheel/spin",
      WHEEL_HISTORY: "/api/student/wheel/history",
      WHEEL_CLAIM_GIFT: "/api/student/wheel/claim-gift",
      REWARDS_EXCHANGE: "/api/student/rewards/exchange",
      LEADERBOARD: "/api/student/leaderboard",
      PET_SHOP: "/api/student/pets/shop",
      PET_BAG: "/api/student/pets/bag",
      PET_BUY: "/api/student/pets/buy-pet",
      PET_BUY_FOOD: "/api/student/pets/buy-food",
      PET_DEPLOY: "/api/student/pets/deploy",
      PET_FEED: "/api/student/pets/feed",
      PET_CLAIM_STARTER: "/api/student/pets/claim-starter",
      PET_ACK_EVOLUTION: "/api/student/pets/ack-evolution",
      ONBOARDING_COMPLETE: "/api/student/onboarding/complete",
      NOTIFICATIONS: "/api/student/notifications",
      NOTIFICATIONS_READ: "/api/student/notifications/read",
      NOTIFICATIONS_UNREAD_COUNT: "/api/student/notifications/unread-count",
      COIN_TRANSACTIONS: "/api/student/coin-transactions",
    },
    TEACHER: {
      DASHBOARD: "/api/teacher/dashboard",
      CLASSES: "/api/teacher/classes",
      MY_CLASSES: "/api/teacher/my-classes",
      TEACHERS: "/api/teacher/teachers",
      CLASS_DETAIL: (id: string) => `/api/teacher/classes/${id}`,
      CLASS_RESTORE: (id: string) => `/api/teacher/classes/${id}/restore`,
      CLASS_TEACHERS: (id: string) => `/api/teacher/classes/${id}/teachers`,
      CLASS_STUDENTS: (id: string) => `/api/teacher/classes/${id}/students`,
      BATCH: "/api/teacher/classes/batch",
      // Quản lý nhân sự Giáo viên
      STAFF: "/api/teacher/teachers",
      STAFF_DETAIL: (id: string) => `/api/teacher/teachers/${id}`,
      STAFF_CLASSES: (id: string) => `/api/teacher/teachers/${id}/classes`,
      STAFF_RESET_PASSWORD: (id: string) => `/api/teacher/teachers/${id}/reset-password`,
      STAFF_UNLOCK: (id: string) => `/api/teacher/teachers/${id}/unlock`,
      STAFF_RESTORE: (id: string) => `/api/teacher/teachers/${id}/restore`,
      STAFF_BATCH: "/api/teacher/teachers/batch",
      STAFF_AVAILABLE_CLASSES: "/api/teacher/teachers/available-classes",
      // Quản lý Học sinh
      STUDENTS: "/api/teacher/students",
      STUDENT_BATCH: "/api/teacher/students/batch",
      STUDENT_DETAIL: (id: string) => `/api/teacher/students/${id}`,
      STUDENT_RESTORE: (id: string) => `/api/teacher/students/${id}/restore`,
      STUDENT_CHANGE_CLASS: (id: string) => `/api/teacher/students/${id}/change-class`,
      STUDENT_BATCH_CHANGE_CLASS: "/api/teacher/students/batch-change-class",
      STUDENT_ADJUST_COINS: (id: string) => `/api/teacher/students/${id}/adjust-coins`,
      STUDENT_BATCH_ADJUST_COINS: "/api/teacher/students/batch-adjust-coins",
      STUDENT_BATCH_INIT_COINS: "/api/teacher/students/batch-init-coins",
      STUDENT_RESET_PIN: (id: string) => `/api/teacher/students/${id}/reset-pin`,
      STUDENT_STATUS: (id: string) => `/api/teacher/students/${id}/status`,
      STUDENT_UNLOCK: (id: string) => `/api/teacher/students/${id}/unlock`,
      STUDENT_COIN_TRANSACTIONS: (id: string) => `/api/teacher/students/${id}/coin-transactions`,
      STUDENT_ASSIGNED_MISSIONS: (id: string) => `/api/teacher/students/${id}/assigned-missions`,
      STUDENT_ASSIGNED_MISSION_EXEMPT: (studentId: string, missionId: string) => `/api/teacher/students/${studentId}/assigned-missions/${missionId}/exempt`,
      STUDENT_EXCHANGE_REQUESTS: (id: string) => `/api/teacher/students/${id}/exchange-requests`,
      STUDENT_PETS: (id: string) => `/api/teacher/students/${id}/pets`,
      STUDENT_PET_EXP_LOGS: (id: string, studentPetId: string) =>
        `/api/teacher/students/${id}/pets/${studentPetId}/exp-logs`,
      ROSTER: "/api/teacher/roster",
      // Quản lý Vòng quay may mắn
      WHEEL_CONFIG: "/api/teacher/wheel-config",
      WHEEL_SPINS_HISTORY: "/api/teacher/wheel-config/spins",
      // Quản lý Giao bài tập
      MISSIONS: "/api/teacher/missions",
      MISSION_DETAIL: (id: string) => `/api/teacher/missions/${id}`,
      MISSION_STATUS: (id: string) => `/api/teacher/missions/${id}/status`,
      MISSION_RESTORE: (id: string) => `/api/teacher/missions/${id}/restore`,
      MISSION_PERMANENT: (id: string) => `/api/teacher/missions/${id}/permanent`,
      MISSION_BATCH: "/api/teacher/missions/batch",
      MISSION_PROGRESS: (id: string) => `/api/teacher/missions/${id}/progress`,
      // Duyệt bài tập (Submission Management)
      SUBMISSIONS: "/api/teacher/submissions",
      SUBMISSION_MISSION_DETAIL: (missionId: string) =>
        `/api/teacher/submissions/missions/${missionId}`,
      SUBMISSION_APPROVE: (submissionId: string) =>
        `/api/teacher/submissions/${submissionId}/approve`,
      SUBMISSION_REJECT: (submissionId: string) =>
        `/api/teacher/submissions/${submissionId}/reject`,
      SUBMISSION_GRADE_AI: (submissionId: string) =>
        `/api/teacher/submissions/${submissionId}/grade-ai`,
      SUBMISSION_ERROR_DISMISS: (submissionId: string, errorId: string) =>
        `/api/teacher/submissions/${submissionId}/errors/${errorId}`,
      SUBMISSION_BATCH_APPROVE: "/api/teacher/submissions/batch-approve",
      SUBMISSION_BATCH_GRADE_AI: "/api/teacher/submissions/batch-grade-ai",
      // Quản lý Đổi quà (Reward Management)
      REWARDS: "/api/teacher/rewards",
      REWARD_APPROVE: (id: string) => `/api/teacher/rewards/${id}/approve`,
      REWARD_REJECT: (id: string) => `/api/teacher/rewards/${id}/reject`,
      REWARD_BATCH_APPROVE: "/api/teacher/rewards/batch-approve",
      // Sidebar Badges
      SIDEBAR_BADGES: "/api/teacher/sidebar-badges",
      // Bảng xếp hạng thi đua (Leaderboard)
      LEADERBOARD: "/api/teacher/leaderboard",
      LEADERBOARD_CLOSE: "/api/teacher/leaderboard/close",
      LEADERBOARD_CONFIG: "/api/teacher/leaderboard-config",
      // Quản lý Thú cưng & Thực phẩm (Pet Management)
      PETS: "/api/teacher/pets",
      PET_DETAIL: (id: string) => `/api/teacher/pets/${id}`,
      PET_FOODS: "/api/teacher/pets/foods",
      PET_FOOD_DETAIL: (id: string) => `/api/teacher/pets/foods/${id}`,
      PET_LEVEL_CONFIG: "/api/teacher/pets/level-config",
      PET_ORDERS: "/api/teacher/pets/orders",
      PET_STATS: "/api/teacher/pets/stats",
      // Cấu hình Báo cáo tự động qua Email
      REPORT_CONFIGS: "/api/teacher/report-config",
      REPORT_CONFIG_DETAIL: (id: string) => `/api/teacher/report-config/${id}`,
      REPORT_CONFIG_TEST: (id: string) =>
        `/api/teacher/report-config/${id}/test`,
      // Thông báo Giáo viên
      NOTIFICATIONS: "/api/teacher/notifications",
      NOTIFICATIONS_READ: "/api/teacher/notifications/read",
      NOTIFICATIONS_UNREAD_COUNT: "/api/teacher/notifications/unread-count",
    },
    SYSTEM: {
      CONFIG: "/api/system/config",
    },
    ADMIN: {
      DASHBOARD: "/api/admin/dashboard",
      SYSTEM_SETTINGS: "/api/admin/system-settings",
      SYSTEM_SETTINGS_TEST_AI: "/api/admin/system-settings/test-ai",
      SYSTEM_SETTINGS_TEST_TELEGRAM: "/api/admin/system-settings/test-telegram",
      SYSTEM_SETTINGS_CLEANUP: "/api/admin/system-settings/cleanup",
      AI_LOGS: "/api/admin/ai-logs",
      AI_LOG_DETAIL: (id: string) => `/api/admin/ai-logs/${id}`,
      AUDIT_LOGS: "/api/admin/audit-logs",
      CRON_JOBS: "/api/admin/cron-jobs",
      CRON_JOB_DETAIL: (jobId: number | string) =>
        `/api/admin/cron-jobs/${jobId}`,
      CRON_JOB_HISTORY: (jobId: number | string) =>
        `/api/admin/cron-jobs/${jobId}/history`,
      CRON_JOB_HISTORY_ITEM: (jobId: number | string, identifier: string) =>
        `/api/admin/cron-jobs/${jobId}/history/${encodeURIComponent(identifier)}`,
      CRON_JOB_TEST_RUN: "/api/admin/cron-jobs/test-run",
    },
    CRON: {
      PREFIX: "/api/cron/",
      CLOSE_LEADERBOARD: "/api/cron/close-leaderboard",
      RETRY_AI_GRADING: "/api/cron/retry-ai-grading",
      CLEANUP_AI_LOGS: "/api/cron/cleanup-ai-logs",
      SEND_SCHEDULED_REPORTS: "/api/cron/send-scheduled-reports",
    },
  },
} as const;

/**
 * Danh sách các đường dẫn giao diện (Pages) công khai (không cần đăng nhập)
 */
export const PUBLIC_PAGES: readonly string[] = [
  AppRoutes.LOGIN,
];

/**
 * Danh sách các tiền tố API công khai (không yêu cầu token cookie người dùng; cron tự xác thực bằng CRON_SECRET)
 */
export const PUBLIC_API_PREFIXES: readonly string[] = [
  AppRoutes.API.AUTH.LOGIN,
  AppRoutes.API.AUTH.STAFF_LOGIN,
  AppRoutes.API.AUTH.LOOKUP,
  AppRoutes.API.AUTH.REGISTER,
  AppRoutes.API.CLASSES,
  AppRoutes.API.CRON.PREFIX,
];

/**
 * Cấu hình quyền hạn truy cập theo từng vai trò (Role-Based Access Control)
 */
export interface RoleAccessRule {
  /** Các tiền tố route mà vai trò này được phép truy cập */
  allowedPrefixes: readonly string[];
  /** Trang chủ mặc định khi đăng nhập thành công hoặc khi truy cập sai quyền */
  defaultHome: string;
}

export const ROLE_PERMISSIONS: Record<string, RoleAccessRule> = {
  // Học sinh: Chỉ được truy cập khu vực /student
  [UserRole.STUDENT]: {
    allowedPrefixes: [AppRoutes.STUDENT.DASHBOARD],
    defaultHome: AppRoutes.STUDENT.DASHBOARD,
  },

  // Giáo viên: Truy cập khu vực /teacher và được xem /student
  [UserRole.TEACHER]: {
    allowedPrefixes: [AppRoutes.TEACHER.DASHBOARD, AppRoutes.STUDENT.DASHBOARD],
    defaultHome: AppRoutes.TEACHER.DASHBOARD,
  },

  // Tổ trưởng / Khối trưởng (Super-Teacher): Quản lý toàn bộ lớp học và xem /student
  [UserRole.SUPER_TEACHER]: {
    allowedPrefixes: [AppRoutes.TEACHER.DASHBOARD, AppRoutes.STUDENT.DASHBOARD],
    defaultHome: AppRoutes.TEACHER.DASHBOARD,
  },

  // Quản trị viên (Admin): Dùng chung khu vực /teacher (kèm menu mở rộng của Admin) và /student
  [UserRole.ADMIN]: {
    allowedPrefixes: [AppRoutes.TEACHER.DASHBOARD, AppRoutes.STUDENT.DASHBOARD],
    defaultHome: AppRoutes.TEACHER.DASHBOARD,
  },
};
