"use client";

import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  Upload,
  X,
  ZoomIn,
} from "lucide-react";
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { ImageLightbox, ImageLightboxItem } from "@/components/ui/ImageLightbox";
import { MissionUploadConfig } from "@/constants/missions";
import { cn } from "@/lib/utils";
import { UploadFileProgress } from "../types";

export interface EvidenceUploaderProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  uploadProgress?: UploadFileProgress[];
  disabled?: boolean;
  maxFiles?: number;
  maxSizeMB?: number;
  compact?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

const DEFAULT_MAX_FILES = MissionUploadConfig.MAX_FILES;
const DEFAULT_MAX_SIZE_MB = MissionUploadConfig.MAX_FILE_SIZE_MB;
const ACCEPTED_EXTENSIONS = "image/jpeg,image/png,image/webp,image/*";

// Phát hiện thiết bị cảm ứng an toàn SSR bằng useSyncExternalStore
const noopSubscribe = () => () => {};
const getTouchSnapshot = () =>
  typeof window !== "undefined" &&
  ("ontouchstart" in window || navigator.maxTouchPoints > 0);
const getTouchServerSnapshot = () => false;

export function EvidenceUploader({
  files,
  onFilesChange,
  uploadProgress = [],
  disabled = false,
  maxFiles = DEFAULT_MAX_FILES,
  maxSizeMB = DEFAULT_MAX_SIZE_MB,
  compact = false,
  inputRef: externalInputRef,
}: EvidenceUploaderProps) {
  const internalInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const activeInputRef = externalInputRef || internalInputRef;

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const hasTouch = useSyncExternalStore(noopSubscribe, getTouchSnapshot, getTouchServerSnapshot);

  // Quản lý URL xem trước và thu hồi bộ nhớ (revokeObjectURL)
  const previews = useMemo(() => {
    return files.map((file) => {
      const isImage = file.type.startsWith("image/");
      const url = isImage ? URL.createObjectURL(file) : null;
      return { file, isImage, url };
    });
  }, [files]);

  const lightboxImages = useMemo<ImageLightboxItem[]>(
    () =>
      previews
        .filter((p): p is { file: File; isImage: boolean; url: string } =>
          Boolean(p.url)
        )
        .map((p, idx) => ({
          src: p.url,
          alt: p.file.name || `Ảnh ${idx + 1}`,
        })),
    [previews]
  );

  useEffect(() => {
    return () => {
      // Dọn dẹp tất cả object URL khi unmount hoặc khi files thay đổi
      previews.forEach((p) => {
        if (p.url) {
          URL.revokeObjectURL(p.url);
        }
      });
    };
  }, [previews]);

  // Xử lý khi thêm tệp
  const handleAddFiles = (newFileList: FileList | null) => {
    if (!newFileList || newFileList.length === 0) return;
    setErrorMessage(null);

    const newFilesArray = Array.from(newFileList);
    const validFiles: File[] = [];
    let hasSizeError = false;

    for (const file of newFilesArray) {
      if (!file.type.startsWith("image/")) {
        toast.error(`Tệp "${file.name}" không phải là hình ảnh! Vui lòng chỉ chọn ảnh chụp bài làm.`);
        continue;
      }

      // Kiểm tra dung lượng theo cấu hình hệ thống
      if (file.size > maxSizeMB * 1024 * 1024) {
        hasSizeError = true;
        toast.error(`Ảnh "${file.name}" vượt quá dung lượng ${maxSizeMB}MB cho phép!`);
        continue;
      }
      validFiles.push(file);
    }

    if (hasSizeError) {
      setErrorMessage(`Một số tệp có dung lượng vượt quá ${maxSizeMB}MB và đã bị bỏ qua.`);
    }

    // Kiểm tra giới hạn số lượng tối đa 5 tệp
    const totalCount = files.length + validFiles.length;
    if (totalCount > maxFiles) {
      const allowedCount = Math.max(0, maxFiles - files.length);
      const trimmedFiles = validFiles.slice(0, allowedCount);
      toast.warning(`Chỉ được chọn tối đa ${maxFiles} tệp. Đã thêm ${allowedCount} tệp đầu tiên.`);
      onFilesChange([...files, ...trimmedFiles]);
    } else {
      if (validFiles.length > 0) {
        toast.success(`Đã thêm ${validFiles.length} tệp minh chứng.`);
      }
      onFilesChange([...files, ...validFiles]);
    }

    // Reset input value để có thể chọn lại cùng một tệp
    if (activeInputRef.current) activeInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  // Xóa một tệp
  const handleRemoveFile = (indexToRemove: number) => {
    const fileToRemove = files[indexToRemove];
    const updated = files.filter((_, idx) => idx !== indexToRemove);
    onFilesChange(updated);
    toast.info(`Đã bỏ tệp: ${fileToRemove.name}`);
  };

  return (
    <div className="w-full flex flex-col gap-2.5 select-none">
      {/* 2 Input ẩn: Một cho chọn file thường và một cho chụp ảnh camera */}
      <input
        ref={activeInputRef}
        type="file"
        multiple
        accept={ACCEPTED_EXTENSIONS}
        disabled={disabled || files.length >= maxFiles}
        onChange={(e) => handleAddFiles(e.target.files)}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={disabled || files.length >= maxFiles}
        onChange={(e) => handleAddFiles(e.target.files)}
        className="hidden"
      />

      {/* 1. LƯỚI THUMBNAIL XEM TRƯỚC (1 HÀNG TỐI ĐA 4 Ô, CÒN LẠI GOM VÀO Ô +N) */}
      {files.length > 0 && (
        <div className="space-y-1">
          <div className="flex items-center justify-end text-[11px] font-heading font-medium text-amber-900/70 px-0.5">
            Đã chọn:{" "}
            <strong className="font-black text-amber-950 ml-0.5">
              {files.length}/{maxFiles}
            </strong>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {previews.slice(0, 4).map(({ file, url }, idx) => {
              const isOverflowTile = idx === 3 && files.length > 4;
              const remainingCount = files.length - 3;

              const relevantProgress = isOverflowTile
                ? uploadProgress.slice(3)
                : [uploadProgress[idx]];

              const activeUploadIdx = isOverflowTile
                ? uploadProgress.findIndex(
                    (p, pIdx) =>
                      pIdx >= 3 &&
                      (p.stage === "compressing" || p.stage === "uploading")
                  )
                : uploadProgress[idx]?.stage === "compressing" ||
                  uploadProgress[idx]?.stage === "uploading"
                ? idx
                : -1;

              const isActiveUpload = activeUploadIdx !== -1;
              const activeStage =
                activeUploadIdx !== -1
                  ? uploadProgress[activeUploadIdx]?.stage
                  : "idle";
              const isDone =
                relevantProgress.length > 0 &&
                relevantProgress.every((p) => p?.stage === "done");
              const isError = relevantProgress.some((p) => p?.stage === "error");

              return (
                <div
                  key={`${file.name}-${file.size}-${idx}`}
                  onClick={() => {
                    if (url && !isActiveUpload) {
                      setPreviewIndex(idx);
                    }
                  }}
                  className={cn(
                    "relative aspect-square rounded-xl bg-amber-50/80 border overflow-hidden shadow-xs flex flex-col items-center justify-center p-1 group transition-colors",
                    url && !isActiveUpload && "cursor-zoom-in",
                    isError
                      ? "border-rose-500 ring-2 ring-rose-300"
                      : isDone
                      ? "border-emerald-500 ring-1 ring-emerald-300"
                      : "border-amber-300/80"
                  )}
                >
                  {url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={url}
                      alt={file.name}
                      className="w-full h-full object-cover rounded-lg group-hover:scale-[1.03] transition-transform duration-150"
                    />
                  )}

                  {/* Ô tổng hợp +N ảnh còn lại */}
                  {isOverflowTile && !isActiveUpload && (
                    <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] flex flex-col items-center justify-center text-white z-10">
                      <span className="font-heading font-black text-base sm:text-lg leading-none">
                        +{remainingCount}
                      </span>
                      <span className="font-heading font-semibold text-[9.5px] text-white/85 mt-0.5">
                        Xem tất cả
                      </span>
                    </div>
                  )}

                  {/* Gợi ý phóng to khi hover */}
                  {url && !isOverflowTile && !isActiveUpload && !isError && (
                    <div className="pointer-events-none absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-black/45 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10">
                      <ZoomIn className="w-3 h-3" />
                    </div>
                  )}

                  {/* Lớp phủ tiến trình đang nén / đang tải lên */}
                  {isActiveUpload && (
                    <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1 p-1.5 text-center z-20">
                      <Loader2 className="w-5 h-5 text-white animate-spin" />
                      <span className="text-[10px] font-heading font-bold text-white leading-tight">
                        {activeStage === "compressing"
                          ? "Đang tối ưu..."
                          : `Đang tải ${activeUploadIdx + 1}/${files.length}`}
                      </span>
                    </div>
                  )}

                  {/* Huy hiệu hoàn thành tải ảnh */}
                  {isDone && (
                    <div
                      aria-label="Đã tải lên"
                      className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs z-20 border border-white"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  )}

                  {/* Huy hiệu lỗi tải ảnh */}
                  {isError && !isActiveUpload && (
                    <div
                      title={
                        relevantProgress.find((p) => p?.stage === "error")
                          ?.errorMessage
                      }
                      className="absolute inset-0 bg-rose-950/60 flex flex-col items-center justify-center gap-1 p-1 text-center z-20"
                    >
                      <AlertTriangle className="w-4 h-4 text-rose-200" />
                      <span className="text-[9.5px] font-heading font-bold text-white leading-tight">
                        Lỗi tải ảnh
                      </span>
                    </div>
                  )}

                  {/* Nhãn số ảnh (chỉ hiện trên các ô ảnh đơn) */}
                  {!isOverflowTile && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 py-1 pointer-events-none">
                      <span className="block text-[9.5px] font-heading font-bold text-white truncate text-center">
                        Ảnh {idx + 1}
                      </span>
                    </div>
                  )}

                  {/* Nút xóa thumbnail (chỉ hiện ở các ô ảnh đơn khi chưa upload) */}
                  {!disabled && !isOverflowTile && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFile(idx);
                      }}
                      aria-label={`Xóa ảnh ${file.name}`}
                      className="absolute top-0 right-0 w-9 h-9 flex items-start justify-end p-1 z-30 cursor-pointer focus:outline-none"
                    >
                      <div className="w-5 h-5 rounded-full bg-black/65 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-xs">
                        <X className="w-3 h-3 stroke-[3]" />
                      </div>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. KHU VỰC 2 NÚT HÀNH ĐỘNG RÕ RÀNG (CHỤP ẢNH & CHỌN TỆP) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {/* Nút 1: Chụp ảnh trực tiếp từ camera (chỉ hiện trên thiết bị cảm ứng) */}
        {hasTouch && (
          <button
            type="button"
            disabled={disabled || files.length >= maxFiles}
            onClick={() => cameraInputRef.current?.click()}
            className={cn(
              "flex items-center justify-center gap-2 px-3 rounded-xl bg-gradient-to-b from-[#38BDF8] to-[#0284C7] hover:brightness-105 active:scale-[0.985] text-white font-heading font-black text-xs sm:text-[13px] border border-sky-300 shadow-[0_3px_0_#0369A1] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
              compact ? "min-h-[40px] h-10" : "min-h-[48px] h-12"
            )}
          >
            <Camera className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5] flex-shrink-0" />
            <span>Chụp ảnh bài làm</span>
          </button>
        )}

        {/* Nút 2: Chọn ảnh từ thư viện/máy tính */}
        <button
          type="button"
          disabled={disabled || files.length >= maxFiles}
          onClick={() => activeInputRef.current?.click()}
          className={cn(
            "flex items-center justify-center gap-2 px-3 rounded-xl font-heading font-black text-xs sm:text-[13px] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
            compact ? "min-h-[40px] h-10" : "min-h-[48px] h-12",
            hasTouch
              ? "bg-[#FFFDF7] hover:bg-[#FFF9EA] text-amber-950 border-[1.5px] border-dashed border-amber-400 shadow-xs active:scale-[0.985]"
              : "w-full col-span-2 bg-gradient-to-b from-[#FFFDF7] to-[#FFF5DC] hover:bg-[#FFF9EA] text-amber-950 border-[1.5px] border-dashed border-amber-400 shadow-xs active:scale-[0.985]"
          )}
        >
          <Upload className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 stroke-[2.5] flex-shrink-0" />
          <span>{hasTouch ? "Chọn từ thư viện" : `Chọn ảnh bài làm (tối đa ${maxFiles} ảnh)`}</span>
        </button>
      </div>

      {/* Thông báo lỗi nếu có */}
      {errorMessage && (
        <div className="text-[11px] font-heading font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
          {errorMessage}
        </div>
      )}

      {/* Lightbox xem trước ảnh đã chọn */}
      <ImageLightbox
        images={lightboxImages}
        initialIndex={previewIndex}
        onClose={() => setPreviewIndex(null)}
      />
    </div>
  );
}
