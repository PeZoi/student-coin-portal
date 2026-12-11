"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTeacherNotificationStore } from "../stores/useTeacherNotificationStore";
import {
  TeacherNotificationCategory,
  TeacherNotificationItem,
  TeacherNotificationTab,
} from "../types";

export type TeacherNotificationCategoryFilter =
  | "all"
  | TeacherNotificationCategory;

/**
 * Micro-Hook quản lý toàn bộ trạng thái & bộ lọc của trang Thông báo Giáo viên (/teacher/notifications)
 */
export function useTeacherNotificationsPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TeacherNotificationTab>("all");
  const [categoryFilter, setCategoryFilter] =
    useState<TeacherNotificationCategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const notifications = useTeacherNotificationStore((s) => s.notifications);
  const markAsRead = useTeacherNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useTeacherNotificationStore((s) => s.markAllAsRead);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return notifications.filter((item) => {
      if (activeTab === "unread" && item.isRead) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (keyword) {
        const haystack = `${item.title} ${item.message} ${
          item.className ?? ""
        }`.toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      return true;
    });
  }, [activeTab, categoryFilter, notifications, searchQuery]);

  const hasActiveFilter =
    activeTab !== "all" ||
    categoryFilter !== "all" ||
    searchQuery.trim().length > 0;

  const handleResetFilters = useCallback(() => {
    setActiveTab("all");
    setCategoryFilter("all");
    setSearchQuery("");
  }, []);

  const handleMarkAllAsRead = useCallback(() => {
    markAllAsRead();
    toast.success("Đã đánh dấu tất cả thông báo là đã đọc.");
  }, [markAllAsRead]);

  const handleOpenNotification = useCallback(
    (item: TeacherNotificationItem) => {
      if (!item.isRead) {
        markAsRead(item.id);
      }
      router.push(item.targetUrl);
    },
    [markAsRead, router]
  );

  return {
    activeTab,
    setActiveTab,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    totalCount: notifications.length,
    unreadCount,
    filteredNotifications,
    hasActiveFilter,
    handleResetFilters,
    handleMarkAsRead: markAsRead,
    handleMarkAllAsRead,
    handleOpenNotification,
  };
}
