/**
 * ==============================================================================
 * SWR CACHE KEYS CONSTANTS
 * - Định nghĩa tập trung các Cache Key thực tế đang được sử dụng trong toàn hệ thống
 * - Tránh hardcode chuỗi bừa bãi (Magic Strings), chống đụng độ key (Key Collisions)
 * - Giúp quản lý Revalidation và Mutation đồng bộ, chính xác
 * ==============================================================================
 */

export const CACHE_KEYS = {
  // 1. Lớp học (Classes)
  CLASSES: {
    /** Danh sách tất cả lớp học trong trang Quản lý lớp học (Giáo viên / Admin) */
    ALL: "teacher-classes",
    /** Danh sách lớp học đang hoạt động phục vụ đăng ký / xác thực */
    ACTIVE: "active-classes",
    /** Danh sách các lớp được phân công cho giáo viên hiện tại */
    MY_CLASSES: "teacher-my-classes",
    /** Danh sách học sinh của một lớp học cụ thể */
    STUDENTS: (id: string) => `class-students-${id}`,
  },

  // 2. Giáo viên (Teachers)
  TEACHERS: {
    /** Danh sách giáo viên khả dụng để phân công vào lớp học */
    AVAILABLE: "available-teachers",
    /** Danh sách đầy đủ nhân sự giáo viên (Quản lý giáo viên) */
    MANAGE_ALL: "manage-teachers-all",
    /** Danh sách lớp học khả dụng để phân công cho giáo viên */
    AVAILABLE_CLASSES: "teachers-available-classes",
  },

  // 3. Học sinh (Students)
  STUDENTS: {
    /** Prefix định danh cache lịch sử giao dịch xu của học sinh */
    TRANSACTIONS_PREFIX: "student-transactions-",
    /** Danh sách đầy đủ học sinh toàn trường (Quản lý học sinh) */
    MANAGE_ALL: "manage-students-all",
    /** Chi tiết thông tin học sinh */
    DETAIL: (id: string) => `student-detail-${id}`,
    /** Danh sách lịch sử giao dịch xu của học sinh */
    TRANSACTIONS: (studentId: string, page?: number) =>
      page !== undefined
        ? `student-transactions-${studentId}-p${page}`
        : `student-transactions-${studentId}`,
  },

  // 4. Quản lý Giao bài tập (Mission Management)
  MISSIONS: {
    /** Prefix định danh cache danh sách bài tập */
    ALL_PREFIX: "teacher-missions",
    /** Danh sách bài tập được giao (hỗ trợ lọc theo lớp workspace) */
    ALL: (classId?: string | null) =>
      classId ? (["teacher-missions", classId] as const) : "teacher-missions",
    /** Chi tiết một bài tập cụ thể */
    DETAIL: (id: string) => `mission-detail-${id}`,
    /** Danh sách chi tiết tiến độ làm bài của học sinh theo bài tập */
    PROGRESS: (missionId: string) => ["mission-progress", missionId] as const,
    /** Prefix định danh cache danh sách bài tập học sinh (Infinite Scroll theo tab) */
    STUDENT_LIST_PREFIX: "student-missions-list",
    /** Danh sách bài tập & trạng thái nộp bài phía cổng học sinh */
    STUDENT_LIST: "student-missions-list",
    /** Chi tiết một bài tập cụ thể phía học sinh (lazy-load + SWR cache) */
    STUDENT_DETAIL: (missionId: string) =>
      ["student-mission-detail", missionId] as const,
  },

  // 5. Sổ lớp & Điểm danh học sinh (Student Roster)
  ROSTER: {
    /** Prefix định danh cache danh sách học sinh theo lớp (dùng cho globalMutate regex/filter) */
    STUDENTS_PREFIX: "roster-students",
    /** Prefix định danh cache lịch sử đổi quà của học sinh */
    EXCHANGE_REQUESTS_PREFIX: "exchange-requests-",
    /** Danh sách học sinh theo lớp học trong Sổ lớp */
    STUDENTS: (classId?: string | null) =>
      classId
        ? (["roster-students", classId] as const)
        : "roster-students-empty",
    /** Lịch sử yêu cầu đổi quà của học sinh trong modal */
    EXCHANGE_REQUESTS: (studentId: string) =>
      `exchange-requests-${studentId}`,
    /** Danh sách bài tập đã giao cho học sinh cụ thể (Infinite scroll) */
    ASSIGNED_MISSIONS: (studentId: string, tab: string = "all") =>
      `roster-assigned-missions-${studentId}-${tab}`,
    /** Túi đồ thú cưng & thực phẩm của học sinh */
    STUDENT_PETS: (studentId: string) => `roster-student-pets-${studentId}`,
    /** Nhật ký nhận EXP của một thú cưng cụ thể (Infinite scroll) */
    STUDENT_PET_EXP_LOGS: (studentId: string, studentPetId: string) =>
      `roster-student-pet-exp-logs-${studentId}-${studentPetId}`,
  },

  // 6. Vòng quay may mắn (Lucky Wheel)
  WHEEL: {
    /** Cấu hình vòng quay may mắn của giáo viên / quản trị viên */
    CONFIG: "teacher-wheel-config",
    /** Dữ liệu vòng quay may mắn của học sinh (Client Portal) */
    STUDENT_DATA: "student-wheel-data",
    /** Prefix cache lịch sử lượt quay phía giáo viên */
    SPIN_HISTORY_PREFIX: "teacher-wheel-spins",
    /** Lịch sử lượt quay thực tế của học sinh (Infinite Scroll) */
    SPIN_HISTORY: (page?: number) =>
      page !== undefined
        ? `teacher-wheel-spins-p${page}`
        : "teacher-wheel-spins",
    /** Prefix cache lịch sử lượt quay phía học sinh */
    STUDENT_HISTORY_PREFIX: "student-wheel-history",
    /** Lịch sử lượt quay may mắn trong Modal học sinh (Infinite Scroll: Toàn bộ / Bản thân) */
    STUDENT_HISTORY: (tab: "all" | "personal", page?: number) =>
      page !== undefined
        ? (["student-wheel-history", tab, page] as const)
        : (["student-wheel-history", tab] as const),
  },

  // 7. Duyệt bài tập Studio (Submission Management)
  SUBMISSIONS: {
    /** Prefix định danh cache danh sách tổng quan bài tập duyệt bài */
    OVERVIEW_PREFIX: "teacher-submissions-overview",
    /** Danh sách tổng quan các bài tập cần duyệt (hỗ trợ lọc theo lớp workspace) */
    OVERVIEW: (classId?: string | null) =>
      ["teacher-submissions-overview", classId ?? "all"] as const,
    /** Chi tiết bài tập, danh sách học sinh (roster) và bài nộp kèm lỗi AI */
    MISSION_DETAIL: (missionId: string, classId?: string | null) =>
      ["teacher-submission-mission", missionId, classId ?? "all"] as const,
  },

  // 8. Bảng xếp hạng (Leaderboard)
  LEADERBOARD: {
    /** Prefix cache bảng xếp hạng giáo viên */
    MONTHLY_PREFIX: "leaderboard-",
    /** Prefix cache bảng xếp hạng học sinh */
    STUDENT_PREFIX: "student-leaderboard",
    /** Bảng xếp hạng giáo viên theo chu kỳ tháng và theo lớp */
    MONTHLY: (period: string = "current_month", classId: string = "all") =>
      `leaderboard-${period}-${classId}`,
    /** Bảng xếp hạng học sinh theo kỳ tháng và lớp (Admin có thể chọn lớp để test UI) */
    STUDENT: (period: string = "current_month", classId: string = "default") =>
      ["student-leaderboard", period, classId] as const,
    /** Cấu hình thời gian chốt sổ và mức thưởng xu 3 bảng xếp hạng */
    CONFIG: "teacher-leaderboard-config",
  },

  // 9. Quản lý Đổi quà (Reward Management)
  REWARDS: {
    /** Prefix định danh cache danh sách yêu cầu đổi quà (dùng cho globalMutate) */
    LIST_PREFIX: "teacher-rewards",
    /** Danh sách yêu cầu đổi quà tháng của giáo viên (hỗ trợ lọc theo lớp, tháng, năm) */
    LIST: (
      classId?: string | null,
      month?: number | "all",
      year?: number | "all"
    ) =>
      [
        "teacher-rewards",
        classId ?? "all",
        month ?? "all",
        year ?? "all",
      ] as const,
  },

  // 10. Xác thực & Cấu hình Hệ thống (Auth & System)
  SYSTEM: {
    /** Phiên đăng nhập người dùng hiện tại */
    CURRENT_USER: "auth-me",
    /** Cấu hình hệ thống chung (tỷ giá xu, bảo trì) */
    CONFIG: "system-config",
    /** Tổng quan sức khỏe hệ thống & phân tích lưu lượng cho Admin */
    ADMIN_DASHBOARD: "admin-dashboard-summary",
    /** Toàn bộ cấu hình quản trị hệ thống (bao gồm cả cấu hình nội bộ) */
    ADMIN_SETTINGS: "admin-system-settings",
    /** Nhật ký an ninh & thao tác dữ liệu (phân trang server theo tab và bộ lọc) */
    AUDIT_LOGS: (params: {
      tab: string;
      page: number;
      pageSize: number;
      search: string;
      status: string;
      role: string;
      scope: string;
      cronStatus?: string;
      cronJob?: string;
    }) =>
      [
        "admin-audit-logs",
        params.tab,
        params.page,
        params.pageSize,
        params.search,
        params.status,
        params.role,
        params.scope,
        params.cronStatus ?? "all",
        params.cronJob ?? "all",
      ] as const,
    /** Nhật ký AI chấm bài phân trang Server */
    AI_LOGS: (params: {
      tab: string;
      page: number;
      pageSize: number;
      search: string;
      status: string;
      submissionType: string;
      triggerSource: string;
      range: string;
      errorType: string;
      severity: string;
    }) =>
      [
        "admin-ai-logs",
        params.tab,
        params.page,
        params.pageSize,
        params.search,
        params.status,
        params.submissionType,
        params.triggerSource,
        params.range,
        params.errorType,
        params.severity,
      ] as const,
    /** Chi tiết 1 lượt gọi AI (Prompt + Response + Ảnh đối chiếu) */
    AI_LOG_DETAIL: (id: string) => ["admin-ai-log-detail", id] as const,
  },

  // 11. Layout & Sidebar Badges
  SIDEBAR: {
    /** Số lượng thông báo / badge hiển thị trên menu Sidebar giáo viên (hỗ trợ lọc theo lớp workspace) */
    TEACHER_BADGES: (classId?: string | null) =>
      classId
        ? (["teacher-sidebar-badges", classId] as const)
        : "teacher-sidebar-badges",
    /** Prefix định danh cache sidebar badges để revalidate toàn bộ */
    TEACHER_BADGES_PREFIX: "teacher-sidebar-badges",
  },

  // 12. Trang Tổng quan Giáo viên (Teacher Dashboard)
  DASHBOARD: {
    /** Prefix định danh cache dashboard để revalidate toàn bộ */
    TEACHER_PREFIX: "teacher-dashboard",
    /** Dữ liệu tổng quan dashboard giáo viên (lọc theo lớp workspace đang chọn) */
    TEACHER: (classId?: string | null) =>
      ["teacher-dashboard", classId ?? "all"] as const,
  },

  // 13. Hệ thống Thú cưng & Thực phẩm bổ sung (Pet Shop & Pet Management)
  PETS: {
    /** Danh sách thú cưng quản trị (Teacher / Admin) */
    TEACHER_PETS: "teacher-pets-catalog",
    /** Danh sách thực phẩm bổ sung quản trị (Teacher / Admin) */
    TEACHER_FOODS: "teacher-pets-foods",
    /** Cấu hình Level chung & tỷ lệ quy đổi Xu -> EXP */
    TEACHER_LEVEL_CONFIG: "teacher-pets-level-config",
    /** Thống kê KPI tổng quan hệ thống Thú cưng */
    TEACHER_STATS: "teacher-pets-stats",
    /** Lịch sử mua thú cưng & thực phẩm phân trang Server */
    TEACHER_ORDERS: (params: {
      page: number;
      pageSize: number;
      itemType: string;
      classId?: string;
      search: string;
    }) =>
      [
        "teacher-pets-orders",
        params.page,
        params.pageSize,
        params.itemType,
        params.classId ?? "all",
        params.search,
      ] as const,
    /** Prefix cache lịch sử đơn hàng thú cưng */
    TEACHER_ORDERS_PREFIX: "teacher-pets-orders",
    /** Dữ liệu Cửa hàng Thú cưng của học sinh */
    STUDENT_SHOP: "student-pet-shop",
    /** Dữ liệu Túi đồ Thú cưng & Thực phẩm của học sinh */
    STUDENT_BAG: "student-pet-bag",
  },

  // 14. Thông báo (Notifications)
  NOTIFICATIONS: {
    /** Prefix cache danh sách thông báo học sinh (Infinite Scroll) */
    STUDENT_LIST_PREFIX: "student-notifications-list",
    /** Danh sách thông báo học sinh phân trang Cursor theo tab */
    STUDENT_LIST: (tab: string = "all") =>
      ["student-notifications-list", tab] as const,
    /** Số lượng thông báo chưa đọc của học sinh */
    STUDENT_UNREAD_COUNT: "student-notifications-unread-count",
    /** Prefix cache danh sách thông báo giáo viên (Infinite Scroll) */
    TEACHER_LIST_PREFIX: "teacher-notifications-list",
    /** Danh sách thông báo giáo viên phân trang Cursor theo bộ lọc */
    TEACHER_LIST: (params: {
      tab: string;
      category: string;
      search: string;
    }) =>
      [
        "teacher-notifications-list",
        params.tab,
        params.category,
        params.search,
      ] as const,
    /** Số lượng thông báo chưa đọc của giáo viên */
    TEACHER_UNREAD_COUNT: "teacher-notifications-unread-count",
  },

  // 15. Cấu hình Báo cáo tự động qua Email
  REPORT_CONFIG: {
    /** Danh sách cấu hình báo cáo định kỳ */
    LIST: "teacher-report-configs",
  },

  // 16. Nhật ký giao dịch xu (Học sinh)
  COIN_TRANSACTIONS: {
    STUDENT_HISTORY: "student-coin-transactions-history",
  },
} as const;

export type CacheKeysType = typeof CACHE_KEYS;
