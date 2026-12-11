"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Micro-Hook quản lý Dropdown tài khoản & Modal Đổi mật khẩu trên TeacherHeader
 */
export function useTeacherAccountMenu() {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  const openMenu = useCallback(() => {
    setIsMenuOpen(true);
  }, []);

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  const openChangePasswordModal = useCallback(() => {
    setIsMenuOpen(false);
    setIsChangePasswordOpen(true);
  }, []);

  const closeChangePasswordModal = useCallback(() => {
    setIsChangePasswordOpen(false);
  }, []);

  return {
    menuRef,
    isMenuOpen,
    openMenu,
    toggleMenu,
    closeMenu,
    isChangePasswordOpen,
    openChangePasswordModal,
    closeChangePasswordModal,
  };
}
