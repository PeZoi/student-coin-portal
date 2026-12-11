"use client";

import { useEffect, useMemo, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { TEACHER_NOTIFICATIONS_PAGE_LIMIT } from "../constants";
import { teacherNotificationService } from "../services/teacherNotificationService";
import {
  TeacherNotificationCategoryFilter,
  TeacherNotificationPagePayload,
  TeacherNotificationTab,
} from "../types";

interface UseTeacherNotificationsInfiniteParams {
  enabled?: boolean;
  tab: TeacherNotificationTab;
  category?: TeacherNotificationCategoryFilter;
  search?: string;
  initialPage?: TeacherNotificationPagePayload;
  limit?: number;
  useWindowScroll?: boolean;
}

/**
 * Micro-Hook 2: Tải danh sách thông báo Giáo viên dạng Infinite Scroll (Cursor + useSWRInfinite)
 */
export function useTeacherNotificationsInfinite({
  enabled = true,
  tab,
  category = "all",
  search = "",
  initialPage,
  limit = TEACHER_NOTIFICATIONS_PAGE_LIMIT,
  useWindowScroll = false,
}: UseTeacherNotificationsInfiniteParams) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const isMatchingInitialDefault = Boolean(
    initialPage && tab === "all" && category === "all" && search === ""
  );

  const baseKey = CACHE_KEYS.NOTIFICATIONS.TEACHER_LIST({
    tab,
    category,
    search,
  });

  const getKey = (
    pageIndex: number,
    previousPageData: TeacherNotificationPagePayload | null
  ) => {
    if (!enabled) return null;
    if (pageIndex > 0 && (!previousPageData || !previousPageData.hasMore)) {
      return null;
    }
    const cursor = pageIndex === 0 ? null : previousPageData?.nextCursor ?? null;
    if (pageIndex > 0 && !cursor) return null;
    return [...baseKey, cursor ?? "first"] as const;
  };

  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<TeacherNotificationPagePayload>(
      getKey,
      async (key: readonly [string, string, string, string, string]) => {
        const cursorVal = key[4] === "first" ? null : key[4];
        return teacherNotificationService.getNotificationsPage({
          tab,
          category,
          search,
          cursor: cursorVal,
          limit,
        });
      },
      {
        fallbackData: isMatchingInitialDefault && initialPage ? [initialPage] : undefined,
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

  const firstPageMeta = data?.[0] ?? (isMatchingInitialDefault ? initialPage : undefined);
  const totalCount = firstPageMeta?.totalCount ?? 0;
  const unreadCountFromPage = firstPageMeta?.unreadCount ?? 0;
  const isInitialLoading = enabled && !data && isLoading;
  const isLoadingMore =
    enabled &&
    (isLoading ||
      (size > 0 && data && typeof data[size - 1] === "undefined") ||
      (size > 1 && isValidating));
  const lastPage = data?.[data.length - 1];
  const hasMore = Boolean(lastPage?.hasMore);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!enabled || !sentinel || !hasMore || isLoadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setSize((prev) => prev + 1);
        }
      },
      {
        root: useWindowScroll ? null : containerRef.current,
        rootMargin: "120px",
        threshold: 0.1,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [enabled, hasMore, isLoadingMore, setSize, useWindowScroll]);

  return {
    items,
    totalCount,
    unreadCountFromPage,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    isError: Boolean(error),
    containerRef,
    sentinelRef,
    mutatePages: mutate,
  };
}
