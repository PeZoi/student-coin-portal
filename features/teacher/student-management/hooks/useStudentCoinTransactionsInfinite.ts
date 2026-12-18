"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { CACHE_KEYS } from "@/constants/cacheKeys";
import { StudentCoinTransactionsData } from "../types";
import { teacherStudentService } from "../services/studentService";

/** Số lượng giao dịch trên mỗi trang khi cuộn vô tận */
export const COIN_TRANSACTIONS_PAGE_SIZE = 15;

/**
 * Custom Hook quản lý tải lịch sử giao dịch xu Heo Đất dạng Infinite Scroll
 */
export function useStudentCoinTransactionsInfinite(studentId?: string | null) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const getKey = useCallback(
    (
      pageIndex: number,
      previousPageData: StudentCoinTransactionsData | null
    ) => {
      if (!studentId) return null;

      if (
        previousPageData &&
        (!previousPageData.transactions ||
          previousPageData.transactions.length === 0)
      ) {
        return null;
      }

      if (
        previousPageData?.pagination &&
        !previousPageData.pagination.has_more
      ) {
        return null;
      }

      return [
        CACHE_KEYS.STUDENTS.TRANSACTIONS(studentId),
        pageIndex + 1,
      ] as const;
    },
    [studentId]
  );

  const { data, error, isLoading, isValidating, size, setSize, mutate } =
    useSWRInfinite<StudentCoinTransactionsData>(
      getKey,
      async ([, page]: readonly [string, number]) =>
        teacherStudentService.getCoinTransactions(
          studentId!,
          page,
          COIN_TRANSACTIONS_PAGE_SIZE
        ),
      {
        revalidateOnFocus: false,
        revalidateFirstPage: false,
      }
    );

  const transactions = useMemo(
    () => (data ? data.flatMap((page) => page.transactions ?? []) : []),
    [data]
  );

  const totalCount = data?.[0]?.pagination?.total ?? transactions.length;
  const isInitialLoading = !data && isLoading;
  const isLoadingMore =
    isLoading ||
    (size > 0 && data && typeof data[size - 1] === "undefined") ||
    (size > 1 && isValidating);
  const isEmpty = data?.[0]?.transactions?.length === 0;
  const isReachingEnd =
    isEmpty ||
    (data && !data[data.length - 1]?.pagination?.has_more) ||
    (data &&
      (data[data.length - 1]?.transactions?.length ?? 0) <
        COIN_TRANSACTIONS_PAGE_SIZE);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (
          entry.isIntersecting &&
          !isReachingEnd &&
          !isLoadingMore &&
          !isInitialLoading
        ) {
          setSize((prev) => prev + 1);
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
  }, [isReachingEnd, isLoadingMore, isInitialLoading, setSize]);

  return {
    transactions,
    totalCount,
    isInitialLoading,
    isLoadingMore,
    isReachingEnd,
    error,
    containerRef,
    sentinelRef,
    mutate,
  };
}
