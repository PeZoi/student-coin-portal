import { S3Client } from "@aws-sdk/client-s3";

export interface R2Config {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl: string;
}

let cachedClient: S3Client | null = null;
let cachedSignature = "";

/**
 * Đọc và kiểm tra các biến môi trường cấu hình Cloudflare R2 trên Server
 */
export function getR2Config(): R2Config {
  const endpoint = process.env.R2_ENDPOINT?.trim() || "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || "";
  const bucketName = process.env.R2_BUCKET_NAME?.trim() || "";
  const publicUrl = (process.env.R2_PUBLIC_URL?.trim() || "").replace(
    /\/+$/,
    ""
  );

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucketName) {
    throw new Error(
      "Thiếu cấu hình Cloudflare R2 trong biến môi trường (R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME)."
    );
  }

  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
  };
}

/**
 * Singleton S3Client kết nối Cloudflare R2 (Server-only)
 * - Tự động tái sử dụng kết nối giữa các request
 */
export function getR2Client(): { client: S3Client; config: R2Config } {
  const config = getR2Config();
  const signature = `${config.endpoint}|${config.accessKeyId}|${config.bucketName}`;

  if (!cachedClient || cachedSignature !== signature) {
    cachedClient = new S3Client({
      region: "auto",
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
    cachedSignature = signature;
  }

  return { client: cachedClient, config };
}
