"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

export const LIGHTBOX_MIN_ZOOM = 1;
export const LIGHTBOX_MAX_ZOOM = 3;
const WHEEL_ZOOM_STEP = 0.2;
const MIN_PINCH_DISTANCE = 10;

interface Point {
  x: number;
  y: number;
}

interface DragOrigin {
  pointerX: number;
  pointerY: number;
  panX: number;
  panY: number;
}

interface PinchOrigin {
  initialDistance: number;
  initialScale: number;
  anchorX: number;
  anchorY: number;
  centerX: number;
  centerY: number;
}

interface UseImageLightboxGesturesParams {
  total: number;
  startIndex: number;
  onClose: () => void;
}

function clampZoom(value: number): number {
  return Math.max(
    LIGHTBOX_MIN_ZOOM,
    Math.min(LIGHTBOX_MAX_ZOOM, Math.round(value * 100) / 100)
  );
}

/**
 * Custom hook xử lý tương tác Lightbox trên cả Desktop (wheel/drag/keyboard)
 * lẫn Mobile & iPad PWA (2-finger pinch-to-zoom quanh tâm ngón tay + 1-finger pan)
 */
export function useImageLightboxGestures({
  total,
  startIndex,
  onClose,
}: UseImageLightboxGesturesParams) {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [zoomScale, setZoomScale] = useState<number>(LIGHTBOX_MIN_ZOOM);
  const [rotation, setRotation] = useState<number>(0);
  const [panOffset, setPanOffset] = useState<Point>({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const zoomScaleRef = useRef<number>(LIGHTBOX_MIN_ZOOM);
  const panOffsetRef = useRef<Point>({ x: 0, y: 0 });
  const activePointersRef = useRef<Map<number, Point>>(new Map());
  const dragOriginRef = useRef<DragOrigin | null>(null);
  const pinchOriginRef = useRef<PinchOrigin | null>(null);
  const didGestureRef = useRef(false);

  const updateZoom = useCallback((next: number) => {
    zoomScaleRef.current = next;
    setZoomScale(next);
  }, []);

  const updatePan = useCallback((next: Point) => {
    panOffsetRef.current = next;
    setPanOffset(next);
  }, []);

  const resetTransform = useCallback(() => {
    activePointersRef.current.clear();
    dragOriginRef.current = null;
    pinchOriginRef.current = null;
    setIsInteracting(false);
    updateZoom(LIGHTBOX_MIN_ZOOM);
    setRotation(0);
    updatePan({ x: 0, y: 0 });
  }, [updatePan, updateZoom]);

  const handleSelectImage = useCallback(
    (idx: number) => {
      resetTransform();
      setCurrentIndex(idx);
    },
    [resetTransform]
  );

  const handlePrev = useCallback(() => {
    handleSelectImage(currentIndex > 0 ? currentIndex - 1 : total - 1);
  }, [currentIndex, handleSelectImage, total]);

  const handleNext = useCallback(() => {
    handleSelectImage(currentIndex < total - 1 ? currentIndex + 1 : 0);
  }, [currentIndex, handleSelectImage, total]);

  const handleToggleZoom = useCallback(() => {
    const prev = zoomScaleRef.current;
    const next =
      prev < 1.5 ? 1.75 : prev < 2.4 ? 2.5 : LIGHTBOX_MIN_ZOOM;
    updateZoom(next);
    if (next <= LIGHTBOX_MIN_ZOOM) {
      updatePan({ x: 0, y: 0 });
    }
  }, [updatePan, updateZoom]);

  const handleRotateLeft = useCallback(() => {
    setRotation((prev) => prev - 90);
  }, []);

  const handleRotateRight = useCallback(() => {
    setRotation((prev) => prev + 90);
  }, []);

  // Zoom bằng con lăn chuột trên Desktop
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const direction = e.deltaY < 0 ? 1 : -1;
      const next = clampZoom(
        zoomScaleRef.current + direction * WHEEL_ZOOM_STEP
      );
      updateZoom(next);
      if (next <= LIGHTBOX_MIN_ZOOM) {
        updatePan({ x: 0, y: 0 });
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [updatePan, updateZoom]);

  // Phím tắt Escape / Mũi tên
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "ArrowLeft" && total > 1) {
        handlePrev();
      } else if (e.key === "ArrowRight" && total > 1) {
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [handleNext, handlePrev, onClose, total]);

  const startPinchFromPointers = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl || activePointersRef.current.size < 2) return;

    const [p1, p2] = Array.from(activePointersRef.current.values());
    const rect = stageEl.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const initialDistance = Math.max(
      MIN_PINCH_DISTANCE,
      Math.hypot(p2.x - p1.x, p2.y - p1.y)
    );
    const currentScale = zoomScaleRef.current;
    const currentPan = panOffsetRef.current;

    pinchOriginRef.current = {
      initialDistance,
      initialScale: currentScale,
      anchorX: (midX - centerX - currentPan.x) / currentScale,
      anchorY: (midY - centerY - currentPan.y) / currentScale,
      centerX,
      centerY,
    };
    dragOriginRef.current = null;
    didGestureRef.current = true;
    setIsInteracting(true);
  }, []);

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest("button")) return;
      e.stopPropagation();

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Bỏ qua nếu thiết bị không hỗ trợ capture multi-touch cho pointer này
      }

      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });

      if (activePointersRef.current.size === 1) {
        didGestureRef.current = false;
        if (zoomScaleRef.current > LIGHTBOX_MIN_ZOOM) {
          setIsInteracting(true);
          dragOriginRef.current = {
            pointerX: e.clientX,
            pointerY: e.clientY,
            panX: panOffsetRef.current.x,
            panY: panOffsetRef.current.y,
          };
        }
      } else if (activePointersRef.current.size === 2) {
        startPinchFromPointers();
      }
    },
    [startPinchFromPointers]
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!activePointersRef.current.has(e.pointerId)) return;

      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });

      if (activePointersRef.current.size >= 2 && pinchOriginRef.current) {
        const [p1, p2] = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        const origin = pinchOriginRef.current;

        const nextScale = clampZoom(
          origin.initialScale * (dist / origin.initialDistance)
        );
        updateZoom(nextScale);

        if (nextScale <= LIGHTBOX_MIN_ZOOM) {
          updatePan({ x: 0, y: 0 });
        } else {
          updatePan({
            x: midX - origin.centerX - origin.anchorX * nextScale,
            y: midY - origin.centerY - origin.anchorY * nextScale,
          });
        }
        return;
      }

      if (
        activePointersRef.current.size === 1 &&
        dragOriginRef.current &&
        zoomScaleRef.current > LIGHTBOX_MIN_ZOOM
      ) {
        const dx = e.clientX - dragOriginRef.current.pointerX;
        const dy = e.clientY - dragOriginRef.current.pointerY;

        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          didGestureRef.current = true;
        }

        updatePan({
          x: dragOriginRef.current.panX + dx,
          y: dragOriginRef.current.panY + dy,
        });
      }
    },
    [updatePan, updateZoom]
  );

  const handleStagePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      activePointersRef.current.delete(e.pointerId);

      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // An toàn khi pointer đã hủy
      }

      if (activePointersRef.current.size >= 2) {
        startPinchFromPointers();
        return;
      }

      pinchOriginRef.current = null;

      if (activePointersRef.current.size === 1) {
        const [remaining] = Array.from(activePointersRef.current.values());
        if (zoomScaleRef.current > LIGHTBOX_MIN_ZOOM) {
          dragOriginRef.current = {
            pointerX: remaining.x,
            pointerY: remaining.y,
            panX: panOffsetRef.current.x,
            panY: panOffsetRef.current.y,
          };
          setIsInteracting(true);
        } else {
          dragOriginRef.current = null;
          setIsInteracting(false);
          updatePan({ x: 0, y: 0 });
        }
        return;
      }

      dragOriginRef.current = null;
      setIsInteracting(false);
      if (zoomScaleRef.current <= 1.02) {
        updateZoom(LIGHTBOX_MIN_ZOOM);
        updatePan({ x: 0, y: 0 });
      }
    },
    [startPinchFromPointers, updatePan, updateZoom]
  );

  const handleImageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation();
      if (didGestureRef.current) {
        didGestureRef.current = false;
        return;
      }
      handleToggleZoom();
    },
    [handleToggleZoom]
  );

  return {
    stageRef,
    currentIndex,
    zoomScale,
    rotation,
    panOffset,
    isInteracting,
    resetTransform,
    handleSelectImage,
    handlePrev,
    handleNext,
    handleToggleZoom,
    handleRotateLeft,
    handleRotateRight,
    handleStagePointerDown,
    handleStagePointerMove,
    handleStagePointerUp,
    handleImageClick,
  };
}
