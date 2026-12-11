import { AppRoutes } from "@/constants";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import { STUDENT_NOTIFICATIONS_PAGE_LIMIT } from "../constants";
import {
  NotificationFilterTab,
  StudentNotificationsPageData,
} from "../types";

export interface MarkReadResponse {
  unreadCount: number;
}

export const notificationService = {
  async getNotificationsPage(params: {
    tab: NotificationFilterTab;
    cursor?: string | null;
    limit?: number;
  }): Promise<StudentNotificationsPageData> {
    const query: Record<string, string | number> = {
      tab: params.tab,
      limit: params.limit ?? STUDENT_NOTIFICATIONS_PAGE_LIMIT,
    };
    if (params.cursor) {
      query.cursor = params.cursor;
    }

    const res = await http.get<ApiResponse<StudentNotificationsPageData>>(
      AppRoutes.API.STUDENT.NOTIFICATIONS,
      { params: query }
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải danh sách thông báo.");
    }
    return res.data;
  },

  async markAsRead(notificationId: string): Promise<MarkReadResponse> {
    const res = await http.post<ApiResponse<MarkReadResponse>>(
      AppRoutes.API.STUDENT.NOTIFICATIONS_READ,
      { notificationId }
    );
    if (!res.success || !res.data) {
      throw new Error(
        res.message || "Không thể cập nhật trạng thái thông báo."
      );
    }
    return res.data;
  },

  async markAllAsRead(): Promise<MarkReadResponse> {
    const res = await http.post<ApiResponse<MarkReadResponse>>(
      AppRoutes.API.STUDENT.NOTIFICATIONS_READ,
      { markAll: true }
    );
    if (!res.success || !res.data) {
      throw new Error(
        res.message || "Không thể cập nhật trạng thái thông báo."
      );
    }
    return res.data;
  },
};
