import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Thiếu biến môi trường Supabase: NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
  );
}

const MAX_TRANSPORT_RETRIES = 2;
const RETRY_DELAYS_MS = [200, 500] as const;

function isTransientNetworkFetchError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.name === "AbortError") return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("fetch failed") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("socket")
  );
}

/**
 * Custom fetch cho Supabase client:
 * - Tự động thử lại tối đa 2 lần khi gặp lỗi đứt socket / mạng tạm thời (`TypeError: fetch failed`)
 * - Dùng `Connection: close` ở lần retry để ép mở kết nối TLS mới thay cho socket keep-alive bị đóng
 */
async function resilientSupabaseFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  for (let attempt = 0; attempt <= MAX_TRANSPORT_RETRIES; attempt++) {
    const target = input instanceof Request ? input.clone() : input;
    try {
      if (init?.signal?.aborted) {
        return await fetch(target, init);
      }

      if (attempt === 0) {
        return await fetch(target, init);
      }

      const headers = new Headers(init?.headers);
      headers.set("Connection", "close");
      return await fetch(target, { ...init, headers });
    } catch (err: unknown) {
      const isLastAttempt = attempt === MAX_TRANSPORT_RETRIES;
      if (isLastAttempt || !isTransientNetworkFetchError(err)) {
        throw err;
      }
      await new Promise((resolve) =>
        setTimeout(resolve, RETRY_DELAYS_MS[attempt] ?? 300)
      );
    }
  }

  throw new Error("Không thể kết nối tới máy chủ cơ sở dữ liệu.");
}

/**
 * Supabase client instance dùng chung cho các API Routes và Server Services
 * - Khởi tạo 1 lần duy nhất (Singleton), không phụ thuộc cookie context
 * - Tránh lỗi prerender trong Next.js App Router
 * - Tự động retry an toàn khi socket keep-alive tới Supabase bị reset
 */
export const supabase = createClient(supabaseUrl, supabaseKey, {
  global: {
    fetch: resilientSupabaseFetch,
  },
});
