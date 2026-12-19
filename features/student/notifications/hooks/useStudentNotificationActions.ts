"use client";

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import type { SWRInfiniteKeyedMutator } from "swr/infinite";
import { studentFeedback } from "@/features/student/feedback/stores/useStudentFeedbackStore";
import { CACHE_KEYS } from "@/constants";
import { notificationService } from "../services/notificationService";
import { StudentNotificationsPageData } from "../types";

interface UseStudentNotificationActionsParams {
  currentUnreadCount: number;
  mutatePages: SWRInfiniteKeyedMutator<StudentNotificationsPageData[]>;
  fallbackPages: StudentNotificationsPageData[];
}

/**
 * Micro-Hook 2: Optimistic UI đánh dấu đã đọc tức thì (0ms) cho Học sinh
 * - Cập nhật trực tiếp bound mutate của useSWRInfinite (kể cả khi đang dùng fallbackData SSR chưa ghi cache)
 * - Đồng bộ badge chuông header tức thì, API chạy nền, tự rollback nếu lỗi
 */
export function useStudentNotificationActions({
  currentUnreadCount,
  mutatePages,
  fallbackPages,
}: UseStudentNotificationActionsParams) {
  const { cache, mutate: globalMutate } = useSWRConfig();

  const applyOptimisticRead = useCallback(
    async (targetId: string | "all", nextUnreadOverride?: number) => {
      await mutatePages(
        (current) => {
          const basePages =
            Array.isArray(current) && current.length > 0
              ? current
              : fallbackPages;

          let newlyMarked = 0;
          const nextPages = basePages.map((page) => ({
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
    [fallbackPages, mutatePages]
  );

  const handleMarkAsRead = useCallback(
    async (notificationId: string) => {
      const prevPages = fallbackPages;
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
        void mutatePages(prevPages, { revalidate: false });
        const err = error instanceof Error ? error : new Error(String(error));
        studentFeedback.error({
          title: "Chưa cập nhật được thông báo",
          message:
            err.message || "Mạng đang hơi trục trặc. Con thử lại sau một chút nhé.",
        });
      }
    },
    [
      applyOptimisticRead,
      cache,
      currentUnreadCount,
      fallbackPages,
      globalMutate,
      mutatePages,
    ]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    if (currentUnreadCount <= 0) return;

    const prevPages = fallbackPages;
    const prevBadgeUnread =
      (cache.get(CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT)
        ?.data as number | undefined) ?? currentUnreadCount;

    // 1. Optimistic Update tức thì (0ms)
    void globalMutate(CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT, 0, {
      revalidate: false,
    });
    void applyOptimisticRead("all", 0);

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
      void mutatePages(prevPages, { revalidate: false });
      const err = error instanceof Error ? error : new Error(String(error));
      studentFeedback.error({
        title: "Chưa đánh dấu được",
        message:
          err.message || "Mạng đang hơi trục trặc. Con thử bấm lại nhé.",
      });
    }
  }, [
    applyOptimisticRead,
    cache,
    currentUnreadCount,
    fallbackPages,
    globalMutate,
    mutatePages,
  ]);

  return {
    handleMarkAsRead,
    handleMarkAllAsRead,
  };
}
