import type { Instrumentation } from "next";

/**
 * ==============================================================================
 * NEXT.JS 16 INSTRUMENTATION
 * - Bắt toàn bộ lỗi Server chưa được try/catch (Route Handler, Server Component,
 *   Server Action, Proxy) và đẩy cảnh báo chi tiết về Telegram
 * ==============================================================================
 */
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context
) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  try {
    const [{ isNextPrerenderAbortError }, { notifyTelegramApi500 }] =
      await Promise.all([
        import("@/lib/utils"),
        import("@/lib/telegram/telegramNotifier"),
      ]);

    if (isNextPrerenderAbortError(err)) {
      return;
    }

    await notifyTelegramApi500({
      method: request.method,
      path: request.path,
      statusCode: 500,
      userMessage: `Lỗi chưa được bắt tại ${context.routeType} (${context.routePath})`,
      cause: err,
      source: "unhandled_request",
      routeType: `${context.routerKind} / ${context.routeType}`,
    });
  } catch (notifyErr: unknown) {
    const error =
      notifyErr instanceof Error ? notifyErr : new Error(String(notifyErr));
    console.error("[Instrumentation] onRequestError notify failed:", error.message);
  }
};
