"use client";

import useSWR from "swr";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { teacherNotificationService } from "../services/teacherNotificationService";

/**
 * Micro-Hook 1: Lấy số thông báo chưa đọc trên Header Giáo viên
 * - Polling siêu nhẹ 60s/lần + tự cập nhật khi quay lại tab trình duyệt
 */
export function useTeacherUnreadCount(initialUnreadCount?: number) {
  const { data = initialUnreadCount ?? 0, mutate } = useSWR<number>(
    CACHE_KEYS.NOTIFICATIONS.TEACHER_UNREAD_COUNT,
    () => teacherNotificationService.getUnreadCount(),
    {
      fallbackData: initialUnreadCount,
      revalidateOnMount: initialUnreadCount === undefined,
      revalidateIfStale: true,
      revalidateOnFocus: true,
      refreshInterval: 60000,
      dedupingInterval: 15000,
    }
  );

  return {
    unreadCount: data,
    mutateUnreadCount: mutate,
  };
}
