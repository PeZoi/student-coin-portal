import { StaffRole } from "@/features/teacher/teacher-management/types";

export const STAFF_PASSWORD_MIN_LENGTH = 6;
export const STAFF_PASSWORD_MAX_LENGTH = 100;
export const STAFF_BATCH_LIMIT = 100;
export const TEACHERS_DEFAULT_PAGE_SIZE = 10;
export const MAX_VISIBLE_TEACHER_CLASSES = 2;
export const VN_PHONE_REGEX = /^(0|\+84)[35789][0-9]{8}$/;

/**
 * Cấu hình hiển thị nhãn và màu sắc theo vai trò (`role` trong bảng `public.users`)
 */
export const STAFF_ROLE_CONFIG: Record<
  StaffRole,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    dotColor: string;
  }
> = {
  teacher: {
    label: "Giáo viên phụ trách",
    shortLabel: "Giáo viên",
    description:
      "Quản lý lớp được phân công, giao bài tập và duyệt bài cho học sinh.",
    badgeBg: "#EAF2FF",
    badgeText: "#0A62D6",
    badgeBorder: "#CFE1FB",
    dotColor: "#0A62D6",
  },
  super_teacher: {
    label: "Tổ trưởng chuyên môn",
    shortLabel: "Tổ trưởng",
    description:
      "Quản lý danh sách lớp học, học sinh, nhân sự giáo viên và thú cưng toàn trung tâm.",
    badgeBg: "#F3E8FF",
    badgeText: "#7E22CE",
    badgeBorder: "#E9D5FF",
    dotColor: "#9333EA",
  },
  admin: {
    label: "Quản trị viên (Admin)",
    shortLabel: "Quản trị viên",
    description:
      "Toàn quyền quản trị hệ thống, cấu hình vòng quay, nhân sự và nhật ký an ninh.",
    badgeBg: "#FEF3C7",
    badgeText: "#B45309",
    badgeBorder: "#FDE68A",
    dotColor: "#F59E0B",
  },
};
