"use client";

import { useEffect, useMemo, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { CACHE_KEYS } from "@/constants";
import {
  StudentCoinHistoryPageData,
  studentCoinHistoryService,
} from "../services/studentCoinHistoryService";

const PAGE_LIMIT = 15;

/**
 * Micro-Hook tải Nhật ký giao dịch xu Heo Đất của học sinh dạng Infinite Scroll
 */
export function useStudentCoinHistoryInfinite(enabled: boolean) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const getKey = (
    pageIndex: number,
    previousPageData: StudentCoinHistoryPageData | null
  ) => {
    if (!enabled) return null;
    if (previousPageData && !previousPageData.pagination.has_more) {
      return null;
    }
    return [CACHE_KEYS.COIN_TRANSACTIONS.STUDENT_HISTORY, pageIndex + 1] as const;
  };

  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<StudentCoinHistoryPageData>(
      getKey,
      async ([, page]: readonly [string, number]) =>
        studentCoinHistoryService.getHistoryPage(page, PAGE_LIMIT),
      {
        revalidateOnFocus: false,
        revalidateFirstPage: true,
      }
    );

  const transactions = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    const list = [];
    for (const page of data) {
      for (const tx of page.transactions ?? []) {
        if (!seen.has(tx.id)) {
          seen.add(tx.id);
          list.push(tx);
        }
      }
    }
    return list;
  }, [data]);

  const firstPage = data?.[0];
  const currentCoins = firstPage?.current_coins ?? 0;
  const totalEarnedCoins = firstPage?.total_earned_coins ?? 0;
  const totalCount = firstPage?.pagination.total ?? 0;
  const lastPage = data?.[data.length - 1];
  const hasMore = Boolean(lastPage?.pagination.has_more);
  const isInitialLoading = enabled && !data && isLoading;
  const isLoadingMore =
    enabled &&
    (isLoading ||
      (size > 0 && data && typeof data[size - 1] === "undefined") ||
      (size > 1 && isValidating));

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
        root: containerRef.current,
        rootMargin: "100px",
        threshold: 0.1,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [enabled, hasMore, isLoadingMore, setSize]);

  return {
    currentCoins,
    totalEarnedCoins,
    totalCount,
    transactions,
    hasMore,
    isInitialLoading,
    isLoadingMore,
    isError: Boolean(error),
    containerRef,
    sentinelRef,
    mutate,
  };
}
