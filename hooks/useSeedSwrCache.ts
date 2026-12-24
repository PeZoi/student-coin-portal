"use client";

import { useEffect, useRef } from "react";
import { unstable_serialize, useSWRConfig, type Key } from "swr";

/**
 * Ghi dữ liệu khởi tạo từ SSR (`fallbackData`) vào SWR cache đúng 1 lần khi key chưa có trong cache.
 *
 * Giải quyết đồng thời 2 lỗi hệ thống:
 * 1. Khi dùng `fallbackData` + `revalidateOnMount: false` + `keepPreviousData: true`,
 *    SWR không tự ghi `fallbackData` vào internal cache. Nếu chuyển lớp/bộ lọc A -> B -> A,
 *    `laggyDataRef` (giữ dữ liệu B) sẽ nuốt mất `fallbackData` (dữ liệu A).
 * 2. Khi Next.js Router Cache (`staleTimes.dynamic: 900`) trả lại `initialData` cũ sau khi
 *    một trang khác đã gọi `invalidateSwrKeys` (để lại entry `{ data: undefined }` trong cache),
 *    hook KHÔNG ghi đè dữ liệu cũ vào cache mà chủ động revalidate để tải dữ liệu mới nhất.
 */
export function useSeedSwrCache<T>(
  key: Key | null,
  initialData: T | undefined,
  enabled: boolean
): void {
  const { cache, mutate } = useSWRConfig();
  const handledKeyRef = useRef<string | null>(null);
  const keyRef = useRef<Key | null>(key);
  const dataRef = useRef<T | undefined>(initialData);

  const serializedKey = key ? unstable_serialize(key) : null;

  useEffect(() => {
    keyRef.current = key;
    dataRef.current = initialData;
  });

  useEffect(() => {
    if (!enabled || !serializedKey || dataRef.current === undefined) return;
    if (handledKeyRef.current === serializedKey) return;

    handledKeyRef.current = serializedKey;
    const targetKey = keyRef.current ?? serializedKey;
    const existing = cache.get(serializedKey);

    if (existing === undefined) {
      // Chưa từng có entry trong cache: seed dữ liệu SSR (0ms, không gọi API thừa)
      void mutate(targetKey, dataRef.current, { revalidate: false });
    } else if (existing.data === undefined) {
      // Entry tồn tại nhưng data rỗng (đã bị invalidateSwrKeys xóa): buộc fetch mới
      void mutate(targetKey, undefined, { revalidate: true });
    }
  }, [cache, enabled, mutate, serializedKey]);
}
