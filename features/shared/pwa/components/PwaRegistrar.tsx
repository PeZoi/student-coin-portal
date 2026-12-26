"use client";

import { useEffect } from "react";

/**
 * Đăng ký Service Worker cho PWA (chỉ chạy ở môi trường production)
 * - Ở môi trường development: tuyệt đối KHÔNG đăng ký `/sw.js` và tự động gỡ SW + xóa cache cũ,
 *   tránh lỗi Turbopack giữ nguyên tên file `/_next/static/*` khiến `sw.js` trả về JS/CSS cũ mỗi lần sửa code hoặc F5.
 */
export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      const cleanupDevSw = async () => {
        try {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map((reg) => reg.unregister()));

          if ("caches" in window) {
            const cacheKeys = await caches.keys();
            await Promise.all(
              cacheKeys
                .filter((key) => key.startsWith("spark-present-"))
                .map((key) => caches.delete(key))
            );
          }
        } catch {
          // Bỏ qua nếu trình duyệt chặn thao tác cache trong dev
        }
      };

      void cleanupDevSw();
      return;
    }

    const registerSw = async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
      } catch {
        // Bỏ qua lỗi đăng ký SW trong môi trường người dùng hạn chế quyền
      }
    };

    void registerSw();
  }, []);

  return null;
}
