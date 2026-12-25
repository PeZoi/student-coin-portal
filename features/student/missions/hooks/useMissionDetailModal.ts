"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { StudentMissionListItem } from "../types";

export interface UseMissionDetailModalProps {
  isExiting: boolean;
  isSubmitting?: boolean;
  onRequestClose: () => void;
}

/**
 * Custom hook quản lý vòng đời hiển thị (render, enter, exit) của Bottom Sheet.
 * Sử dụng pattern chuẩn của React để điều chỉnh state khi props thay đổi trong render pass,
 * loại bỏ hoàn toàn các lỗi setState trong effect và ref access trong render.
 */
export function useMissionDetailSheetLifecycle(
  isOpen: boolean,
  missionId: string | null,
  missionPreview: StudentMissionListItem | null,
  onClose: () => void
) {
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [activeMissionId, setActiveMissionId] = useState<string | null>(
    missionId
  );
  const [activePreview, setActivePreview] =
    useState<StudentMissionListItem | null>(missionPreview);
  const [isExiting, setIsExiting] = useState(false);

  // Điều chỉnh state khi prop isOpen thay đổi trong render pass (React standard pattern)
  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen);
    if (!isOpen) {
      setIsExiting(true);
    } else {
      setIsExiting(false);
    }
  }

  // Cập nhật nhiệm vụ hiển thị khi có mission mới
  if (isOpen && missionId && activeMissionId !== missionId) {
    setActiveMissionId(missionId);
    setActivePreview(missionPreview);
    setIsExiting(false);
  } else if (
    isOpen &&
    missionPreview &&
    activeMissionId === missionPreview.id &&
    activePreview?.id !== missionPreview.id
  ) {
    setActivePreview(missionPreview);
  }

  // Hẹn giờ kết thúc exit animation khi isOpen chuyển thành false từ bên ngoài (ví dụ popstate)
  useEffect(() => {
    if (!isExiting) return;

    const timer = setTimeout(() => {
      setIsExiting(false);
      setActiveMissionId(null);
      setActivePreview(null);
    }, 260);

    return () => clearTimeout(timer);
  }, [isExiting]);

  // Đóng chủ động từ bên trong modal (bấm X, backdrop, hoặc vuốt xuống)
  const handleRequestClose = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      setIsExiting(false);
      setActiveMissionId(null);
      setActivePreview(null);
      onClose();
    }, 260);
  }, [onClose]);

  const shouldRender = (isOpen && Boolean(activeMissionId)) || isExiting;

  return {
    activeMissionId,
    activePreview,
    shouldRender,
    isExiting,
    handleRequestClose,
  };
}

/**
 * Custom hook quản lý toàn bộ tương tác cử chỉ của Bottom Sheet:
 * - Kéo vuốt xuống đóng (Drag to dismiss) trực tiếp trên GPU DOM layer qua requestAnimationFrame (60/120 FPS).
 * - Khóa cuộn trang (body scroll lock).
 * - Phím Escape để đóng.
 */
export function useMissionDetailModal({
  isExiting,
  isSubmitting = false,
  onRequestClose,
}: UseMissionDetailModalProps) {
  // Drag-to-dismiss refs (Tối ưu GPU - zero re-render khi đang vuốt ngón tay)
  const dragStartYRef = useRef<number | null>(null);
  const currentDeltaYRef = useRef(0);
  const isDraggingRef = useRef(false);
  const rafDragIdRef = useRef<number | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Khóa cuộn trang (body scroll lock) khi Bottom Sheet đang mở
  useBodyScrollLock(!isExiting);

  // Hỗ trợ phím Escape để đóng modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onRequestClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onRequestClose]);

  // ========================================================
  // XỬ LÝ KÉO VUỐT XUỐNG ĐỂ ĐÓNG (DRAG TO DISMISS - 60/120 FPS)
  // ========================================================
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      isSubmitting ||
      isExiting ||
      target.closest("button") ||
      target.closest("input") ||
      target.closest("[data-prevent-drag='true']")
    ) {
      return;
    }

    const isAtTop = (scrollContainerRef.current?.scrollTop || 0) <= 0;
    const isDragHandleArea = Boolean(target.closest("[data-drag-handle='true']"));

    if (isDragHandleArea || isAtTop) {
      dragStartYRef.current = e.clientY;
      currentDeltaYRef.current = 0;
      isDraggingRef.current = true;
      if (sheetRef.current) {
        sheetRef.current.style.animation = "none";
        sheetRef.current.style.transition = "none";
      }
      if (backdropRef.current) {
        backdropRef.current.style.animation = "none";
        backdropRef.current.style.transition = "none";
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || dragStartYRef.current === null) return;
    const deltaY = Math.max(0, e.clientY - dragStartYRef.current);
    currentDeltaYRef.current = deltaY;

    if (deltaY > 0) {
      if (rafDragIdRef.current) {
        cancelAnimationFrame(rafDragIdRef.current);
      }
      rafDragIdRef.current = requestAnimationFrame(() => {
        if (sheetRef.current) {
          sheetRef.current.style.transform = `translate3d(0, ${deltaY}px, 0)`;
        }
        if (backdropRef.current) {
          const opacity = Math.max(0.15, 1 - deltaY / 350);
          backdropRef.current.style.opacity = `${opacity}`;
        }
      });
    } else {
      if (sheetRef.current) {
        sheetRef.current.style.transform = "translate3d(0, 0, 0)";
      }
    }
  };

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    dragStartYRef.current = null;
    const deltaY = currentDeltaYRef.current;
    currentDeltaYRef.current = 0;

    if (rafDragIdRef.current) {
      cancelAnimationFrame(rafDragIdRef.current);
    }

    if (deltaY > 80) {
      // Vuốt quá 80px: trượt mượt mà từ vị trí hiện tại xuống đáy và đóng modal
      if (sheetRef.current) {
        sheetRef.current.style.transition = "transform 250ms cubic-bezier(0.32, 0, 0.67, 0)";
        sheetRef.current.style.transform = "translate3d(0, 100%, 0)";
      }
      if (backdropRef.current) {
        backdropRef.current.style.transition = "opacity 250ms ease-out";
        backdropRef.current.style.opacity = "0";
      }
      onRequestClose();
    } else {
      // Vuốt chưa đủ: nảy trở lại vị trí ban đầu êm ái
      if (sheetRef.current) {
        sheetRef.current.style.transition = "transform 260ms cubic-bezier(0.16, 1, 0.3, 1)";
        sheetRef.current.style.transform = "translate3d(0, 0, 0)";
      }
      if (backdropRef.current) {
        backdropRef.current.style.transition = "opacity 260ms ease-out";
        backdropRef.current.style.opacity = "1";
      }
    }
  };

  return {
    scrollContainerRef,
    sheetRef,
    backdropRef,
    fileInputRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
