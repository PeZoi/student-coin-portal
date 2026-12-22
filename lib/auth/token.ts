import { SignJWT, jwtVerify } from "jose";
import { AUTH_COOKIE_NAME, UserRole } from "@/constants/auth";
import type { SessionDurationUnit } from "@/types/systemConfig";

export { AUTH_COOKIE_NAME };

/**
 * Payload chứa trong JWT Token
 * - Gồm userId, phone_zalo (hoặc username) và role để phục vụ Authentication & Authorization
 */
export interface AuthTokenPayload {
  userId: string;
  phone_zalo?: string | null;
  username?: string | null;
  role: string;
}

const DEFAULT_TOKEN_EXPIRY_SECONDS = 30 * 24 * 60 * 60; // Fallback mặc định 30 ngày nếu không truyền thời hạn
const PERMANENT_COOKIE_MAX_AGE_SECONDS = 10 * 365 * 24 * 60 * 60; // 10 năm khi truyền null
// Giữ cookie trên trình duyệt lâu hơn JWT exp để proxy.ts phát hiện được token hết hạn,
// xóa cookie và chuyển hướng kèm ?reason=session_expired (tránh trình duyệt tự xóa mất dấu).
const EXPIRED_COOKIE_GRACE_SECONDS = 30 * 24 * 60 * 60;

export function sessionDurationToSeconds(
  duration: number,
  unit: SessionDurationUnit
): number {
  const safeDuration = Math.max(1, Math.trunc(duration));
  const multiplier = unit === "days" ? 86400 : unit === "hours" ? 3600 : 60;
  return safeDuration * multiplier;
}

export function getAuthCookieMaxAgeSeconds(overrideExpirySeconds?: number | null): number {
  const expiry =
    overrideExpirySeconds !== undefined
      ? overrideExpirySeconds
      : DEFAULT_TOKEN_EXPIRY_SECONDS;
  if (expiry === null) return PERMANENT_COOKIE_MAX_AGE_SECONDS;
  return expiry + EXPIRED_COOKIE_GRACE_SECONDS;
}

// Khóa bí mật dùng để ký và xác thực token (HS256)
const getSecretKey = (): Uint8Array => {
  const secret = process.env.JWT_SECRET || "";
  return new TextEncoder().encode(secret);
};

/**
 * Ký và tạo JWT Token
 * - Thuật toán: HS256
 * - Thời hạn: đọc từ cấu hình động `auth_security` trong DB (truyền qua `overrideExpirySeconds`),
 *   mặc định 30 ngày nếu không truyền; truyền `null` nếu không hết hạn.
 *
 * @param payload Gồm userId, role, và phone_zalo / username
 * @param overrideExpirySeconds Thời hạn token (giây) từ cấu hình động
 * @returns Chuỗi JWT token
 */
export async function signAuthToken(
  payload: AuthTokenPayload,
  overrideExpirySeconds?: number | null
): Promise<string> {
  const secretKey = getSecretKey();
  const expirySeconds =
    overrideExpirySeconds !== undefined
      ? overrideExpirySeconds
      : DEFAULT_TOKEN_EXPIRY_SECONDS;

  const jwt = new SignJWT({
    userId: payload.userId,
    phone_zalo: payload.phone_zalo || "",
    username: payload.username || "",
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt();

  if (expirySeconds !== null) {
    jwt.setExpirationTime(Math.floor(Date.now() / 1000) + expirySeconds);
  }

  return await jwt.sign(secretKey);
}

/**
 * Xác thực và giải mã JWT Token (Edge-runtime compatible)
 *
 * @param token Chuỗi JWT token
 * @returns Payload nếu hợp lệ, ngược lại trả về null
 */
export async function verifyAuthToken(token: string): Promise<AuthTokenPayload | null> {
  try {
    const secretKey = getSecretKey();
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
    });

    if (typeof payload.userId === "string") {
      return {
        userId: payload.userId,
        phone_zalo: typeof payload.phone_zalo === "string" ? payload.phone_zalo : "",
        username: typeof payload.username === "string" ? payload.username : "",
        role: typeof payload.role === "string" ? payload.role : UserRole.STUDENT,
      };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Trích xuất JWT token từ chuỗi Cookie Header
 *
 * @param cookieHeader Chuỗi header cookie (req.headers.get("cookie"))
 * @returns Token nếu tìm thấy, ngược lại trả về null
 */
export function getTokenFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${AUTH_COOKIE_NAME}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}
