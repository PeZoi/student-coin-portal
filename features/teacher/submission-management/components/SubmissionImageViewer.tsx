"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  Archive,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RotateCw,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Clock,
  Move,
  Images,
  Expand,
} from "lucide-react";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { Tooltip } from "@/components/ui/tooltip";
import {
  IMAGE_VIEWER_CONFIG,
  SUBMISSION_DATE_FORMATS,
  SUBMISSION_MEDIA_PATHS,
} from "../constants";
import { TeacherGradingSubmissionItem } from "../types";
import { useManageSubmissionsContext } from "../contexts/ManageSubmissionsContext";
import { useImageViewer } from "../hooks/useImageViewer";

/**
 * Cột 1 (Trái): Khu vực Soi ảnh Minh chứng Đa trang (1–10 tấm ảnh)
 * - Cô lập `activePhotoIndex` trong `useImageViewer` -> lật trang 0 re-render Context!
 * - Hỗ trợ Pointer Events (chuột + cảm ứng iPad), Double-click Zoom và phím tắt (←/→, R)
 */
export function SubmissionImageViewer() {
  const { activeSubmission, isGradingFullscreen, onToggleGradingFullscreen } =
    useManageSubmissionsContext();

  if (!activeSubmission) return null;

  return (
    <SubmissionImageViewerCanvas
      key={activeSubmission.id}
      submission={activeSubmission}
      isStudioFullscreen={isGradingFullscreen}
      onToggleStudioFullscreen={onToggleGradingFullscreen}
    />
  );
}

function SubmissionImageViewerCanvas({
  submission,
  isStudioFullscreen,
  onToggleStudioFullscreen,
}: {
  submission: TeacherGradingSubmissionItem;
  isStudioFullscreen: boolean;
  onToggleStudioFullscreen?: () => void;
}) {
  const photos = useMemo(
    () => (submission.is_media_purged ? [] : submission.proof_image_urls),
    [submission.is_media_purged, submission.proof_image_urls]
  );
  const totalPhotos = photos.length;
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightboxImages = useMemo(
    () =>
      photos.map((src, idx) => ({
        src,
        alt: `Trang ${idx + 1}`,
      })),
    [photos]
  );

  const {
    stageRef,
    activePhotoIndex,
    zoom,
    minZoom,
    maxZoom,
    rotation,
    isDragging,
    panOffset,
    hasPrevPhoto,
    hasNextPhoto,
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
  } = useImageViewer({ totalPhotos });

  const currentPhotoUrl =
    photos[activePhotoIndex] || SUBMISSION_MEDIA_PATHS.FALLBACK_PROOF_IMAGE;

  if (submission.is_media_purged || totalPhotos === 0) {
    return (
      <div
        className={cn(
          "bg-slate-900 rounded-2xl border border-slate-800 shadow-sm flex flex-col items-center justify-center text-center p-6 lg:p-8 select-none",
          isStudioFullscreen
            ? "h-[42dvh] min-h-[260px] lg:h-full"
            : "h-[42dvh] min-h-[260px] lg:h-[740px]"
        )}
      >
        <div className="w-16 h-16 rounded-2xl bg-slate-800/90 border border-slate-700 text-amber-400 flex items-center justify-center mb-4 shadow-inner">
          <Archive className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-white">
          {submission.is_media_purged
            ? "Ảnh bài làm đã được dọn dẹp tự động"
            : "Không có ảnh minh chứng"}
        </h3>
        <p className="text-xs text-slate-400 max-w-md mt-2 leading-relaxed">
          {submission.is_media_purged
            ? "Tệp ảnh trên lưu trữ đám mây đã hết thời hạn lưu trữ và được hệ thống xóa tự động. Điểm số, nhận xét và chi tiết lỗi AI ở khung bên phải vẫn được bảo toàn nguyên vẹn."
            : "Bài nộp này hiện không có tệp ảnh minh chứng đính kèm."}
        </p>
        {submission.is_media_purged && submission.media_purged_at && (
          <span className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-medium text-slate-300 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Đã dọn ngày{" "}
            {formatDate(
              submission.media_purged_at,
              SUBMISSION_DATE_FORMATS.MEDIA_PURGED
            )}
          </span>
        )}
      </div>
    );
  }

  const isZoomed = zoom > IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM;

  return (
    <div
      className={cn(
        "bg-slate-900 rounded-2xl border border-slate-800 shadow-sm flex flex-col overflow-hidden select-none",
        isStudioFullscreen
          ? "h-[52dvh] min-h-[320px] max-h-[480px] lg:max-h-none lg:h-full"
          : "h-[52dvh] min-h-[320px] max-h-[480px] lg:max-h-none lg:h-[740px]"
      )}
    >
      {/* 1. Thanh công cụ Soi ảnh chuyên dụng (Top Bar) */}
      <div className="px-3 lg:px-4 py-2 lg:py-2.5 bg-slate-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0A62D6] text-white text-xs font-bold shrink-0 tabular-nums">
            <Images className="w-3.5 h-3.5" />
            <span>
              <span className="lg:hidden">{activePhotoIndex + 1}/{totalPhotos}</span>
              <span className="hidden lg:inline">
                Trang {activePhotoIndex + 1} / {totalPhotos}
              </span>
            </span>
          </span>

          <div className="hidden lg:block min-w-0">
            <p className="text-xs sm:text-sm font-bold text-white truncate">
              {submission.student_name}
            </p>
            <p className="text-[11px] text-slate-400 flex items-center gap-1 truncate tabular-nums">
              <Clock className="w-3 h-3 shrink-0" />
              <span>
                Nộp lúc:{" "}
                {formatDate(
                  submission.created_at,
                  SUBMISSION_DATE_FORMATS.VIEWER_SUBMITTED
                )}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <Tooltip content="Thu nhỏ ảnh (hoặc lăn chuột)" side="bottom">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= minZoom}
              className="hidden lg:flex w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
          </Tooltip>

          <span className="hidden lg:inline-block px-2 text-xs font-bold text-slate-200 tabular-nums min-w-[48px] text-center">
            {zoom}%
          </span>

          <Tooltip content="Phóng to ảnh (hoặc lăn chuột)" side="bottom">
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= maxZoom}
              className="hidden lg:flex w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </Tooltip>

          <div className="hidden lg:block w-px h-4 bg-slate-800 mx-0.5" />

          <Tooltip content="Xoay trái 90° (Khi ảnh chụp bị ngang)" side="bottom">
            <button
              type="button"
              onClick={handleRotateLeft}
              aria-label="Xoay trái 90 độ"
              className="w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </Tooltip>

          <Tooltip content="Xoay phải 90° (Phím R)" side="bottom">
            <button
              type="button"
              onClick={handleRotateRight}
              aria-label="Xoay phải 90 độ"
              className="w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </Tooltip>

          {(zoom !== IMAGE_VIEWER_CONFIG.DEFAULT_ZOOM || rotation !== 0) && (
            <Tooltip content="Đặt lại góc nhìn mặc định (100%)" side="bottom">
              <button
                type="button"
                onClick={handleResetView}
                className="px-2 h-8 rounded-lg text-amber-400 hover:bg-slate-800 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span className="hidden lg:inline">Reset</span>
              </button>
            </Tooltip>
          )}

          {/* Mobile: Nút mở Lightbox phóng to 2 ngón (Pinch-to-Zoom mượt trên iOS & Android) */}
          <div className="lg:hidden w-px h-4 bg-slate-800 mx-0.5" />
          <button
            type="button"
            onClick={() => setLightboxIndex(activePhotoIndex)}
            aria-label="Phóng to toàn màn hình"
            className="lg:hidden inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#0A62D6] hover:bg-[#0850B0] text-white text-[11px] font-bold transition-colors cursor-pointer"
          >
            <Expand className="w-3.5 h-3.5 shrink-0" />
            <span>Phóng to</span>
          </button>

          {onToggleStudioFullscreen && (
            <>
              <div className="hidden lg:block w-px h-4 bg-slate-800 mx-0.5" />

              <Tooltip
                content={
                  isStudioFullscreen
                    ? "Thu gọn giao diện (Phím F / ESC)"
                    : "Chấm toàn màn hình (Phím F)"
                }
                side="bottom"
                wrapperClassName="hidden lg:inline-flex"
              >
                <button
                  type="button"
                  onClick={onToggleStudioFullscreen}
                  className="w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isStudioFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
              </Tooltip>
            </>
          )}
        </div>
      </div>

      {/* 2. Vùng Canvas Soi ảnh chính (Pointer Events hỗ trợ Chuột & iPad + Double-click Zoom) */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClickZoom}
        className={cn(
          "relative flex-1 min-h-0 overflow-hidden flex items-center justify-center p-2.5 sm:p-4 lg:p-6 bg-[#0B1120]",
          isZoomed
            ? isDragging
              ? "cursor-grabbing touch-none"
              : "cursor-grab touch-none"
            : "cursor-zoom-in"
        )}
      >
        <div className="hidden lg:flex absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-slate-900/85 border border-slate-700/80 text-[11px] font-medium text-slate-300 items-center gap-1.5 pointer-events-none whitespace-nowrap">
          <Move className="w-3 h-3 text-blue-400" />
          <span>
            {isZoomed
              ? "Kéo để di chuyển · Nhấn đúp để về 100%"
              : "Lăn chuột hoặc nhấn đúp để zoom · Phím R xoay · ←/→ lật trang"}
          </span>
        </div>

        {/* Gợi ý chạm phóng to gọn cho Mobile */}
        <div className="lg:hidden absolute bottom-2 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full bg-slate-950/75 border border-slate-700/70 text-[10px] font-medium text-slate-300 pointer-events-none whitespace-nowrap">
          {totalPhotos > 1
            ? "Chạm ảnh để phóng to · Vuốt ngang đổi trang"
            : "Chạm ảnh để phóng to 2 ngón"}
        </div>

        {totalPhotos > 1 && (
          <Tooltip
            content="Trang ảnh trước (Phím ←)"
            side="right"
            disabled={!hasPrevPhoto}
            wrapperClassName="absolute left-2 lg:left-3 top-1/2 -translate-y-1/2 z-20"
          >
            <button
              type="button"
              onClick={handlePrevPhoto}
              disabled={!hasPrevPhoto}
              aria-label="Trang ảnh trước"
              className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-slate-900/85 hover:bg-[#0A62D6] text-white border border-slate-700 flex items-center justify-center transition-all cursor-pointer shadow-lg disabled:opacity-25 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </Tooltip>
        )}

        <div
          onClick={() => {
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              setLightboxIndex(activePhotoIndex);
            }
          }}
          style={{
            transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(${
              zoom / 100
            }) rotate(${rotation}deg)`,
            transformOrigin: "center center",
          }}
          className={cn(
            "max-w-full max-h-full will-change-transform flex items-center justify-center",
            !isDragging && "transition-transform duration-150 ease-out"
          )}
        >
          <div className="bg-white rounded-xl shadow-2xl overflow-hidden border border-slate-700">
            <Image
              src={currentPhotoUrl}
              alt={`Bài làm của ${submission.student_name} - Trang ${
                activePhotoIndex + 1
              }`}
              width={680}
              height={880}
              unoptimized
              loading="eager"
              style={{ height: "auto" }}
              className="w-auto max-w-full max-h-[40dvh] lg:max-h-none lg:w-full lg:max-w-[540px] object-contain pointer-events-none select-none"
            />
          </div>
        </div>

        {totalPhotos > 1 && (
          <Tooltip
            content="Trang ảnh tiếp theo (Phím →)"
            side="left"
            disabled={!hasNextPhoto}
            wrapperClassName="absolute right-2 lg:right-3 top-1/2 -translate-y-1/2 z-20"
          >
            <button
              type="button"
              onClick={handleNextPhoto}
              disabled={!hasNextPhoto}
              aria-label="Trang ảnh tiếp theo"
              className="w-9 h-9 lg:w-10 lg:h-10 rounded-full bg-slate-900/85 hover:bg-[#0A62D6] text-white border border-slate-700 flex items-center justify-center transition-all cursor-pointer shadow-lg disabled:opacity-25 disabled:pointer-events-none"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* 3. Thanh Filmstrip chọn nhanh 1 - 10 tấm ảnh ở đáy Viewer */}
      <div className="px-3 lg:px-4 py-2 lg:py-3 bg-slate-950/95 border-t border-slate-800 flex items-center justify-between gap-3 overflow-x-auto scrollbar-none shrink-0">
        <div className="flex items-center gap-1.5 lg:gap-2">
          {photos.map((imgUrl, idx) => {
            const isCurrent = idx === activePhotoIndex;

            return (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => handleSelectPhoto(idx)}
                className={cn(
                  "relative group flex items-center gap-1.5 lg:gap-2 px-2 lg:px-3 py-1 lg:py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shrink-0 tabular-nums",
                  isCurrent
                    ? "bg-[#0A62D6] text-white border-blue-400 shadow-sm"
                    : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white"
                )}
              >
                <div className="w-6 h-7 rounded bg-white overflow-hidden shrink-0 border border-slate-700">
                  <Image
                    src={imgUrl}
                    alt={`Thumb ${idx + 1}`}
                    width={24}
                    height={28}
                    unoptimized
                    style={{ height: "auto" }}
                    className="w-full object-cover"
                  />
                </div>
                <span>
                  <span className="hidden lg:inline">Trang </span>
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-slate-400 hidden lg:inline whitespace-nowrap">
          Tổng cộng: <strong className="text-slate-200">{totalPhotos}</strong>{" "}
          ảnh minh chứng
        </span>
      </div>

      {/* Lightbox xem ảnh toàn màn hình hỗ trợ Pinch-to-Zoom 2 ngón cho iOS & Android */}
      <ImageLightbox
        images={lightboxImages}
        initialIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
