import { AppRoutes } from "@/constants/routes";
import { http } from "@/lib/http/httpClient";
import { ApiResponse } from "@/types/api";
import {
  TeacherMarkReadResponse,
  TeacherNotificationPagePayload,
  TeacherNotificationsQueryParams,
} from "../types";

export const teacherNotificationService = {
  async getNotificationsPage(
    params: Partial<TeacherNotificationsQueryParams>
  ): Promise<TeacherNotificationPagePayload> {
    const query: Record<string, string | number> = {
      tab: params.tab ?? "all",
      category: params.category ?? "all",
      limit: params.limit ?? 15,
    };
    if (params.search && params.search.trim()) {
      query.search = params.search.trim();
    }
    if (params.cursor) {
      query.cursor = params.cursor;
    }

    const res = await http.get<ApiResponse<TeacherNotificationPagePayload>>(
      AppRoutes.API.TEACHER.NOTIFICATIONS,
      { params: query }
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải danh sách thông báo.");
    }
    return res.data;
  },

  async getUnreadCount(): Promise<number> {
    const res = await http.get<ApiResponse<{ unreadCount: number }>>(
      AppRoutes.API.TEACHER.NOTIFICATIONS_UNREAD_COUNT
    );
    if (!res.success || !res.data) {
      throw new Error(res.message || "Không thể tải số thông báo chưa đọc.");
    }
    return res.data.unreadCount ?? 0;
  },

  async markAsRead(payload: {
    notificationId?: string;
    notificationIds?: string[];
    markAll?: boolean;
  }): Promise<TeacherMarkReadResponse> {
    const res = await http.post<ApiResponse<TeacherMarkReadResponse>>(
      AppRoutes.API.TEACHER.NOTIFICATIONS_READ,
      payload
    );
    if (!res.success || !res.data) {
      throw new Error(
        res.message || "Không thể cập nhật trạng thái thông báo."
      );
    }
    return res.data;
  },
};
