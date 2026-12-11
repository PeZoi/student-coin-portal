export type TeacherNotificationCategory =
  | "submission"
  | "reward"
  | "leaderboard"
  | "system";

export type TeacherNotificationTab = "all" | "unread";

export type TeacherNotificationCategoryFilter =
  | "all"
  | TeacherNotificationCategory;

export interface TeacherNotificationItem {
  id: string;
  type: string;
  category: TeacherNotificationCategory;
  title: string;
  message: string;
  classId?: string | null;
  className?: string | null;
  targetUrl: string;
  isError?: boolean;
  createdAt: string;
  createdAtLabel: string;
  relativeTime: string;
  isRead: boolean;
}

export interface TeacherNotificationsQueryParams {
  tab: TeacherNotificationTab;
  category: TeacherNotificationCategoryFilter;
  search: string;
  cursor?: string | null;
  limit: number;
}

export interface TeacherNotificationPagePayload {
  items: TeacherNotificationItem[];
  nextCursor: string | null;
  hasMore: boolean;
  unreadCount: number;
  totalCount: number;
}

export interface TeacherMarkReadResponse {
  unreadCount: number;
}
