"use client";

import { useCallback, useState } from "react";
import useSWR from "swr";
import { CACHE_KEYS } from "@/constants";
import { usePetManagementContext } from "../contexts/PetManagementContext";
import { petManagementService } from "../services/petManagementService";
import { PetPurchaseItemType } from "../types";

export function usePetPurchaseHistory() {
  const { initialData } = usePetManagementContext();

  const [historySearch, setHistorySearch] = useState("");
  const [historyTypeFilter, setHistoryTypeFilter] = useState<
    "all" | PetPurchaseItemType
  >("all");
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  const isDefaultFirstPage =
    historyPage === 1 &&
    historyPageSize === 10 &&
    historyTypeFilter === "all" &&
    historySearch.trim() === "";

  const { data, isLoading } = useSWR(
    CACHE_KEYS.PETS.TEACHER_ORDERS({
      page: historyPage,
      pageSize: historyPageSize,
      itemType: historyTypeFilter,
      search: historySearch.trim(),
    }),
    () =>
      petManagementService.getOrders({
        page: historyPage,
        pageSize: historyPageSize,
        itemType: historyTypeFilter,
        search: historySearch.trim(),
      }),
    {
      fallbackData: isDefaultFirstPage ? initialData.initialOrders : undefined,
      revalidateOnMount: !isDefaultFirstPage,
      revalidateIfStale: !isDefaultFirstPage,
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

  const handlePageSizeChange = useCallback((size: number) => {
    setHistoryPageSize(size);
    setHistoryPage(1);
  }, []);

  return {
    paginatedHistory: data?.items ?? [],
    totalItems: data?.totalItems ?? 0,
    totalHistoryPages: data?.totalPages ?? 1,
    historyPage,
    setHistoryPage,
    historyPageSize,
    setHistoryPageSize: handlePageSizeChange,
    historySearch,
    setHistorySearch: handleSearchChange,
    historyTypeFilter,
    setHistoryTypeFilter: handleTypeFilterChange,
    isLoadingHistory: isLoading,
  };
}
