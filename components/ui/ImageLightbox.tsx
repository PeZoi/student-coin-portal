"use client";

import Image from "next/image";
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
import {
  LIGHTBOX_MIN_ZOOM,
  useImageLightboxGestures,
} from "@/hooks/useImageLightboxGestures";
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

/**
 * Lightbox xem ảnh phóng to dùng chung toàn hệ thống (0 thư viện ngoài, tải tức thì)
 * - Hỗ trợ 2 ngón tay chụm/mở (Pinch-to-Zoom) mượt mà trên Mobile/iPad PWA
 * - Zoom bằng con lăn chuột (100% -> 300%) hoặc click/tap
 * - Giữ chuột / chạm 1 ngón kéo di chuyển góc nhìn (Drag-to-Pan)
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
  const total = images.length;
  const {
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
  } = useImageLightboxGestures({ total, startIndex, onClose });

  const current = images[currentIndex] ?? images[0];
  const isModified = zoomScale !== LIGHTBOX_MIN_ZOOM || rotation !== 0;

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh phóng to"
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-slate-950/92 backdrop-blur-xs flex flex-col justify-between p-3 sm:p-5 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] select-none animate-in fade-in duration-150 overflow-hidden"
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

      {/* 2. Vùng hiển thị ảnh chính (Hỗ trợ 2-finger pinch zoom & 1-finger drag-to-pan) */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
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
          onClick={handleImageClick}
          style={{
            transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${zoomScale}) rotate(${rotation}deg)`,
          }}
          className={cn(
            "flex items-center justify-center origin-center will-change-transform",
            isInteracting
              ? "cursor-grabbing transition-none"
              : zoomScale > LIGHTBOX_MIN_ZOOM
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
        <p className="text-[11px] text-white/55 text-center sm:hidden">
          Dùng 2 ngón tay để phóng to/thu nhỏ · Kéo 1 ngón để di chuyển
        </p>
        <p className="text-[11px] text-white/55 text-center hidden sm:block">
          Lăn chuột để phóng to/thu nhỏ · Giữ chuột kéo để di chuyển · ESC để đóng
        </p>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
