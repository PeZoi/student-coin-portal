"use client";

import { useEffect } from "react";

/**
 * Đăng ký Service Worker cho PWA (chỉ chạy trên trình duyệt hỗ trợ)
 * - Không render DOM, không ảnh hưởng SSR / LCP
 */
export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const registerSw = async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
      } catch (err: unknown) {
        if (process.env.NODE_ENV === "development") {
          console.warn("[PWA] Không thể đăng ký Service Worker:", err);
        }
      }
    };

    void registerSw();
  }, []);

  return null;
}
