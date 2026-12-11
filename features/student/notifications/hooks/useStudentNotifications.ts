"use client";

import { useState } from "react";
import {
  NotificationFilterTab,
  StudentNotificationsInitialData,
} from "../types";
import { useStudentNotificationActions } from "./useStudentNotificationActions";
import { useStudentNotificationsInfinite } from "./useStudentNotificationsInfinite";

/**
 * Root Orchestrator Hook quản lý danh sách thông báo Học sinh (Infinite Scroll + Optimistic UI)
 */
export function useStudentNotifications(
  initialData: StudentNotificationsInitialData
) {
  const [activeTab, setActiveTab] = useState<NotificationFilterTab>("all");

  const infinite = useStudentNotificationsInfinite(activeTab, initialData);
  const actions = useStudentNotificationActions(infinite.unreadCount);

  return {
    activeTab,
    setActiveTab,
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
