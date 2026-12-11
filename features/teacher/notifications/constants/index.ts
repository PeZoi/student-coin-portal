import { AppRoutes } from "@/constants/routes";
import { TeacherNotificationType } from "@/lib/notifications/teacherNotificationDispatcher";
import { TeacherNotificationCategory } from "../types";

export const TEACHER_NOTIFICATIONS_PAGE_LIMIT = 15;

export const TEACHER_NOTIFICATION_CATEGORY_META: Record<
  TeacherNotificationCategory,
  {
    label: string;
    badgeClass: string;
    iconBoxClass: string;
  }
> = {
  submission: {
    label: "Bài nộp",
    badgeClass: "bg-blue-50 text-[#0A62D6] border-blue-200/80",
    iconBoxClass: "bg-blue-50 text-[#0A62D6] border-blue-200/80",
  },
  reward: {
    label: "Đổi quà",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
    iconBoxClass: "bg-amber-50 text-amber-600 border-amber-200/80",
  },
  leaderboard: {
    label: "Bảng xếp hạng",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200/80",
    iconBoxClass: "bg-purple-50 text-purple-600 border-purple-200/80",
  },
  system: {
    label: "Hệ thống",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    iconBoxClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const TEACHER_TYPES_BY_CATEGORY: Record<
  TeacherNotificationCategory,
  readonly string[]
> = {
  submission: [
    TeacherNotificationType.SUBMISSION_NEW,
    TeacherNotificationType.AI_GRADING_FAILED,
  ],
  reward: [TeacherNotificationType.REWARD_REQUEST],
  leaderboard: [TeacherNotificationType.LEADERBOARD_CLOSED],
  system: [
    TeacherNotificationType.CLASS_ASSIGNED,
    TeacherNotificationType.ADMIN_CRON_ALERT,
  ],
};

export function mapNotificationTypeToTeacherCategory(
  type: string
): TeacherNotificationCategory {
  if (TEACHER_TYPES_BY_CATEGORY.submission.includes(type)) {
    return "submission";
  }
  if (TEACHER_TYPES_BY_CATEGORY.reward.includes(type)) {
    return "reward";
  }
  if (TEACHER_TYPES_BY_CATEGORY.leaderboard.includes(type)) {
    return "leaderboard";
  }
  return "system";
}

export function getDefaultTargetUrlForTeacherCategory(
  category: TeacherNotificationCategory
): string {
  switch (category) {
    case "submission":
      return AppRoutes.TEACHER.SUBMISSIONS;
    case "reward":
      return AppRoutes.TEACHER.REWARDS;
    case "leaderboard":
      return AppRoutes.TEACHER.LEADERBOARD;
    default:
      return AppRoutes.TEACHER.DASHBOARD;
  }
}
