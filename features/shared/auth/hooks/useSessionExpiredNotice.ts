"use client";

import { useEffect, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

let cachedExpiredNotice: boolean | null = null;

function getSessionExpiredSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedExpiredNotice !== null) return cachedExpiredNotice;

  const params = new URLSearchParams(window.location.search);
  cachedExpiredNotice = params.get("reason") === "session_expired";
  return cachedExpiredNotice;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Đọc trạng thái ?reason=session_expired trên trang /login
 * - Dùng useSyncExternalStore để tương thích cacheComponents & tránh gọi setState đồng bộ trong useEffect
 * - Tự động xóa param `reason` khỏi URL sau khi đã nhận diện để F5 lại không hiện lại thông báo
 * - Giữ nguyên thông báo trong suốt phiên hiển thị hiện tại (kể cả khi đổi tab Học sinh / Giáo viên)
 */
export function useSessionExpiredNotice(): boolean {
  const isSessionExpired = useSyncExternalStore(
    noopSubscribe,
    getSessionExpiredSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    if (!isSessionExpired || typeof window === "undefined") return;

    const url = new URL(window.location.href);
    if (url.searchParams.has("reason")) {
      url.searchParams.delete("reason");
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, "", nextUrl);
    }
  }, [isSessionExpired]);

  return isSessionExpired;
}
