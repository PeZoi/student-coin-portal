export type NotificationFilterTab =
  | "all"
  | "unread"
  | "homework"
  | "reward"
  | "pet";

export type NotificationCategory = "homework" | "reward" | "pet" | "system";

export type NotificationIconKind =
  | "check"
  | "alert"
  | "gift"
  | "sparkles"
  | "book"
  | "coins"
  | "trophy"
  | "disc"
  | "bell";

export interface StudentNotificationItem {
  id: string;
  title: string;
  content: string;
  type: string;
  category: NotificationCategory;
  isRead: boolean;
  createdAt: string;
  formattedTime: string;
}

export interface StudentNotificationsInitialData {
  items: StudentNotificationItem[];
  unreadCount: number;
}
