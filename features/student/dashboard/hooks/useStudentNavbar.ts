"use client";

import { useCallback, useEffect, useState } from "react";
import useSWR from "swr";
import { AppRoutes, CACHE_KEYS } from "@/constants";
import { useUserStore } from "@/stores/useUserStore";
import { ApiResponse } from "@/types/api";

interface UnreadCountPayload {
  unreadCount: number;
}

async function fetchStudentUnreadNotifications(): Promise<number> {
  const res = await fetch(AppRoutes.API.STUDENT.NOTIFICATIONS_UNREAD_COUNT, {
    cache: "no-store",
  });
  if (!res.ok) return 0;
  const json = (await res.json()) as ApiResponse<UnreadCountPayload>;
  if (!json.success || !json.data) return 0;
  return Number(json.data.unreadCount) || 0;
}

/**
 * Custom Hook quản lý state Navbar học sinh:
 * - Đếm số lượng thông báo chưa đọc theo thời gian thực qua SWR
 * - Đóng/mở menu điều hướng trên thiết bị di động (Mobile Drawer)
 */
export function useStudentNavbar() {
  const { student, isLoading, logout } = useUserStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const { data: unreadCount = 0 } = useSWR(
    student?.id ? CACHE_KEYS.NOTIFICATIONS.STUDENT_UNREAD_COUNT : null,
    fetchStudentUnreadNotifications,
    {
      revalidateOnFocus: true,
      dedupingInterval: 15000,
    }
  );

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((prev) => !prev);
  }, []);

  // Đóng menu mobile khi nhấn phím Escape
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  const unreadBadgeText =
    unreadCount > 99 ? "99+" : unreadCount > 0 ? String(unreadCount) : null;

  return {
    student,
    isLoading,
    logout,
    unreadCount,
    unreadBadgeText,
    isMobileMenuOpen,
    closeMobileMenu,
    toggleMobileMenu,
  };
}
