"use client";

import { useEffect, useMemo, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { CACHE_KEYS } from "@/constants";
import { STUDENT_NOTIFICATIONS_PAGE_LIMIT } from "../constants";
import { notificationService } from "../services/notificationService";
import {
  NotificationFilterTab,
  StudentNotificationsPageData,
} from "../types";

/**
 * Micro-Hook 1: Tải thông báo Học sinh dạng Infinite Scroll (Cursor + useSWRInfinite)
 */
export function useStudentNotificationsInfinite(
  activeTab: NotificationFilterTab,
  initialData: StudentNotificationsPageData
) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isMatchingInitialDefault = activeTab === "all";
  const baseKey = CACHE_KEYS.NOTIFICATIONS.STUDENT_LIST(activeTab);

  const getKey = (
    pageIndex: number,
    previousPageData: StudentNotificationsPageData | null
  ) => {
    if (pageIndex > 0 && (!previousPageData || !previousPageData.hasMore)) {
      return null;
    }
    const cursor =
      pageIndex === 0 ? null : previousPageData?.nextCursor ?? null;
    if (pageIndex > 0 && !cursor) return null;
    return [...baseKey, cursor ?? "first"] as const;
  };

  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<StudentNotificationsPageData>(
      getKey,
      async (key: readonly [string, string, string]) => {
        const cursorVal = key[2] === "first" ? null : key[2];
        return notificationService.getNotificationsPage({
          tab: activeTab,
          cursor: cursorVal,
          limit: STUDENT_NOTIFICATIONS_PAGE_LIMIT,
        });
      },
      {
        fallbackData: isMatchingInitialDefault ? [initialData] : undefined,
        revalidateOnMount: !isMatchingInitialDefault,
        revalidateIfStale: !isMatchingInitialDefault,
        revalidateFirstPage: false,
        revalidateOnFocus: false,
      }
    );

  const items = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    const list = [];
    for (const page of data) {
      for (const item of page.items ?? []) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          list.push(item);
        }
      }
    }
    return list;
  }, [data]);

  const firstPage = data?.[0] ?? initialData;
  const unreadCount = firstPage?.unreadCount ?? initialData.unreadCount;
  const counts = firstPage?.counts ?? initialData.counts;
  const lastPage = data?.[data.length - 1];
  const hasMore = Boolean(lastPage?.hasMore);
  const isInitialLoading = !data && isLoading;
  const isLoadingMore =
    isLoading ||
    (size > 0 && data && typeof data[size - 1] === "undefined") ||
    (size > 1 && isValidating);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setSize((prev) => prev + 1);
        }
      },
      {
        rootMargin: "140px",
        threshold: 0.1,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoadingMore, setSize]);

  return {
    pages: data,
    items,
    counts,
    unreadCount,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    isError: Boolean(error),
    sentinelRef,
    mutatePages: mutate,
  };
}
