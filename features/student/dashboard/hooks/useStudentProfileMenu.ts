"use client";

import { useCallback, useRef, useState } from "react";
import { useFloatingDismiss } from "@/hooks/useFloatingDismiss";

/**
 * Micro-Hook quản lý Dropdown Avatar/Tên Học sinh & 2 Modal (Đổi mã PIN, Nhật ký xu)
 */
export function useStudentProfileMenu() {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isChangePinOpen, setIsChangePinOpen] = useState(false);
  const [isCoinHistoryOpen, setIsCoinHistoryOpen] = useState(false);

  const openMenu = useCallback(() => setIsMenuOpen(true), []);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  const toggleMenu = useCallback(() => setIsMenuOpen((p) => !p), []);

  useFloatingDismiss({
    isOpen: isMenuOpen,
    onClose: closeMenu,
    refs: [menuRef],
    closeOnScroll: false,
    closeOnResizeWidthChange: false,
  });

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
