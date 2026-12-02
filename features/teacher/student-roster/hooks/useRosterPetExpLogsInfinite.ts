"use client";

import { useMemo, useEffect, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { CACHE_KEYS } from "@/constants";
import { RosterPetExpLogsPageResponse } from "../types";
import { studentRosterService } from "../services/studentRosterService";

const PAGE_SIZE = 15;

/**
 * Custom Hook tải nhật ký nhận EXP của một thú cưng dạng Infinite Scroll bằng useSWRInfinite
 */
export function useRosterPetExpLogsInfinite(
  studentId: string | undefined,
  studentPetId: string | null
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const getKey = (
    pageIndex: number,
    previousPageData: RosterPetExpLogsPageResponse | null
  ) => {
    if (!studentId || !studentPetId) return null;
    if (previousPageData && !previousPageData.hasMore) {
      return null;
    }
    return [
      CACHE_KEYS.ROSTER.STUDENT_PET_EXP_LOGS(studentId, studentPetId),
      pageIndex + 1,
    ] as const;
  };

  const { data, error, isLoading, isValidating, size, setSize } =
    useSWRInfinite<RosterPetExpLogsPageResponse>(
      getKey,
      async ([, page]: readonly [string, number]) => {
        return studentRosterService.getStudentPetExpLogs(
          studentId!,
          studentPetId!,
          page,
          PAGE_SIZE
        );
      },
      {
        revalidateOnFocus: false,
        revalidateFirstPage: false,
      }
    );

  const logs = useMemo(
    () => (data ? data.flatMap((page) => page.items ?? []) : []),
    [data]
  );

  const totalCount = data?.[0]?.total ?? logs.length;
  const isInitialLoading = !data && isLoading;
  const isLoadingMore =
    isLoading ||
    (size > 0 && data && typeof data[size - 1] === "undefined") ||
    (size > 1 && isValidating);
  const isEmpty = data?.[0]?.items?.length === 0;
  const isReachingEnd =
    isEmpty || (data ? !data[data.length - 1]?.hasMore : false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || isReachingEnd || isLoadingMore) return;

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
  }, [isReachingEnd, isLoadingMore, setSize]);

  return {
    logs,
    totalCount,
    isLoading: isInitialLoading,
    isLoadingMore,
    isReachingEnd,
    error,
    containerRef,
    sentinelRef,
  };
}
