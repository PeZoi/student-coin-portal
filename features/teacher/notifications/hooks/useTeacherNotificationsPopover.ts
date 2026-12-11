"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AppRoutes } from "@/constants/routes";
import { TeacherNotificationItem, TeacherNotificationTab } from "../types";
import { useTeacherNotificationActions } from "./useTeacherNotificationActions";
import { useTeacherNotificationsInfinite } from "./useTeacherNotificationsInfinite";
import { useTeacherUnreadCount } from "./useTeacherUnreadCount";

const AUTO_READ_DELAY_MS = 1500;

/**
 * Micro-Hook quản lý toàn bộ trạng thái & tương tác của Popup Thông báo Giáo viên
 * - Lazy load khi bấm mở Chuông + Infinite Scroll qua useSWRInfinite
 * - Tự động đánh dấu đã đọc các tin đang hiển thị khi mở xem Popup (giữ highlight lúc đang xem, đóng popup mới hạ màu)
 */
export function useTeacherNotificationsPopover() {
  const router = useRouter();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const autoReadIdsRef = useRef<Set<string>>(new Set());

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TeacherNotificationTab>("all");

  const { unreadCount } = useTeacherUnreadCount();
  const infinite = useTeacherNotificationsInfinite({
    enabled: isOpen,
    tab: activeTab,
    limit: 12,
    useWindowScroll: false,
  });

  const {
    markIdsAsReadOptimistic,
    markAllAsReadOptimistic,
    syncVisualReadInCache,
  } = useTeacherNotificationActions();

  const flushVisualReadOnClose = useCallback(() => {
    const idsToSync = Array.from(autoReadIdsRef.current);
    autoReadIdsRef.current.clear();
    if (idsToSync.length > 0) {
      syncVisualReadInCache(idsToSync);
    }
  }, [syncVisualReadInCache]);

  const closePopover = useCallback(() => {
    // Nếu người dùng đóng popup trước 1.5s, vẫn đánh dấu đã đọc các tin chưa đọc đang thấy trên màn hình
    if (activeTab === "all") {
      const remainingUnreadIds = infinite.items
        .filter((item) => !item.isRead && !autoReadIdsRef.current.has(item.id))
        .map((item) => item.id);

      if (remainingUnreadIds.length > 0) {
        remainingUnreadIds.forEach((id) => autoReadIdsRef.current.add(id));
        void markIdsAsReadOptimistic(remainingUnreadIds, {
          skipListVisualUpdate: true,
          silentError: true,
        });
      }
    }

    flushVisualReadOnClose();
    setIsOpen(false);
  }, [
    activeTab,
    flushVisualReadOnClose,
    infinite.items,
    markIdsAsReadOptimistic,
  ]);

  const toggleOpen = useCallback(() => {
    if (isOpen) {
      closePopover();
    } else {
      autoReadIdsRef.current.clear();
      setIsOpen(true);
      void infinite.mutatePages();
    }
  }, [closePopover, infinite, isOpen]);

  // Đóng popup khi click ra ngoài hoặc bấm Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        closePopover();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closePopover();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closePopover, isOpen]);

  // Tự động đánh dấu đã đọc các tin vừa xem sau khi mở Popup 1.5s (giữ highlight xanh trong phiên mở đó)
  useEffect(() => {
    if (!isOpen || activeTab !== "all" || infinite.isInitialLoading) return;

    const pendingIds = infinite.items
      .filter((item) => !item.isRead && !autoReadIdsRef.current.has(item.id))
      .map((item) => item.id);

    if (pendingIds.length === 0) return;

    const timer = setTimeout(() => {
      pendingIds.forEach((id) => autoReadIdsRef.current.add(id));
      void markIdsAsReadOptimistic(pendingIds, {
        skipListVisualUpdate: true,
        silentError: true,
      });
    }, AUTO_READ_DELAY_MS);

    return () => clearTimeout(timer);
  }, [
    activeTab,
    infinite.isInitialLoading,
    infinite.items,
    isOpen,
    markIdsAsReadOptimistic,
  ]);

  const unreadItemsCount = useMemo(() => {
    if (infinite.unreadCountFromPage > 0) return infinite.unreadCountFromPage;
    return unreadCount;
  }, [infinite.unreadCountFromPage, unreadCount]);

  const handleMarkAsRead = useCallback(
    (id: string) => {
      autoReadIdsRef.current.delete(id);
      void markIdsAsReadOptimistic([id]);
    },
    [markIdsAsReadOptimistic]
  );

  const handleMarkAllAsRead = useCallback(() => {
    autoReadIdsRef.current.clear();
    void markAllAsReadOptimistic();
  }, [markAllAsReadOptimistic]);

  const handleOpenNotification = useCallback(
    (item: TeacherNotificationItem) => {
      if (!item.isRead && !autoReadIdsRef.current.has(item.id)) {
        void markIdsAsReadOptimistic([item.id]);
      } else {
        autoReadIdsRef.current.delete(item.id);
      }
      flushVisualReadOnClose();
      setIsOpen(false);
      router.push(item.targetUrl);
    },
    [flushVisualReadOnClose, markIdsAsReadOptimistic, router]
  );

  const handleViewAll = useCallback(() => {
    flushVisualReadOnClose();
    setIsOpen(false);
    router.push(AppRoutes.TEACHER.NOTIFICATIONS);
  }, [flushVisualReadOnClose, router]);

  const handleRetry = useCallback(() => {
    void infinite.mutatePages().catch(() => {
      toast.error("Không thể tải lại thông báo.");
    });
  }, [infinite]);

  return {
    popoverRef,
    isOpen,
    toggleOpen,
    closePopover,
    activeTab,
    setActiveTab,
    totalCount: infinite.totalCount,
    unreadCount,
    unreadItemsCount,
    items: infinite.items,
    hasMore: infinite.hasMore,
    isInitialLoading: infinite.isInitialLoading,
    isLoadingMore: infinite.isLoadingMore,
    isError: infinite.isError,
    containerRef: infinite.containerRef,
    sentinelRef: infinite.sentinelRef,
    handleMarkAsRead,
    handleMarkAllAsRead,
    handleOpenNotification,
    handleViewAll,
    handleRetry,
  };
}
