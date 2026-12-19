import type { useSWRConfig } from "swr";

export type SwrMutateFn = ReturnType<typeof useSWRConfig>["mutate"];

export type CacheKeyMatcher = string | ((key: unknown) => boolean);

/**
 * Tạo predicate khớp cả cache key dạng string prefix, tuple array `[prefix, ...]`
 * lẫn key của `useSWRInfinite` (bắt đầu bằng `"$inf$"`)
 */
export function matchKeyPrefix(prefix: string): (key: unknown) => boolean {
  return (key: unknown) => {
    if (typeof key === "string") {
      if (key.startsWith(prefix)) return true;
      if (key.startsWith("$inf$")) {
        const rest = key.slice(5);
        return (
          rest.startsWith(prefix) ||
          rest.startsWith(`@"${prefix}`) ||
          rest.startsWith(`"${prefix}`)
        );
      }
      return false;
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
