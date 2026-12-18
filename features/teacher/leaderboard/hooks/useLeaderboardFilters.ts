"use client";

import { useDeferredValue, useState } from "react";
import { LeaderboardBoardId } from "../types";

/**
 * Micro-Hook 1: Quản lý trạng thái bộ lọc UI & Modal (Tháng chọn, Tab bảng, Tìm kiếm deferred, Modal)
 */
export function useLeaderboardFilters(defaultMonthKey: string) {
  const [selectedMonthKey, setSelectedMonthKey] =
    useState<string>(defaultMonthKey);
  const [activeBoard, setActiveBoard] =
    useState<LeaderboardBoardId>("top_coins");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [isFormulaModalOpen, setIsFormulaModalOpen] = useState<boolean>(false);
  const [isCloseModalOpen, setIsCloseModalOpen] = useState<boolean>(false);

  return {
    selectedMonthKey,
    setSelectedMonthKey,
    activeBoard,
    setActiveBoard,
    searchQuery,
    setSearchQuery,
    deferredSearchQuery,
    isFormulaModalOpen,
    setIsFormulaModalOpen,
    isCloseModalOpen,
    setIsCloseModalOpen,
  };
}
