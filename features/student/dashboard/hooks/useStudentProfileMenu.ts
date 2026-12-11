"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Micro-Hook quản lý Dropdown Avatar/Tên Học sinh & 2 Modal (Đổi mã PIN, Nhật ký xu)
 */
export function useStudentProfileMenu() {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isChangePinOpen, setIsChangePinOpen] = useState(false);
  const [isCoinHistoryOpen, setIsCoinHistoryOpen] = useState(false);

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

  const openMenu = useCallback(() => setIsMenuOpen(true), []);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  const toggleMenu = useCallback(() => setIsMenuOpen((p) => !p), []);

  const openChangePinModal = useCallback(() => {
    setIsMenuOpen(false);
    setIsChangePinOpen(true);
  }, []);

  const closeChangePinModal = useCallback(() => {
    setIsChangePinOpen(false);
  }, []);

  const openCoinHistoryModal = useCallback(() => {
    setIsMenuOpen(false);
    setIsCoinHistoryOpen(true);
  }, []);

  const closeCoinHistoryModal = useCallback(() => {
    setIsCoinHistoryOpen(false);
  }, []);

  return {
    menuRef,
    isMenuOpen,
    openMenu,
    closeMenu,
    toggleMenu,
    isChangePinOpen,
    openChangePinModal,
    closeChangePinModal,
    isCoinHistoryOpen,
    openCoinHistoryModal,
    closeCoinHistoryModal,
  };
}
