import imageCompression from "browser-image-compression";

export interface ImageCompressionStats {
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  originalWidth: number;
  originalHeight: number;
  compressedWidth: number;
  compressedHeight: number;
  qualityUsed: number;
  timeTakenMs: number;
}

export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  maxSizeMB?: number;
  fileType?: "image/jpeg" | "image/webp";
  useWebWorker?: boolean;
  onProgress?: (progress: number) => void;
}

async function readImageDimensions(
  file: Blob
): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const result = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return result;
    } catch {
      // Fallback sang HTMLImageElement bên dưới
    }
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        width: img.naturalWidth || img.width || 0,
        height: img.naturalHeight || img.height || 0,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ width: 0, height: 0 });
    };
    img.src = objectUrl;
  });
}

/**
 * Nén và chuyển đổi ảnh sang WebP tối ưu bằng `browser-image-compression` (chạy trên Web Worker).
 * - Tự động xử lý EXIF orientation khi học sinh chụp dọc từ camera điện thoại.
 * - Tự động điều chỉnh kích thước an toàn cho giới hạn Canvas trên Safari iOS.
 */
export async function compressImageClient(
  file: File,
  options: CompressImageOptions = {}
): Promise<{ compressedFile: File; stats: ImageCompressionStats }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File không phải là định dạng hình ảnh hợp lệ");
  }

  const {
    maxWidth = 1600,
    maxHeight = 1600,
    quality = 0.82,
    maxSizeMB = 0.8,
    fileType = "image/webp",
    useWebWorker = true,
    onProgress,
  } = options;

  const startTime = performance.now();
  const originalSize = file.size;
  const maxWidthOrHeight = Math.max(maxWidth, maxHeight);

  const originalDimsPromise = readImageDimensions(file);

  let compressedBlob: File;
  try {
    compressedBlob = await imageCompression(file, {
      maxSizeMB,
      maxWidthOrHeight,
      useWebWorker,
      initialQuality: quality,
      maxIteration: 10,
      fileType,
      onProgress,
    });
  } catch {
    // Fallback an toàn sang JPEG nếu trình duyệt không hỗ trợ xuất WebP
    compressedBlob = await imageCompression(file, {
      maxSizeMB,
      maxWidthOrHeight,
      useWebWorker,
      initialQuality: quality,
      maxIteration: 10,
      fileType: "image/jpeg",
      onProgress,
    });
  }

  const actualMimeType =
    compressedBlob.type === "image/webp" || compressedBlob.type === "image/jpeg"
      ? compressedBlob.type
      : fileType;
  const extension = actualMimeType === "image/webp" ? ".webp" : ".jpg";
  const baseName =
    file.name.substring(0, file.name.lastIndexOf(".")) || file.name;
  const compressedFileName = `${baseName}_compressed${extension}`;

  const compressedFile = new File([compressedBlob], compressedFileName, {
    type: actualMimeType,
    lastModified: Date.now(),
  });

  const [originalDims, compressedDims] = await Promise.all([
    originalDimsPromise,
    readImageDimensions(compressedFile),
  ]);

  const compressedSize = compressedFile.size;
  const compressionRatio =
    originalSize > 0
      ? Math.round(((originalSize - compressedSize) / originalSize) * 100)
      : 0;
  const timeTakenMs = Math.round(performance.now() - startTime);

  const stats: ImageCompressionStats = {
    originalSize,
    compressedSize,
    compressionRatio: compressionRatio > 0 ? compressionRatio : 0,
    originalWidth: originalDims.width,
    originalHeight: originalDims.height,
    compressedWidth: compressedDims.width,
    compressedHeight: compressedDims.height,
    qualityUsed: Math.round(quality * 100) / 100,
    timeTakenMs,
  };

  return { compressedFile, stats };
}

/**
 * Định dạng dung lượng byte sang KB / MB dễ đọc
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}
