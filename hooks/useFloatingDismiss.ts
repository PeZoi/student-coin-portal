"use client";

import { useEffect, useRef, type RefObject } from "react";

interface UseFloatingDismissOptions {
  isOpen: boolean;
  onClose: () => void;
  refs: ReadonlyArray<RefObject<HTMLElement | null>>;
  closeOnEscape?: boolean;
  closeOnScroll?: boolean;
  closeOnResizeWidthChange?: boolean;
}

/**
 * Hook dùng chung xử lý đóng dropdown / popover / menu hành động khi:
 * - Chạm / click ra ngoài toàn bộ vùng `refs` (dùng `pointerdown` để tránh lệch sự kiện trên mobile)
 * - Nhấn phím Escape (mặc định bật)
 * - Cuộn trang (mặc định bật; nên tắt với dropdown `position: absolute` gắn theo trigger)
 * - Thay đổi chiều rộng viewport thực sự (xoay màn hình / kéo cửa sổ desktop);
 *   bỏ qua `resize` chỉ đổi chiều cao do bàn phím ảo Android/iOS (như Laban Key) bung/tắt.
 */
export function useFloatingDismiss({
  isOpen,
  onClose,
  refs,
  closeOnEscape = true,
  closeOnScroll = true,
  closeOnResizeWidthChange = true,
}: UseFloatingDismissOptions): void {
  const onCloseRef = useRef(onClose);
  const refsRef = useRef(refs);

  useEffect(() => {
    onCloseRef.current = onClose;
    refsRef.current = refs;
  });

  useEffect(() => {
    if (!isOpen) return;

    const openWidth = window.innerWidth;

    const handlePointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      const isInside = refsRef.current.some((ref) =>
        ref.current?.contains(target)
      );
      if (!isInside) {
        onCloseRef.current();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === "Escape") {
        onCloseRef.current();
      }
    };

    const handleScroll = () => onCloseRef.current();

    const handleResize = () => {
      if (window.innerWidth !== openWidth) {
        onCloseRef.current();
      }
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    if (closeOnEscape) {
      document.addEventListener("keydown", handleKeyDown);
    }
    if (closeOnScroll) {
      window.addEventListener("scroll", handleScroll, true);
    }
    if (closeOnResizeWidthChange) {
      window.addEventListener("resize", handleResize);
    }

    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside);
      if (closeOnEscape) {
        document.removeEventListener("keydown", handleKeyDown);
      }
      if (closeOnScroll) {
        window.removeEventListener("scroll", handleScroll, true);
      }
      if (closeOnResizeWidthChange) {
        window.removeEventListener("resize", handleResize);
      }
    };
  }, [closeOnEscape, closeOnResizeWidthChange, closeOnScroll, isOpen]);
}
