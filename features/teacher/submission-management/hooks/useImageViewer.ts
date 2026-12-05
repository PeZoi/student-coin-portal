"use client";

import { useState, useCallback, useEffect, useRef, MouseEvent } from "react";

interface UseImageViewerParams {
  totalPhotos: number;
  activePhotoIndex: number;
  setActivePhotoIndex: (idx: number) => void;
}

const MIN_ZOOM = 50;
const MAX_ZOOM = 350;
const BUTTON_ZOOM_STEP = 25;
const WHEEL_ZOOM_STEP = 15;

/**
 * Custom Hook quản lý trạng thái Soi ảnh đa trang (1–10 ảnh):
 * - Phóng to / Thu nhỏ (50% -> 350%) bằng nút hoặc lăn chuột (wheel)
 * - Xoay ảnh 90° Trái / Phải
 * - Kéo rê ảnh (Drag-to-Pan) khi đang phóng to hoặc đã xoay
 * - Chuyển trang ảnh
 */
export function useImageViewer({
  totalPhotos,
  activePhotoIndex,
  setActivePhotoIndex,
}: UseImageViewerParams) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  // Zoom bằng con lăn chuột trực tiếp trên vùng soi ảnh (chặn scroll trang/vùng chứa)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const direction = e.deltaY < 0 ? 1 : -1;
      setZoom((prev) => {
        const next = Math.max(
          MIN_ZOOM,
          Math.min(MAX_ZOOM, prev + direction * WHEEL_ZOOM_STEP)
        );
        if (next <= 100) {
          setPanOffset({ x: 0, y: 0 });
        }
        return next;
      });
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  const handleResetView = useCallback(() => {
    setZoom(100);
    setRotation(0);
    setPanOffset({ x: 0, y: 0 });
  }, []);

  const handleSelectPhoto = useCallback(
    (index: number) => {
      if (index >= 0 && index < totalPhotos) {
        setActivePhotoIndex(index);
        setZoom(100);
        setRotation(0);
        setPanOffset({ x: 0, y: 0 });
      }
    },
    [totalPhotos, setActivePhotoIndex]
  );

  const handlePrevPhoto = useCallback(() => {
    if (activePhotoIndex > 0) {
      handleSelectPhoto(activePhotoIndex - 1);
    }
  }, [activePhotoIndex, handleSelectPhoto]);

  const handleNextPhoto = useCallback(() => {
    if (activePhotoIndex < totalPhotos - 1) {
      handleSelectPhoto(activePhotoIndex + 1);
    }
  }, [activePhotoIndex, totalPhotos, handleSelectPhoto]);

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => Math.min(MAX_ZOOM, prev + BUTTON_ZOOM_STEP));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => {
      const next = Math.max(MIN_ZOOM, prev - BUTTON_ZOOM_STEP);
      if (next <= 100) {
        setPanOffset({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  const handleRotateLeft = useCallback(() => {
    setRotation((prev) => (prev - 90 + 360) % 360);
  }, []);

  const handleRotateRight = useCallback(() => {
    setRotation((prev) => (prev + 90) % 360);
  }, []);

  const handleMouseDown = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (zoom <= 100) return;
      setIsDragging(true);
      setDragStart({
        x: e.clientX - panOffset.x,
        y: e.clientY - panOffset.y,
      });
    },
    [zoom, panOffset]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      setPanOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    },
    [isDragging, dragStart]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
  }, []);

  return {
    stageRef,
    zoom,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    rotation,
    isFullscreen,
    isDragging,
    panOffset,
    hasPrevPhoto: activePhotoIndex > 0,
    hasNextPhoto: activePhotoIndex < totalPhotos - 1,
    handleSelectPhoto,
    handlePrevPhoto,
    handleNextPhoto,
    handleZoomIn,
    handleZoomOut,
    handleRotateLeft,
    handleRotateRight,
    handleResetView,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    toggleFullscreen,
  };
}
