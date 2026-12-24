"use client";

import {
  useState,
  useCallback,
  useEffect,
  useRef,
  PointerEvent,
} from "react";
import { IMAGE_VIEWER_CONFIG } from "../constants";

interface UseImageViewerParams {
  totalPhotos: number;
  enableKeyboardShortcuts?: boolean;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

/**
 * Custom Hook quản lý trạng thái Soi ảnh đa trang (1–10 ảnh):
 * - Cô lập `activePhotoIndex` tại Viewer (0 re-render Context khi lật trang ảnh!)
 * - Phóng to / Thu nhỏ (50% -> 350%) bằng nút, lăn chuột hoặc double-click (100% <-> 200%)
 * - Không gọi `setPanOffset` lồng trong updater của `setZoom` (tuân thủ pure state updater React 19)
 * - Dùng `useRef` + `requestAnimationFrame` + Pointer Events hỗ trợ mượt cả chuột lẫn cảm ứng iPad/Tablet
 * - Hỗ trợ phím tắt: `←`/`→` lật trang ảnh, `R` xoay phải 90°
 */
export function useImageViewer({
  totalPhotos,
  enableKeyboardShortcuts = true,
}: UseImageViewerParams) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM);
  const [rotation, setRotation] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const zoomRef = useRef<number>(IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM);
  const panOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDraggingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const pendingPanRef = useRef<{ x: number; y: number } | null>(null);

  const safePhotoIndex =
    totalPhotos > 0 && activePhotoIndex >= totalPhotos ? 0 : activePhotoIndex;

  const applyZoom = useCallback((nextRaw: number) => {
    const next = Math.max(
      IMAGE_VIEWER_CONFIG.MIN_ZOOM,
      Math.min(IMAGE_VIEWER_CONFIG.MAX_ZOOM, nextRaw)
    );
    zoomRef.current = next;
    setZoom(next);
    if (next <= IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM) {
      panOffsetRef.current = { x: 0, y: 0 };
      setPanOffset({ x: 0, y: 0 });
    }
  }, []);

  const handleResetView = useCallback(() => {
    zoomRef.current = IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM;
    panOffsetRef.current = { x: 0, y: 0 };
    setZoom(IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM);
    setRotation(0);
    setPanOffset({ x: 0, y: 0 });
  }, []);

  const handleSelectPhoto = useCallback(
    (index: number) => {
      if (index >= 0 && index < totalPhotos) {
        setActivePhotoIndex(index);
        handleResetView();
      }
    },
    [totalPhotos, handleResetView]
  );

  const handlePrevPhoto = useCallback(() => {
    if (safePhotoIndex > 0) {
      handleSelectPhoto(safePhotoIndex - 1);
    }
  }, [safePhotoIndex, handleSelectPhoto]);

  const handleNextPhoto = useCallback(() => {
    if (safePhotoIndex < totalPhotos - 1) {
      handleSelectPhoto(safePhotoIndex + 1);
    }
  }, [safePhotoIndex, totalPhotos, handleSelectPhoto]);

  const handleZoomIn = useCallback(() => {
    applyZoom(zoomRef.current + IMAGE_VIEWER_CONFIG.BUTTON_ZOOM_STEP);
  }, [applyZoom]);

  const handleZoomOut = useCallback(() => {
    applyZoom(zoomRef.current - IMAGE_VIEWER_CONFIG.BUTTON_ZOOM_STEP);
  }, [applyZoom]);

  const handleDoubleClickZoom = useCallback(() => {
    if (zoomRef.current > IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM) {
      applyZoom(IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM);
    } else {
      applyZoom(IMAGE_VIEWER_CONFIG.DOUBLE_CLICK_ZOOM);
    }
  }, [applyZoom]);

  const handleRotateLeft = useCallback(() => {
    setRotation((prev) => (prev - 90 + 360) % 360);
  }, []);

  const handleRotateRight = useCallback(() => {
    setRotation((prev) => (prev + 90) % 360);
  }, []);

  // Zoom bằng con lăn chuột trực tiếp trên vùng soi ảnh (chặn scroll trang)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const direction = e.deltaY < 0 ? 1 : -1;
      applyZoom(
        zoomRef.current + direction * IMAGE_VIEWER_CONFIG.WHEEL_ZOOM_STEP
      );
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [applyZoom]);

  // Phím tắt tiện dụng cho giáo viên: ← / → lật trang ảnh, R xoay phải 90°
  useEffect(() => {
    if (!enableKeyboardShortcuts || totalPhotos === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableElement(e.target)) return;

      if (e.key === "ArrowLeft" && totalPhotos > 1) {
        e.preventDefault();
        handlePrevPhoto();
      } else if (e.key === "ArrowRight" && totalPhotos > 1) {
        e.preventDefault();
        handleNextPhoto();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        handleRotateRight();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    enableKeyboardShortcuts,
    totalPhotos,
    handlePrevPhoto,
    handleNextPhoto,
    handleRotateRight,
  ]);

  // Dọn dẹp rAF khi unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  const handlePointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (zoomRef.current <= IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM) {
        if (totalPhotos > 1 && e.pointerType !== "mouse") {
          swipeStartRef.current = { x: e.clientX, y: e.clientY };
        }
        return;
      }
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.currentTarget.setPointerCapture(e.pointerId);
      isDraggingRef.current = true;
      setIsDragging(true);
      dragStartRef.current = {
        x: e.clientX - panOffsetRef.current.x,
        y: e.clientY - panOffsetRef.current.y,
      };
    },
    [totalPhotos]
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!isDraggingRef.current) return;
      pendingPanRef.current = {
        x: e.clientX - dragStartRef.current.x,
        y: e.clientY - dragStartRef.current.y,
      };

      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(() => {
          rafIdRef.current = null;
          if (pendingPanRef.current) {
            panOffsetRef.current = pendingPanRef.current;
            setPanOffset(pendingPanRef.current);
          }
        });
      }
    },
    []
  );

  const handlePointerUp = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (swipeStartRef.current) {
        const dx = e.clientX - swipeStartRef.current.x;
        const dy = e.clientY - swipeStartRef.current.y;
        swipeStartRef.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          if (dx < 0) {
            handleNextPhoto();
          } else {
            handlePrevPhoto();
          }
        }
      }
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    },
    [handleNextPhoto, handlePrevPhoto]
  );

  return {
    stageRef,
    activePhotoIndex: safePhotoIndex,
    zoom,
    minZoom: IMAGE_VIEWER_CONFIG.MIN_ZOOM,
    maxZoom: IMAGE_VIEWER_CONFIG.MAX_ZOOM,
    rotation,
    isDragging,
    panOffset,
    hasPrevPhoto: safePhotoIndex > 0,
    hasNextPhoto: safePhotoIndex < totalPhotos - 1,
    handleSelectPhoto,
    handlePrevPhoto,
    handleNextPhoto,
    handleZoomIn,
    handleZoomOut,
    handleDoubleClickZoom,
    handleRotateLeft,
    handleRotateRight,
    handleResetView,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
