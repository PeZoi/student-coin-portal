export type TeacherNotificationCategory =
  | "submission"
  | "reward"
  | "system";

export type TeacherNotificationTab = "all" | "unread";

export interface TeacherNotificationItem {
  id: string;
  category: TeacherNotificationCategory;
  title: string;
  message: string;
  className?: string;
  targetUrl: string;
  createdAtLabel: string;
  isRead: boolean;
}
