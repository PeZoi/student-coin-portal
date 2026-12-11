"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AppRoutes } from "@/constants/routes";
import { useTeacherNotificationStore } from "../stores/useTeacherNotificationStore";
import { TeacherNotificationItem, TeacherNotificationTab } from "../types";

/**
 * Micro-Hook quản lý toàn bộ trạng thái & tương tác của Popup Thông báo Giáo viên
 */
export function useTeacherNotificationsPopover() {
  const router = useRouter();
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TeacherNotificationTab>("all");

  const notifications = useTeacherNotificationStore((s) => s.notifications);
  const markAsRead = useTeacherNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useTeacherNotificationStore((s) => s.markAllAsRead);

  // Đóng popup khi click ra ngoài hoặc bấm Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (activeTab === "unread") {
      return notifications.filter((item) => !item.isRead);
    }
    return notifications;
  }, [activeTab, notifications]);

  const toggleOpen = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const closePopover = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleMarkAsRead = useCallback(
    (id: string) => {
      markAsRead(id);
    },
    [markAsRead]
  );

  const handleMarkAllAsRead = useCallback(() => {
    markAllAsRead();
    toast.success("Đã đánh dấu tất cả thông báo là đã đọc.");
  }, [markAllAsRead]);

  const handleOpenNotification = useCallback(
    (item: TeacherNotificationItem) => {
      if (!item.isRead) {
        markAsRead(item.id);
      }
      setIsOpen(false);
      router.push(item.targetUrl);
    },
    [markAsRead, router]
  );

  const handleViewAll = useCallback(() => {
    setIsOpen(false);
    router.push(AppRoutes.TEACHER.NOTIFICATIONS);
  }, [router]);

  return {
    popoverRef,
    isOpen,
    toggleOpen,
    closePopover,
    activeTab,
    setActiveTab,
    totalCount: notifications.length,
    unreadCount,
    filteredNotifications,
    handleMarkAsRead,
    handleMarkAllAsRead,
    handleOpenNotification,
    handleViewAll,
  };
}
