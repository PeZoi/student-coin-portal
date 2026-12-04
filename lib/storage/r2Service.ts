import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { normalizeText } from "@/lib/utils";
import { getR2Client, getR2Config } from "./r2Client";

export interface R2UploadInput {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
  cacheControl?: string;
}

export interface R2UploadResult {
  key: string;
  url: string;
}

export interface SubmissionKeyParams {
  missionTitle: string;
  studentName: string;
  fileExtension?: string;
  fileIndex?: number;
  attemptNumber?: number;
  date?: Date;
}

const MIME_EXTENSION_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
};

/**
 * Chuẩn hóa chuỗi tiếng Việt thành tên thư mục/tệp an toàn cho URL & R2 (kebab-case, không dấu)
 * - Ví dụ: "Viết đoạn văn mô tả trường học!" -> "viet-doan-van-mo-ta-truong-hoc"
 */
export function slugifyPathSegment(
  rawText: string | null | undefined,
  fallback: string = "item",
  maxLength: number = 64
): string {
  const normalized = normalizeText(rawText)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");

  return normalized || fallback;
}

/**
 * Suy luận phần mở rộng file an toàn từ MIME type hoặc tên file gốc
 */
export function resolveFileExtension(
  contentType?: string | null,
  originalFileName?: string | null
): string {
  if (contentType) {
    const cleanMime = contentType.split(";")[0].trim().toLowerCase();
    if (MIME_EXTENSION_MAP[cleanMime]) {
      return MIME_EXTENSION_MAP[cleanMime];
    }
  }

  if (originalFileName && originalFileName.includes(".")) {
    const ext = originalFileName.split(".").pop()?.toLowerCase().trim();
    if (ext && /^[a-z0-9]{2,5}$/.test(ext)) {
      return ext;
    }
  }

  return "webp";
}

/**
 * Tạo đường dẫn Object Key trên R2 chuẩn hóa theo tên bài tập và tên học sinh:
 * `submissions/{yyyy-mm}/{ten-bai-tap}/{ten-hoc-sinh}/lan-{attempt}-{index}-{shortUuid}.{ext}`
 */
export function buildSubmissionObjectKey({
  missionTitle,
  studentName,
  fileExtension = "webp",
  fileIndex = 1,
  attemptNumber = 1,
  date = new Date(),
}: SubmissionKeyParams): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const missionSlug = slugifyPathSegment(missionTitle, "bai-tap", 60);
  const studentSlug = slugifyPathSegment(studentName, "hoc-sinh", 48);
  const cleanExt = fileExtension.replace(/^\./, "").toLowerCase() || "webp";
  const shortId = randomUUID().slice(0, 4);

  return `submissions/${year}-${month}/${missionSlug}/${studentSlug}/lan-${attemptNumber}-${fileIndex}-${shortId}.${cleanExt}`;
}

/**
 * Tạo URL truy cập công khai từ Object Key (dựa theo R2_PUBLIC_URL)
 */
export function buildR2PublicUrl(key: string): string {
  const { publicUrl } = getR2Config();
  const cleanKey = key.replace(/^\/+/, "");
  if (!publicUrl) {
    return cleanKey;
  }
  return `${publicUrl}/${cleanKey}`;
}

/**
 * Trích xuất Object Key từ URL công khai R2 hoặc trả nguyên key nếu đã là key
 */
export function extractR2KeyFromUrl(urlOrKey: string): string {
  const trimmed = urlOrKey.trim();
  if (!trimmed) return "";

  const { publicUrl } = getR2Config();
  if (publicUrl && trimmed.startsWith(`${publicUrl}/`)) {
    return trimmed.slice(publicUrl.length + 1);
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).pathname.replace(/^\/+/, "");
    } catch {
      return trimmed;
    }
  }

  return trimmed.replace(/^\/+/, "");
}

/**
 * Upload 1 file lên Cloudflare R2
 */
export async function uploadFileToR2({
  key,
  body,
  contentType,
  cacheControl = "public, max-age=31536000, immutable",
}: R2UploadInput): Promise<R2UploadResult> {
  const { client, config } = getR2Client();
  const cleanKey = key.replace(/^\/+/, "");

  await client.send(
    new PutObjectCommand({
      Bucket: config.bucketName,
      Key: cleanKey,
      Body: body,
      ContentType: contentType,
      CacheControl: cacheControl,
    })
  );

  return {
    key: cleanKey,
    url: buildR2PublicUrl(cleanKey),
  };
}

/**
 * Upload đồng thời nhiều file minh chứng bài làm của học sinh lên R2
 */
export async function uploadSubmissionFilesToR2(params: {
  files: File[];
  missionTitle: string;
  studentName: string;
  attemptNumber?: number;
}): Promise<R2UploadResult[]> {
  const { files, missionTitle, studentName, attemptNumber = 1 } = params;
  if (files.length === 0) return [];

  const now = new Date();
  return Promise.all(
    files.map(async (file, index) => {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const contentType = file.type || "image/webp";
      const ext = resolveFileExtension(contentType, file.name);
      const key = buildSubmissionObjectKey({
        missionTitle,
        studentName,
        fileExtension: ext,
        fileIndex: index + 1,
        attemptNumber,
        date: now,
      });

      return uploadFileToR2({
        key,
        body: buffer,
        contentType,
      });
    })
  );
}

/**
 * Xóa một hoặc nhiều object trên R2 (nhận URL công khai hoặc Object Key)
 */
export async function deleteR2Objects(urlsOrKeys: string[]): Promise<void> {
  const keys = urlsOrKeys
    .map((item) => extractR2KeyFromUrl(item))
    .filter(Boolean);

  if (keys.length === 0) return;

  const { client, config } = getR2Client();

  if (keys.length === 1) {
    await client.send(
      new DeleteObjectCommand({
        Bucket: config.bucketName,
        Key: keys[0],
      })
    );
    return;
  }

  await client.send(
    new DeleteObjectsCommand({
      Bucket: config.bucketName,
      Delete: {
        Objects: keys.map((Key) => ({ Key })),
        Quiet: true,
      },
    })
  );
}
