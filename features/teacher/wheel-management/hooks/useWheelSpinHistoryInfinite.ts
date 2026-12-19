"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import useSWRInfinite from "swr/infinite";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { WHEEL_CONSTANTS } from "@/constants/wheel";
import { WheelPrizeType, WheelSpinHistoryPageData } from "../types";
import { wheelService } from "../services/wheelService";

interface UseWheelSpinHistoryOptions {
  enabled?: boolean;
  onRefreshStats?: () => void;
}

type SpinHistoryKey = readonly [
  string,
  number,
  string | null,
  string,
  WheelPrizeType | "all",
];

/**
 * Micro-Hook quản lý tải lịch sử lượt quay may mắn của học sinh theo dạng Infinite Scroll (20 lượt / trang)
 * - Lazy-load chỉ khi Tab Thống kê được mở (enabled = true)
 * - Keyset Pagination bằng cursor để O(log N) trên bảng wheel_spins
 * - Hỗ trợ tìm kiếm theo tên học sinh / nhãn thưởng và lọc theo prizeType
 */
export function useWheelSpinHistoryInfinite(
  options: UseWheelSpinHistoryOptions = {}
) {
  const { enabled = true, onRefreshStats } = options;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [prizeTypeFilter, setPrizeTypeFilter] = useState<WheelPrizeType | "all">(
    "all"
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const pageSize = WHEEL_CONSTANTS.RECENT_WINNERS_LIMIT;

  const getKey = useCallback(
    (
      pageIndex: number,
      previousPageData: WheelSpinHistoryPageData | null
    ): SpinHistoryKey | null => {
      if (!enabled) return null;

      if (
        previousPageData &&
        (!previousPageData.items || previousPageData.items.length === 0)
      ) {
        return null;
      }

      if (
        previousPageData?.pagination &&
        !previousPageData.pagination.has_more
      ) {
        return null;
      }

      const cursor =
        pageIndex === 0
          ? null
          : previousPageData?.pagination?.next_cursor ?? null;

      if (pageIndex > 0 && !cursor) {
        return null;
      }

      return [
        CACHE_KEYS.WHEEL.SPIN_HISTORY(),
        pageIndex + 1,
        cursor,
        debouncedSearch,
        prizeTypeFilter,
      ] as const;
    },
    [enabled, debouncedSearch, prizeTypeFilter]
  );

  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<WheelSpinHistoryPageData>(
      getKey,
      async ([, page, cursor, search, prizeType]: SpinHistoryKey) => {
        return wheelService.getSpinHistory({
          page,
          limit: pageSize,
          cursor,
          search: search || undefined,
          prizeType: prizeType === "all" ? undefined : prizeType,
        });
      },
      {
        revalidateOnFocus: false,
        revalidateFirstPage: false,
      }
    );

  // Hợp nhất và khử trùng lặp (dedup theo id) khi có lượt quay mới xen vào
  const spinHistoryItems = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    const result = [];
    for (const page of data) {
      for (const item of page.items ?? []) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          result.push(item);
        }
      }
    }
    return result;
  }, [data]);

  const totalCount =
    data?.[0]?.pagination?.total ?? spinHistoryItems.length;

  const isInitialLoading = enabled && !data && isLoading;

  const isLoadingMore =
    !isRefreshing &&
    (isInitialLoading ||
      (size > 1 && Boolean(data && typeof data[size - 1] === "undefined")));

  const isEmpty = Boolean(data && data[0]?.items?.length === 0);

  const isReachingEnd =
    isEmpty ||
    Boolean(data && !data[data.length - 1]?.pagination?.has_more) ||
    Boolean(data && (data[data.length - 1]?.items?.length ?? 0) < pageSize);

  // Làm mới gọn 1 request (reset về trang 1 + đồng bộ KPI/Top Frequent)
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await setSize(1);
      await mutate();
      onRefreshStats?.();
    } finally {
      setIsRefreshing(false);
    }
  }, [setSize, mutate, onRefreshStats]);

  // Tự động kích hoạt tải thêm trang tiếp theo khi cuộn tới sentinel element
  useEffect(() => {
    if (!enabled) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (
          entry.isIntersecting &&
          !isReachingEnd &&
          !isLoadingMore &&
          !isInitialLoading &&
          !isRefreshing
        ) {
          void setSize((prev) => prev + 1);
        }
      },
      {
        root: containerRef.current,
        rootMargin: "80px",
        threshold: 0.1,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    enabled,
    isReachingEnd,
    isLoadingMore,
    isInitialLoading,
    isRefreshing,
    setSize,
  ]);

  const loadMore = useCallback(() => {
    void setSize((prev) => prev + 1);
  }, [setSize]);

  return {
    spinHistoryItems,
    totalCount,
    isInitialLoading,
    isLoadingMore,
    isRefreshing,
    isValidating,
    isReachingEnd,
    isEmpty,
    error,
    searchQuery,
    setSearchQuery,
    prizeTypeFilter,
    setPrizeTypeFilter,
    containerRef,
    sentinelRef,
    loadMore,
    handleRefresh,
    mutate,
  };
}
