"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  TeacherNotificationCategoryFilter,
  TeacherNotificationTab,
} from "../types";

/**
 * Micro-Hook 4: Quản lý Tab, Bộ lọc danh mục và Tìm kiếm (debounce 300ms) cho trang Thông báo Giáo viên
 */
export function useTeacherNotificationsFilters() {
  const [activeTab, setActiveTab] = useState<TeacherNotificationTab>("all");
  const [categoryFilter, setCategoryFilter] =
    useState<TeacherNotificationCategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setDebouncedSearch(value.trim());
    }, 300);
  }, []);

  const hasActiveFilter =
    activeTab !== "all" ||
    categoryFilter !== "all" ||
    searchQuery.trim().length > 0;

  const handleResetFilters = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setActiveTab("all");
    setCategoryFilter("all");
    setSearchQuery("");
    setDebouncedSearch("");
  }, []);

  return {
    activeTab,
    setActiveTab,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    debouncedSearch,
    handleSearchChange,
    hasActiveFilter,
    handleResetFilters,
  };
}
