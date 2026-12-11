"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  TeacherNotificationItem,
  TeacherNotificationPagePayload,
} from "../types";
import { useTeacherNotificationActions } from "./useTeacherNotificationActions";
import { useTeacherNotificationsFilters } from "./useTeacherNotificationsFilters";
import { useTeacherNotificationsInfinite } from "./useTeacherNotificationsInfinite";
import { useTeacherUnreadCount } from "./useTeacherUnreadCount";

/**
 * Root Orchestrator Hook: Điều phối toàn bộ trang Thông báo Giáo viên (/teacher/notifications)
 */
export function useTeacherNotificationsPage(
  initialPage: TeacherNotificationPagePayload
) {
  const router = useRouter();
  const filters = useTeacherNotificationsFilters();
  const { unreadCount } = useTeacherUnreadCount(initialPage.unreadCount);

  const infinite = useTeacherNotificationsInfinite({
    enabled: true,
    tab: filters.activeTab,
    category: filters.categoryFilter,
    search: filters.debouncedSearch,
    initialPage,
    useWindowScroll: true,
  });

  const { markIdsAsReadOptimistic, markAllAsReadOptimistic } =
    useTeacherNotificationActions();

  const handleMarkAsRead = useCallback(
    (id: string) => {
      void markIdsAsReadOptimistic([id]);
    },
    [markIdsAsReadOptimistic]
  );

  const handleMarkAllAsRead = useCallback(() => {
    void markAllAsReadOptimistic();
  }, [markAllAsReadOptimistic]);

  const handleOpenNotification = useCallback(
    (item: TeacherNotificationItem) => {
      if (!item.isRead) {
        void markIdsAsReadOptimistic([item.id]);
      }
      router.push(item.targetUrl);
    },
    [markIdsAsReadOptimistic, router]
  );

  return {
    ...filters,
    ...infinite,
    unreadCount,
    handleMarkAsRead,
    handleMarkAllAsRead,
    handleOpenNotification,
  };
}
