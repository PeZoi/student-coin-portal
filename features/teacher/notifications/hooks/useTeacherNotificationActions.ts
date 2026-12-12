"use client";

import { useCallback } from "react";
import { useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { teacherNotificationService } from "../services/teacherNotificationService";
import { TeacherNotificationPagePayload } from "../types";

function isTeacherListCacheKey(key: unknown): boolean {
  if (Array.isArray(key)) {
    return key[0] === CACHE_KEYS.NOTIFICATIONS.TEACHER_LIST_PREFIX;
  }
  if (typeof key === "string") {
    return key.includes(CACHE_KEYS.NOTIFICATIONS.TEACHER_LIST_PREFIX);
  }
  return false;
}

/**
 * Micro-Hook 3: Optimistic UI đánh dấu đã đọc (không khựng giao diện, đồng bộ tức thì mọi nơi)
 */
export function useTeacherNotificationActions() {
  const { cache, mutate: globalMutate } = useSWRConfig();

  const applyOptimisticListUpdate = useCallback(
    async (targetIds: Set<string> | "all", nextUnreadOverride?: number) => {
      await globalMutate(
        isTeacherListCacheKey,
        (current: TeacherNotificationPagePayload[] | undefined) => {
          if (!Array.isArray(current)) return current;

          let newlyMarkedCount = 0;
          const nextPages = current.map((page) => ({
            ...page,
            items: page.items.map((item) => {
              const shouldMark =
                targetIds === "all" ? !item.isRead : targetIds.has(item.id) && !item.isRead;
              if (shouldMark) {
                newlyMarkedCount += 1;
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
                : targetIds === "all"
                ? 0
                : Math.max(0, page.unreadCount - newlyMarkedCount);
            return { ...page, unreadCount: nextUnread };
          });
        },
        { revalidate: false }
      );
    },
    [globalMutate]
  );

  const markIdsAsReadOptimistic = useCallback(
    async (
      ids: string[],
      options?: {
        skipListVisualUpdate?: boolean;
        silentError?: boolean;
      }
    ) => {
      const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
      if (uniqueIds.length === 0) return;

      const idSet = new Set(uniqueIds);
      const prevUnread =
        (cache.get(CACHE_KEYS.NOTIFICATIONS.TEACHER_UNREAD_COUNT)
          ?.data as number | undefined) ?? 0;

      // 1. Optimistic Update tức thì trên Badge Chuông & Danh sách
      const optimisticUnread = Math.max(0, prevUnread - uniqueIds.length);
      void globalMutate(
        CACHE_KEYS.NOTIFICATIONS.TEACHER_UNREAD_COUNT,
        optimisticUnread,
        { revalidate: false }
      );

      if (!options?.skipListVisualUpdate) {
        void applyOptimisticListUpdate(idSet);
      }

      // 2. Gọi API nền
      try {
        const res = await teacherNotificationService.markAsRead(
          uniqueIds.length === 1
            ? { notificationId: uniqueIds[0] }
            : { notificationIds: uniqueIds }
        );
        void globalMutate(
          CACHE_KEYS.NOTIFICATIONS.TEACHER_UNREAD_COUNT,
          res.unreadCount,
          { revalidate: false }
        );
      } catch (err: unknown) {
        // Rollback khi lỗi
        void globalMutate(
          CACHE_KEYS.NOTIFICATIONS.TEACHER_UNREAD_COUNT,
          prevUnread,
          { revalidate: false }
        );
        if (!options?.skipListVisualUpdate) {
          void globalMutate(isTeacherListCacheKey, undefined, {
            revalidate: true,
          });
        }
        if (!options?.silentError) {
          const error = err instanceof Error ? err : new Error(String(err));
          toast.error(
            error.message || "Không thể cập nhật trạng thái thông báo."
          );
        }
      }
    },
    [applyOptimisticListUpdate, cache, globalMutate]
  );

  const markAllAsReadOptimistic = useCallback(async () => {
    const prevUnread =
      (cache.get(CACHE_KEYS.NOTIFICATIONS.TEACHER_UNREAD_COUNT)
        ?.data as number | undefined) ?? 0;

    // 1. Optimistic Update tức thì (0ms)
    void globalMutate(CACHE_KEYS.NOTIFICATIONS.TEACHER_UNREAD_COUNT, 0, {
      revalidate: false,
    });
    void applyOptimisticListUpdate("all", 0);
    toast.success("Đã đánh dấu tất cả thông báo là đã đọc.");

    // 2. Gọi API nền
    try {
      const res = await teacherNotificationService.markAsRead({
        markAll: true,
      });
      void globalMutate(
        CACHE_KEYS.NOTIFICATIONS.TEACHER_UNREAD_COUNT,
        res.unreadCount,
        { revalidate: false }
      );
    } catch (err: unknown) {
      void globalMutate(
        CACHE_KEYS.NOTIFICATIONS.TEACHER_UNREAD_COUNT,
        prevUnread,
        { revalidate: false }
      );
      void globalMutate(isTeacherListCacheKey, undefined, {
        revalidate: true,
      });
      const error = err instanceof Error ? err : new Error(String(err));
      toast.error(error.message || "Không thể đánh dấu tất cả là đã đọc.");
    }
  }, [applyOptimisticListUpdate, cache, globalMutate]);

  const syncVisualReadInCache = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      void applyOptimisticListUpdate(new Set(ids));
    },
    [applyOptimisticListUpdate]
  );

  return {
    markIdsAsReadOptimistic,
    markAllAsReadOptimistic,
    syncVisualReadInCache,
  };
}
