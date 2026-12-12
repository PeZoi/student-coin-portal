"use client";

import {
  NotificationFilterTab,
  StudentNotificationsInitialData,
} from "../types";
import { useStudentNotificationActions } from "./useStudentNotificationActions";
import { useStudentNotificationsInfinite } from "./useStudentNotificationsInfinite";

const DEFAULT_STUDENT_NOTIFICATION_TAB: NotificationFilterTab = "all";

/**
 * Root Orchestrator Hook quản lý danh sách thông báo Học sinh (Infinite Scroll + Optimistic UI)
 */
export function useStudentNotifications(
  initialData: StudentNotificationsInitialData
) {
  const infinite = useStudentNotificationsInfinite(
    DEFAULT_STUDENT_NOTIFICATION_TAB,
    initialData
  );
  const actions = useStudentNotificationActions(infinite.unreadCount);

  return {
    filteredItems: infinite.items,
    counts: infinite.counts,
    unreadCount: infinite.unreadCount,
    hasMore: infinite.hasMore,
    isInitialLoading: infinite.isInitialLoading,
    isLoadingMore: infinite.isLoadingMore,
    isError: infinite.isError,
    sentinelRef: infinite.sentinelRef,
    mutatePages: infinite.mutatePages,
    ...actions,
  };
}
