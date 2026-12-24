import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Chặn hoàn toàn phím chữ cái / ký tự chuỗi, chỉ cho phép nhập chữ số (0-9) và các phím điều hướng
 */
export function onlyNumberKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
  if (
    [
      "Backspace",
      "Delete",
      "Tab",
      "Escape",
      "Enter",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Home",
      "End",
    ].includes(e.key) ||
    e.ctrlKey ||
    e.metaKey
  ) {
    return;
  }
  // Nếu không phải phím số 0-9 thì chặn ngay lập tức
  if (!/^[0-9]$/.test(e.key)) {
    e.preventDefault();
  }
}

/**
 * Format số nguyên theo định dạng Việt Nam có dấu chấm phân cách hàng nghìn (ví dụ: 5000 -> "5.000")
 */
export function formatNumberInput(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  return Math.trunc(value).toLocaleString("vi-VN");
}

/**
 * Phân tích chuỗi nhập liệu có dấu phân cách thành số nguyên không âm (ví dụ: "25.000" -> 25000)
 */
export function parseFormattedNumber(raw: string): number {
  const digitsOnly = raw.replace(/\D/g, "");
  if (!digitsOnly) return 0;
  return Number(digitsOnly);
}

/**
 * Trích xuất tên gọi ngắn gọn từ họ và tên đầy đủ của học sinh
 * - Ví dụ: "Phạm Ngọc Viễn Đông" -> "Đông"
 * - "Nguyễn Văn A" -> "A"
 * - Nếu không có tên hoặc rỗng, trả về "Học sinh"
 */
export function getDisplayName(fullName?: string | null): string {
  if (!fullName || typeof fullName !== "string") return "Học sinh";
  const trimmed = fullName.trim();
  if (!trimmed) return "Học sinh";
  const words = trimmed.split(/\s+/);
  return words[words.length - 1] || "Học sinh";
}

/**
 * Trích xuất tối đa 2 từ cuối từ họ và tên đầy đủ của học sinh để hiển thị gọn trên Mobile
 * - Ví dụ: "Phạm Ngọc Viễn Đông" -> "Viễn Đông"
 * - "Nguyễn Minh Anh" -> "Minh Anh"
 * - "Trần An" -> "Trần An"
 * - "Đông" -> "Đông"
 */
export function getShortStudentName(fullName?: string | null, fallback = "Học sinh"): string {
  if (!fullName || typeof fullName !== "string") return fallback;
  const trimmed = fullName.trim();
  if (!trimmed) return fallback;
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback;
  if (words.length <= 2) return words.join(" ");
  return words.slice(-2).join(" ");
}

/**
 * Trích xuất 1-2 chữ cái viết tắt đại diện làm avatar (ví dụ: "Phúc Lét" -> "PL", "Nam" -> "NA", rỗng -> "?")
 */
export function getInitials(fullName?: string | null, fallback = "?"): string {
  if (!fullName || typeof fullName !== "string") return fallback;
  const trimmed = fullName.trim();
  if (!trimmed) return fallback;
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback;
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/**
 * Escape các ký tự đại diện đặc biệt (wildcards % và _) trong câu truy vấn LIKE / ILIKE của SQL
 * - Tránh trường hợp tên như "10_A" bị khớp nhầm với "10XA" khi so sánh
 */
export function escapeSqlWildcards(str: string): string {
  return str.replace(/([%_\\])/g, "\\$1");
}

/**
 * Chuẩn hóa chuỗi văn bản: xóa dấu tiếng Việt, chuyển chữ thường, loại bỏ khoảng trắng thừa
 * Phục vụ tìm kiếm không dấu trên toàn hệ thống
 */
export function normalizeText(str?: string | null): string {
  if (!str) return "";
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

/**
 * Ép kiểu an toàn một giá trị dynamic JSON về Record<string, unknown>
 */
export function asRecord(val: unknown): Record<string, unknown> {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  return {};
}

/**
 * Chuẩn hóa mảng JSONB chuỗi (ví dụ `proof_image_urls`, `strengths`, `uncertainties`)
 * - Lọc bỏ phần tử rỗng / không phải string và tự động trim()
 */
export function normalizeStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
    .map((item) => item.trim());
}

const NEXT_PRERENDER_ABORT_TEXT = "During prerendering, fetch() rejects";

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return String(error ?? "Unknown error");
}

/**
 * Kiểm tra xem lỗi có phải do Next.js chủ động hủy fetch() khi kết thúc prerender shell hay không
 */
export function isNextPrerenderAbortError(error: unknown): boolean {
  return extractErrorMessage(error).includes(NEXT_PRERENDER_ABORT_TEXT);
}

/**
 * Ghi log lỗi server an toàn: tự động bỏ qua lỗi ngắt fetch() do Next.js prerender để giữ sạch Vercel Logs
 */
export function logServerError(prefix: string, error: unknown): void {
  if (isNextPrerenderAbortError(error)) {
    return;
  }
  console.error(prefix, extractErrorMessage(error));
}





