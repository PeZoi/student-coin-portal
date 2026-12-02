"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import { toast } from "sonner";
import { CACHE_KEYS } from "@/constants";
import { notificationService } from "../services/notificationService";
import {
  NotificationFilterTab,
  StudentNotificationsInitialData,
} from "../types";

/**
 * Custom Hook quản lý danh sách thông báo, lọc theo nhóm, đánh dấu đã đọc & đồng bộ badge header
 */
export function useStudentNotifications(
  initialData: StudentNotificationsInitialData
) {
  const router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();

  const [activeTab, setActiveTab] = useState<NotificationFilterTab>("all");
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const { data = initialData, mutate } = useSWR(
    CACHE_KEYS.NOTIFICATIONS.STUDENT_LIST,
    () => notificationService.getNotifications(),
    {
      fallbackData: initialData,
      revalidateOnMount: false,
      revalidateIfStale: false,
      revalidateOnFocus: false,
    }
  );

  const counts = useMemo<Record<NotificationFilterTab, number>>(() => {
    const unread = data.items.filter((i) => !i.isRead).length;
    const homework = data.items.filter((i) => i.category === "homework").length;
    const reward = data.items.filter((i) => i.category === "reward").length;
    const pet = data.items.filter((i) => i.category === "pet").length;

    return {
      all: data.items.length,
      unread,
      homework,
      reward,
      pet,
    };
  }, [data.items]);

  const filteredItems = useMemo(() => {
    switch (activeTab) {
      case "unread":
        return data.items.filter((item) => !item.isRead);
      case "homework":
        return data.items.filter((item) => item.category === "homework");
      case "reward":
        return data.items.filter((item) => item.category === "reward");
      case "pet":
        return data.items.filter((item) => item.category === "pet");
      default:
        return data.items;
    }
  }, [activeTab, data.items]);

  const syncUnreadBadge = useCallback(
    async (nextUnreadCount: number) => {
      await globalMutate(
        CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT,
        nextUnreadCount,
        { revalidate: false }
      );
      router.refresh();
    },
    [globalMutate, router]
  );

  const handleMarkAsRead = useCallback(
    async (notificationId: string) => {
      const target = data.items.find((item) => item.id === notificationId);
      if (!target || target.isRead || markingId) return;

      setMarkingId(notificationId);
      try {
        const res = await notificationService.markAsRead(notificationId);
        await mutate(
          (prev) => {
            const base = prev ?? data;
            return {
              ...base,
              unreadCount: res.unreadCount,
              items: base.items.map((item) =>
                item.id === notificationId ? { ...item, isRead: true } : item
              ),
            };
          },
          { revalidate: false }
        );
        await syncUnreadBadge(res.unreadCount);
      } catch (error: unknown) {
        const err = error instanceof Error ? error : new Error(String(error));
        toast.error(err.message);
      } finally {
        setMarkingId(null);
      }
    },
    [data, markingId, mutate, syncUnreadBadge]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    if (isMarkingAll || data.unreadCount <= 0) return;

    setIsMarkingAll(true);
    try {
      const res = await notificationService.markAllAsRead();
      await mutate(
        (prev) => {
          const base = prev ?? data;
          return {
            ...base,
            unreadCount: res.unreadCount,
            items: base.items.map((item) => ({ ...item, isRead: true })),
          };
        },
        { revalidate: false }
      );
      await syncUnreadBadge(res.unreadCount);
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc!");
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      toast.error(err.message);
    } finally {
      setIsMarkingAll(false);
    }
  }, [data, isMarkingAll, mutate, syncUnreadBadge]);

  return {
    activeTab,
    setActiveTab,
    filteredItems,
    counts,
    unreadCount: data.unreadCount,
    markingId,
    isMarkingAll,
    handleMarkAsRead,
    handleMarkAllAsRead,
  };
}
