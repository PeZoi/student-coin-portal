/**
 * Bộ helper dùng chung kiểm tra & định dạng trạng thái khóa đăng nhập (PIN / Mật khẩu)
 * Dùng chung cho cả student-management và teacher-management.
 */

export interface LockableAccountFields {
  locked_until?: string | null;
  failed_login_attempts?: number | null;
}

/**
 * Kiểm tra tài khoản có đang bị khóa đăng nhập tại thời điểm `nowMs` hay không
 */
export function isAccountLocked(
  account: LockableAccountFields,
  maxFailedAttempts: number,
  nowMs: number
): boolean {
  const isTimeLocked = Boolean(
    account.locked_until && new Date(account.locked_until).getTime() > nowMs
  );
  return isTimeLocked || (account.failed_login_attempts ?? 0) >= maxFailedAttempts;
}

/**
 * Định dạng chuỗi đếm ngược khóa ở phía Server hoặc Client
 */
export function formatLockRemainingText(
  lockedUntil: string | null | undefined,
  nowMs: number = Date.now()
): string | null {
  if (!lockedUntil) return null;
  const remainingMs = new Date(lockedUntil).getTime() - nowMs;
  if (remainingMs <= 0) return null;
  const mins = Math.max(1, Math.ceil(remainingMs / 60000));
  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hours} giờ ${remMins} phút` : `${hours} giờ`;
  }
  return `${mins} phút`;
}

/**
 * Tính chuỗi đếm ngược dựa trên snapshot `currentMinute` từ `useMinuteTicker`
 * An toàn với SSR (khi `currentMinute === 0` trả về `fallbackText` từ server)
 */
export function calculateLockRemainingText(
  lockedUntil: string | null | undefined,
  currentMinute: number,
  fallbackText?: string | null
): string | null {
  if (!lockedUntil) return null;
  if (currentMinute === 0) return fallbackText ?? null;
  return formatLockRemainingText(lockedUntil, currentMinute * 60000);
}
