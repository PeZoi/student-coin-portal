"use client";

import Image from "next/image";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ImageLightboxItem {
  src: string;
  alt?: string;
}

interface ImageLightboxProps {
  images: ImageLightboxItem[];
  initialIndex: number | null;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const WHEEL_ZOOM_STEP = 0.2;

/**
 * Lightbox xem ảnh phóng to dùng chung toàn hệ thống (0 thư viện ngoài, tải tức thì)
 * - Zoom bằng con lăn chuột (100% -> 300%) hoặc click, không hiện thanh cuộn
 * - Giữ chuột / chạm tay kéo di chuyển góc nhìn (Drag-to-Pan)
 * - Xoay ảnh 90° trái/phải và đặt lại góc nhìn
 * - Chuyển ảnh Trái/Phải + dải thumbnail + phím Escape để đóng
 */
export function ImageLightbox({
  images,
  initialIndex,
  onClose,
}: ImageLightboxProps) {
  if (initialIndex === null || images.length === 0) {
    return null;
  }

  const safeIndex = Math.max(0, Math.min(initialIndex, images.length - 1));

  return (
    <ImageLightboxPortal
      key={`${safeIndex}-${images.length}`}
      images={images}
      startIndex={safeIndex}
      onClose={onClose}
    />
  );
}

function ImageLightboxPortal({
  images,
  startIndex,
  onClose,
}: {
  images: ImageLightboxItem[];
  startIndex: number;
  onClose: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [zoomScale, setZoomScale] = useState<number>(MIN_ZOOM);
  const [rotation, setRotation] = useState<number>(0);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const didDragRef = useRef(false);

  const total = images.length;
  const current = images[currentIndex] ?? images[0];
  const isModified = zoomScale !== MIN_ZOOM || rotation !== 0;

  const resetTransform = useCallback(() => {
    setZoomScale(MIN_ZOOM);
    setRotation(0);
    setPanOffset({ x: 0, y: 0 });
  }, []);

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
    setZoomScale((prev) => {
      const next = prev < 1.5 ? 1.75 : prev < 2.4 ? 2.5 : MIN_ZOOM;
      if (next <= MIN_ZOOM) {
        setPanOffset({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  const handleRotateLeft = useCallback(() => {
    setRotation((prev) => prev - 90);
  }, []);

  const handleRotateRight = useCallback(() => {
    setRotation((prev) => prev + 90);
  }, []);

  // Zoom bằng con lăn chuột (không gây scroll trang/vùng chứa)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const direction = e.deltaY < 0 ? 1 : -1;
      setZoomScale((prev) => {
        const next = Math.max(
          MIN_ZOOM,
          Math.min(
            MAX_ZOOM,
            Math.round((prev + direction * WHEEL_ZOOM_STEP) * 100) / 100
          )
        );
        if (next <= MIN_ZOOM) {
          setPanOffset({ x: 0, y: 0 });
        }
        return next;
      });
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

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

  // Kéo giữ chuột / chạm tay di chuyển góc nhìn (Drag-to-Pan)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoomScale <= MIN_ZOOM) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    didDragRef.current = false;
    setIsDragging(true);
    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      panX: panOffset.x,
      panY: panOffset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current) return;
    const dx = e.clientX - dragOriginRef.current.pointerX;
    const dy = e.clientY - dragOriginRef.current.pointerY;

    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didDragRef.current = true;
    }

    setPanOffset({
      x: dragOriginRef.current.panX + dx,
      y: dragOriginRef.current.panY + dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    dragOriginRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    handleToggleZoom();
  };

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh phóng to"
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-slate-950/92 backdrop-blur-xs flex flex-col justify-between p-3 sm:p-5 select-none animate-in fade-in duration-150 overflow-hidden"
    >
      {/* 1. Thanh công cụ trên cùng */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-wrap items-center justify-between gap-2 text-white z-20 shrink-0"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold tabular-nums">
          <span>
            Ảnh {currentIndex + 1} / {total}
          </span>
          {current.alt && (
            <span className="hidden sm:inline text-white/70 truncate max-w-[240px]">
              · {current.alt}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleRotateLeft}
            title="Xoay trái 90°"
            aria-label="Xoay ảnh sang trái"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleRotateRight}
            title="Xoay phải 90°"
            aria-label="Xoay ảnh sang phải"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleZoom}
            title="Click hoặc lăn chuột để phóng to/thu nhỏ"
            aria-label={zoomScale > 1 ? "Thu nhỏ ảnh" : "Phóng to ảnh"}
            className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
          >
            {zoomScale > 1 ? (
              <ZoomOut className="w-4 h-4" />
            ) : (
              <ZoomIn className="w-4 h-4" />
            )}
            <span>{Math.round(zoomScale * 100)}%</span>
          </button>

          {isModified && (
            <button
              type="button"
              onClick={resetTransform}
              title="Đặt lại góc nhìn"
              aria-label="Đặt lại góc nhìn"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng xem ảnh"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-rose-600 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 2. Vùng hiển thị ảnh chính (Không scrollbar, hỗ trợ lăn chuột zoom & giữ chuột kéo pan) */}
      <div
        ref={stageRef}
        className="relative flex-1 min-h-0 flex items-center justify-center my-2 overflow-hidden touch-none"
      >
        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            aria-label="Ảnh trước"
            className="absolute left-1 sm:left-3 z-20 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onClick={handleImageClick}
          style={{
            transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomScale}) rotate(${rotation}deg)`,
          }}
          className={cn(
            "flex items-center justify-center origin-center will-change-transform",
            isDragging
              ? "cursor-grabbing transition-none"
              : zoomScale > MIN_ZOOM
              ? "cursor-grab transition-transform duration-150 ease-out"
              : "cursor-zoom-in transition-transform duration-150 ease-out"
          )}
        >
          <Image
            src={current.src}
            alt={current.alt || `Ảnh ${currentIndex + 1}`}
            width={1200}
            height={900}
            unoptimized
            draggable={false}
            style={{ width: "auto", height: "auto" }}
            className="max-w-[90vw] max-h-[76dvh] object-contain rounded-xl shadow-2xl pointer-events-none"
          />
        </div>

        {total > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            aria-label="Ảnh tiếp theo"
            className="absolute right-1 sm:right-3 z-20 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* 3. Dải thumbnail & gợi ý thao tác */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full flex flex-col items-center gap-1.5 z-20 shrink-0"
      >
        {total > 1 && (
          <div className="w-full flex items-center justify-center gap-2 overflow-x-auto px-2 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {images.map((img, idx) => (
              <button
                key={`${img.src}-${idx}`}
                type="button"
                onClick={() => handleSelectImage(idx)}
                aria-label={`Chọn ảnh ${idx + 1}`}
                className={cn(
                  "relative w-12 h-12 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer",
                  idx === currentIndex
                    ? "border-sky-400 scale-105 ring-2 ring-sky-400/40"
                    : "border-white/25 opacity-60 hover:opacity-100"
                )}
              >
                <Image
                  src={img.src}
                  alt={img.alt || `Thumbnail ${idx + 1}`}
                  fill
                  sizes="48px"
                  unoptimized
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
        <p className="text-[11px] text-white/55 text-center hidden sm:block">
          Lăn chuột để phóng to/thu nhỏ · Giữ chuột kéo để di chuyển · ESC để đóng
        </p>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
