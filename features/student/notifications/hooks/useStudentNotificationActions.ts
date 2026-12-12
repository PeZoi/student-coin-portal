"use client";

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { notificationService } from "../services/notificationService";
import { StudentNotificationsPageData } from "../types";

function isStudentListCacheKey(key: unknown): boolean {
  if (Array.isArray(key)) {
    return key[0] === CACHE_KEYS.NOTIFICATIONS.STUDENT_LIST_PREFIX;
  }
  if (typeof key === "string") {
    return key.includes(CACHE_KEYS.NOTIFICATIONS.STUDENT_LIST_PREFIX);
  }
  return false;
}

/**
 * Micro-Hook 2: Optimistic UI đánh dấu đã đọc tức thì (0ms) cho Học sinh
 * - Cập nhật giao diện & badge chuông header ngay lập tức, API chạy nền, tự rollback nếu lỗi
 */
export function useStudentNotificationActions(currentUnreadCount: number) {
  const { cache, mutate: globalMutate } = useSWRConfig();

  const applyOptimisticRead = useCallback(
    async (targetId: string | "all", nextUnreadOverride?: number) => {
      await globalMutate(
        isStudentListCacheKey,
        (current: StudentNotificationsPageData[] | undefined) => {
          if (!Array.isArray(current)) return current;

          let newlyMarked = 0;
          const nextPages = current.map((page) => ({
            ...page,
            items: page.items.map((item) => {
              const shouldMark =
                targetId === "all"
                  ? !item.isRead
                  : item.id === targetId && !item.isRead;
              if (shouldMark) {
                newlyMarked += 1;
                return { ...item, isRead: true };
              }
              return item;
            }),
          }));

          return nextPages.map((page, idx) => {
            if (idx !== 0) return page;
            const nextUnread =
              typeof nextUnreadOverride === "number"
                ? nextUnreadOverride
                : targetId === "all"
                ? 0
                : Math.max(0, page.unreadCount - newlyMarked);
            return {
              ...page,
              unreadCount: nextUnread,
              counts: {
                ...page.counts,
                unread: nextUnread,
              },
            };
          });
        },
        { revalidate: false }
      );
    },
    [globalMutate]
  );

  const handleMarkAsRead = useCallback(
    async (notificationId: string) => {
      const prevBadgeUnread =
        (cache.get(CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT)
          ?.data as number | undefined) ?? currentUnreadCount;
      const optimisticUnread = Math.max(0, prevBadgeUnread - 1);

      // 1. Optimistic Update tức thì trên UI + Badge Header
      void globalMutate(
        CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT,
        optimisticUnread,
        { revalidate: false }
      );
      void applyOptimisticRead(notificationId);

      // 2. Gọi API nền
      try {
        const res = await notificationService.markAsRead(notificationId);
        void globalMutate(
          CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT,
          res.unreadCount,
          { revalidate: false }
        );
      } catch (error: unknown) {
        void globalMutate(
          CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT,
          prevBadgeUnread,
          { revalidate: false }
        );
        void globalMutate(isStudentListCacheKey, undefined, {
          revalidate: true,
        });
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message || "Không thể cập nhật trạng thái thông báo.");
      }
    },
    [applyOptimisticRead, cache, currentUnreadCount, globalMutate]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    if (currentUnreadCount <= 0) return;

    const prevBadgeUnread =
      (cache.get(CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT)
        ?.data as number | undefined) ?? currentUnreadCount;

    // 1. Optimistic Update tức thì (0ms)
    void globalMutate(CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT, 0, {
      revalidate: false,
    });
    void applyOptimisticRead("all", 0);
    toast.success("Đã đánh dấu tất cả thông báo là đã đọc!");

    // 2. Gọi API nền
    try {
      const res = await notificationService.markAllAsRead();
      void globalMutate(
        CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT,
        res.unreadCount,
        { revalidate: false }
      );
    } catch (error: unknown) {
      void globalMutate(
        CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT,
        prevBadgeUnread,
        { revalidate: false }
      );
      void globalMutate(isStudentListCacheKey, undefined, {
        revalidate: true,
      });
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(err.message || "Không thể đánh dấu tất cả thông báo.");
    }
  }, [applyOptimisticRead, cache, currentUnreadCount, globalMutate]);

  return {
    handleMarkAsRead,
    handleMarkAllAsRead,
  };
}
