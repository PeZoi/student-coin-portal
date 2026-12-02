import { AppRoutes } from "@/constants";
import { ApiResponse } from "@/types/api";
import { StudentNotificationsInitialData } from "../types";

async function parseApi<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Có lỗi xảy ra, vui lòng thử lại.");
  }
  return json.data as T;
}

export interface MarkReadResponse {
  unreadCount: number;
}

export const notificationService = {
  async getNotifications(): Promise<StudentNotificationsInitialData> {
    const res = await fetch(AppRoutes.API.STUDENT.NOTIFICATIONS, {
      cache: "no-store",
    });
    return parseApi<StudentNotificationsInitialData>(res);
  },

  async markAsRead(notificationId: string): Promise<MarkReadResponse> {
    const res = await fetch(AppRoutes.API.STUDENT.NOTIFICATIONS_READ, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId }),
    });
    return parseApi<MarkReadResponse>(res);
  },

  async markAllAsRead(): Promise<MarkReadResponse> {
    const res = await fetch(AppRoutes.API.STUDENT.NOTIFICATIONS_READ, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    return parseApi<MarkReadResponse>(res);
  },
};
