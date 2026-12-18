"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { TeacherSelectOption } from "@/components/ui/TeacherSelect";
import { CACHE_KEYS } from "@/constants";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { petManagementService } from "../services/petManagementService";
import { PetPurchaseItemType } from "../types";

const SEARCH_DEBOUNCE_MS = 350;

export function usePetPurchaseHistory() {
  const { initialData } = usePetManagementContext();

  const [historySearch, setHistorySearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [historyTypeFilter, setHistoryTypeFilter] = useState<
    "all" | PetPurchaseItemType
  >("all");
  const [historyClassFilter, setHistoryClassFilter] = useState("all");
  const [historyPage, setHistoryPage] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE
  );
  const [historyPageSize, setHistoryPageSize] = useState<number>(
    TABLE_PAGINATION_DEFAULTS.PAGE_SIZE
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(historySearch.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [historySearch]);

  const classOptions = useMemo<TeacherSelectOption[]>(
    () => [
      { label: "Tất cả lớp", value: "all" },
      ...(initialData.classes ?? []).map((c) => ({
        label: c.className,
        value: c.id,
      })),
    ],
    [initialData.classes]
  );

  const { data, isLoading, isValidating } = useSWR(
    CACHE_KEYS.PETS.TEACHER_ORDERS({
      page: historyPage,
      pageSize: historyPageSize,
      itemType: historyTypeFilter,
      classId: historyClassFilter,
      search: debouncedSearch,
    }),
    () =>
      petManagementService.getOrders({
        page: historyPage,
        pageSize: historyPageSize,
        itemType: historyTypeFilter,
        classId: historyClassFilter,
        search: debouncedSearch,
      }),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );

  const handleSearchChange = useCallback((val: string) => {
    setHistorySearch(val);
    setHistoryPage(1);
  }, []);

  const handleTypeFilterChange = useCallback(
    (val: "all" | PetPurchaseItemType) => {
      setHistoryTypeFilter(val);
      setHistoryPage(1);
    },
    []
  );

  const handleClassFilterChange = useCallback((val: string) => {
    setHistoryClassFilter(val);
    setHistoryPage(1);
  }, []);

  const handlePageSizeChange = useCallback((size: number) => {
    setHistoryPageSize(size);
    setHistoryPage(1);
  }, []);

  return {
    paginatedHistory: data?.items ?? [],
    totalItems: data?.totalItems ?? 0,
    totalCoinsSpent: data?.totalCoinsSpent ?? 0,
    totalHistoryPages: data?.totalPages ?? 1,
    historyPage,
    setHistoryPage,
    historyPageSize,
    setHistoryPageSize: handlePageSizeChange,
    historySearch,
    setHistorySearch: handleSearchChange,
    historyTypeFilter,
    setHistoryTypeFilter: handleTypeFilterChange,
    historyClassFilter,
    setHistoryClassFilter: handleClassFilterChange,
    classOptions,
    isLoadingHistory: isLoading,
    isFetchingHistory: isValidating,
  };
}
