"use client";

import { useSyncExternalStore } from "react";

/**
 * Minute Ticker Store:
 * Cung cấp snapshot số phút hiện tại (epoch minutes), tự động bật/tắt interval theo số subscriber.
 * - Chỉ chạy `setInterval` khi có ít nhất 1 component đang mount cần đếm ngược khóa PIN (`listeners.size > 0`).
 * - Tự động `clearInterval` khi không còn subscriber để tránh chạy ngầm lãng phí.
 * - `getServerSnapshot` trả về 0 cố định để an toàn với SSR/Prerender.
 */
let currentMinute =
  typeof window !== "undefined" ? Math.floor(Date.now() / 60000) : 0;
let intervalId: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function ensureTickerRunning() {
  if (typeof window === "undefined" || intervalId !== null) return;
  currentMinute = Math.floor(Date.now() / 60000);
  intervalId = setInterval(() => {
    const nextMinute = Math.floor(Date.now() / 60000);
    if (nextMinute !== currentMinute) {
      currentMinute = nextMinute;
      listeners.forEach((callback) => callback());
    }
  }, 15000);
}

function stopTickerIfIdle() {
  if (listeners.size === 0 && intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function subscribeMinuteTicker(callback: () => void) {
  listeners.add(callback);
  ensureTickerRunning();
  return () => {
    listeners.delete(callback);
    stopTickerIfIdle();
  };
}

function getMinuteSnapshot(): number {
  return currentMinute;
}

function getServerMinuteSnapshot(): number {
  return 0;
}

export function useMinuteTicker(): number {
  return useSyncExternalStore(
    subscribeMinuteTicker,
    getMinuteSnapshot,
    getServerMinuteSnapshot
  );
}
