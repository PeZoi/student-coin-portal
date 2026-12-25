"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSWRConfig } from "swr";
import useSWRInfinite from "swr/infinite";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { invalidateInfiniteKeys } from "@/lib/cache/swrCache";
import { studentMissionService } from "../services/studentMissionService";
import {
  MissionFilter,
  StudentMissionFilterCounts,
  StudentMissionListItem,
  StudentMissionsPagePayload,
} from "../types";

export const STUDENT_MISSIONS_PAGE_LIMIT = 15;

const EMPTY_COUNTS: StudentMissionFilterCounts = {
  pending: 0,
  completed: 0,
  overdue: 0,
};

/**
 * Hook Infinite Scroll phân trang server (useSWRInfinite + SSR fallback trang 1)
 * - Chỉ tải trang đầu của tab mặc định từ Server Component (0ms, không refetch ngầm)
 * - Đổi tab tự tải & cache riêng từng tab (quay lại tab cũ là 0ms)
 * - Cuộn gần cuối tự gọi trang kế tiếp bằng IntersectionObserver (không onScroll thrashing)
 */
export function useStudentMissionsInfinite(
  activeTab: MissionFilter,
  initialPage?: StudentMissionsPagePayload
) {
  const { cache, mutate: globalMutate } = useSWRConfig();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const bottomFadeSentinelRef = useRef<HTMLDivElement | null>(null);
  const [lastCounts, setLastCounts] = useState<StudentMissionFilterCounts>(
    initialPage?.counts ?? EMPTY_COUNTS
  );
  const [isAtBottom, setIsAtBottom] = useState(false);

  const isInitialTab = Boolean(initialPage && activeTab === initialPage.tab);

  const getKey = useCallback(
    (
      pageIndex: number,
      previousPageData: StudentMissionsPagePayload | null
    ) => {
      if (previousPageData && !previousPageData.pagination.hasMore) {
        return null;
      }
      return [
        CACHE_KEYS.MISSIONS.STUDENT_LIST_PREFIX,
        activeTab,
        pageIndex + 1,
      ] as const;
    },
    [activeTab]
  );

  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<StudentMissionsPagePayload>(
      getKey,
      async ([, tab, page]: readonly [string, MissionFilter, number]) =>
        studentMissionService.getMissionsPage({
          tab,
          page,
          limit: STUDENT_MISSIONS_PAGE_LIMIT,
        }),
      {
        fallbackData: isInitialTab && initialPage ? [initialPage] : undefined,
        revalidateOnMount: !isInitialTab,
        revalidateIfStale: !isInitialTab,
        revalidateFirstPage: false,
        revalidateOnFocus: false,
      }
    );

  // Giữ counts ổn định giữa các lần chuyển tab (không nhấp nháy về 0, không truy cập ref trong render)
  const latestPageWithCounts = data?.[data.length - 1] ?? data?.[0];
  const freshCounts = latestPageWithCounts?.counts;
  if (
    freshCounts &&
    (freshCounts.pending !== lastCounts.pending ||
      freshCounts.completed !== lastCounts.completed ||
      freshCounts.overdue !== lastCounts.overdue)
  ) {
    setLastCounts(freshCounts);
  }

  const counts = freshCounts ?? lastCounts;

  const missions = useMemo<StudentMissionListItem[]>(() => {
    if (!data) return [];
    const seen = new Set<string>();
    const list: StudentMissionListItem[] = [];
    for (const page of data) {
      for (const item of page.missions ?? []) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          list.push(item);
        }
      }
    }
    return list;
  }, [data]);

  const lastPage = data?.[data.length - 1];
  const hasMore = Boolean(lastPage?.pagination.hasMore);
  const isInitialLoading = !data && isLoading;
  const isLoadingMore = Boolean(
    data &&
      size > 0 &&
      (typeof data[size - 1] === "undefined" || (isValidating && size > 1))
  );

  const metaSource = lastPage ?? data?.[0] ?? initialPage;
  const maxUploadFileSizeMb = metaSource?.maxUploadFileSizeMb ?? 5;
  const maxUploadImages = metaSource?.maxUploadImages ?? 5;
  const lateSubmissionGraceDays = metaSource?.lateSubmissionGraceDays ?? 7;
  const serverNowIso = metaSource?.serverNowIso ?? "";
  const totalInTab = lastPage?.pagination.total ?? missions.length;
  const showBottomFade = !isAtBottom && missions.length > 3;

  // Đưa thanh cuộn về đầu khi đổi tab (chỉ tác động DOM, không gọi setState)
  const prevTabRef = useRef(activeTab);
  useEffect(() => {
    if (prevTabRef.current !== activeTab) {
      prevTabRef.current = activeTab;
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
    }
  }, [activeTab]);

  // IntersectionObserver tải trang kế tiếp khi cuộn gần cuối
  useEffect(() => {
    const root = containerRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel || !hasMore || isLoadingMore || isInitialLoading) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void setSize((prev) => prev + 1);
        }
      },
      {
        root,
        rootMargin: "160px 0px",
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isInitialLoading, isLoadingMore, missions.length, setSize]);

  // IntersectionObserver theo dõi chạm đáy để ẩn/hiện fade mobile mà không dùng onScroll
  useEffect(() => {
    const root = containerRef.current;
    const bottomSentinel = bottomFadeSentinelRef.current;
    if (!root || !bottomSentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsAtBottom(entry.isIntersecting);
      },
      {
        root,
        rootMargin: "0px 0px 12px 0px",
        threshold: 0,
      }
    );

    observer.observe(bottomSentinel);
    return () => observer.disconnect();
  }, [activeTab, hasMore, missions.length]);

  const invalidateAllTabs = useCallback(async () => {
    await invalidateInfiniteKeys(
      globalMutate,
      cache,
      CACHE_KEYS.MISSIONS.STUDENT_LIST_PREFIX
    );
  }, [cache, globalMutate]);

  const retryList = useCallback(() => {
    void mutate();
  }, [mutate]);

  return {
    missions,
    counts,
    totalInTab,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    isError: Boolean(error),
    maxUploadFileSizeMb,
    maxUploadImages,
    lateSubmissionGraceDays,
    serverNowIso,
    containerRef,
    sentinelRef,
    bottomFadeSentinelRef,
    showBottomFade,
    invalidateAllTabs,
    retryList,
  };
}
