import type { useSWRConfig } from "swr";

export type SwrMutateFn = ReturnType<typeof useSWRConfig>["mutate"];
export type SwrCacheInstance = ReturnType<typeof useSWRConfig>["cache"];

export type CacheKeyMatcher = string | ((key: unknown) => boolean);

/**
 * Tạo predicate khớp cache key dạng string prefix hoặc tuple array `[prefix, ...]`.
 * Lưu ý: SWR v2 bỏ qua các key `$inf$` / `$sub$` khi truyền function filter vào `mutate`,
 * nên với `useSWRInfinite` hãy dùng `invalidateInfiniteKeys(...)`.
 */
export function matchKeyPrefix(prefix: string): (key: unknown) => boolean {
  return (key: unknown) => {
    if (typeof key === "string") {
      return key.startsWith(prefix);
    }
    return (
      Array.isArray(key) &&
      typeof key[0] === "string" &&
      key[0].startsWith(prefix)
    );
  };
}

/**
 * Xóa cache cũ của danh sách key/prefix (kể cả key đang unmounted)
 * và buộc revalidate ngay nếu key đó đang mounted.
 */
export async function invalidateSwrKeys(
  mutateFn: SwrMutateFn,
  matchers: CacheKeyMatcher[]
): Promise<void> {
  await Promise.all(
    matchers.map((matcher) => mutateFn(matcher, undefined, { revalidate: true }))
  );
}

/**
 * Invalidate toàn bộ key của `useSWRInfinite` khớp `prefix`.
 * Cần duyệt `cache.keys()` và gọi `mutateFn(exactInfiniteKey, ...)` bằng string key trực tiếp
 * vì SWR v2 `internalMutate(keyFilter)` chủ động bỏ qua các key bắt đầu bằng `"$inf$"`.
 */
export async function invalidateInfiniteKeys(
  mutateFn: SwrMutateFn,
  cache: SwrCacheInstance,
  prefix: string
): Promise<void> {
  const matchedInfiniteKeys: string[] = [];

  for (const rawKey of cache.keys()) {
    if (typeof rawKey !== "string" || !rawKey.startsWith("$inf$")) continue;
    const serialized = rawKey.slice(5);
    if (
      serialized.startsWith(prefix) ||
      serialized.startsWith(`@"${prefix}`) ||
      serialized.startsWith(`"${prefix}`)
    ) {
      matchedInfiniteKeys.push(rawKey);
    }
  }

  await Promise.all(
    matchedInfiniteKeys.map((key) =>
      mutateFn(key, undefined, { revalidate: true })
    )
  );
}
