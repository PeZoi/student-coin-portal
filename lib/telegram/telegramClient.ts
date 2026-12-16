/**
 * ==============================================================================
 * TELEGRAM BOT API CLIENT
 * - Gọi trực tiếp Telegram Bot API qua fetch chuẩn (không cần SDK bên thứ 3)
 * - Dùng `parse_mode: "HTML"`, `link_preview_options: { is_disabled: true }`
 * - Hỗ trợ `message_thread_id` (Topic trong Supergroup) và `inline_keyboard`
 * - Timeout cứng + che dữ liệu nhạy cảm + không bao giờ throw làm sập luồng chính
 * ==============================================================================
 */

const TELEGRAM_API_BASE = "https://api.telegram.org";
const DEFAULT_TELEGRAM_TIMEOUT_MS = 8000;
const MAX_TELEGRAM_TEXT_LENGTH = 3900;
const MAX_RETRY_AFTER_SECONDS = 3;
const TRANSIENT_RETRY_DELAY_MS = 1000;

interface TelegramApiResponse<T> {
  ok: boolean;
  result?: T;
  error_code?: number;
  description?: string;
  parameters?: {
    retry_after?: number;
  };
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface TelegramUserResult {
  id: number;
  is_bot: boolean;
  first_name: string;
  username?: string;
}

interface TelegramMessageResult {
  message_id: number;
}

export interface TelegramBotInfoResult {
  ok: boolean;
  id?: number;
  username?: string;
  firstName?: string;
  latencyMs: number;
  errorCode?: number;
  errorMessage?: string;
}

export interface TelegramInlineButton {
  text: string;
  url: string;
}

export interface SendTelegramMessageParams {
  botToken: string;
  chatId: string;
  text: string;
  messageThreadId?: number | null;
  disableNotification?: boolean;
  buttons?: TelegramInlineButton[];
  timeoutMs?: number;
}

export interface SendTelegramMessageResult {
  ok: boolean;
  messageId?: number;
  latencyMs: number;
  errorCode?: number;
  errorMessage?: string;
}

/**
 * Escape 3 ký tự đặc biệt của chế độ HTML trong Telegram Bot API
 */
export function escapeTelegramHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Che toàn bộ thông tin nhạy cảm (token, secret, mật khẩu, cookie) trước khi gửi ra ngoài
 */
export function sanitizeSensitiveText(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]")
    .replace(/bot\d{5,}:[A-Za-z0-9_-]{20,}/g, "bot[REDACTED]")
    .replace(
      /((?:api[_-]?key|bot[_-]?token|password|pin_number|cookie|authorization|secret|jwt|token)\s*[:=]\s*["']?)([^\s"',;}\])]+)/gi,
      "$1[REDACTED]"
    );
}

/**
 * Cắt ngắn văn bản thuần trước khi escape để tránh vượt giới hạn 4096 ký tự của Telegram
 */
export function truncatePlainText(raw: string, maxLength: number): string {
  const cleaned = sanitizeSensitiveText(raw).trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return `${cleaned.slice(0, Math.max(0, maxLength - 3))}...`;
}

/**
 * Chuẩn hóa thông báo lỗi tiếng Việt dễ hiểu từ mã lỗi Telegram Bot API
 */
export function translateTelegramApiError(
  errorCode?: number,
  description?: string
): string {
  const desc = (description || "").trim();
  const lower = desc.toLowerCase();

  if (errorCode === 401 || lower.includes("unauthorized")) {
    return "Bot Token không hợp lệ hoặc đã bị thu hồi (lỗi 401). Vui lòng kiểm tra lại token từ @BotFather.";
  }
  if (lower.includes("message thread not found") || lower.includes("thread")) {
    return "Không tìm thấy Topic / Thread ID trong nhóm (lỗi 400). Vui lòng kiểm tra lại ID chủ đề hoặc để trống.";
  }
  if (lower.includes("chat not found")) {
    return "Không tìm thấy Chat ID (lỗi 400). Hãy chắc chắn bạn đã bấm /start với bot hoặc đã thêm bot vào nhóm chat.";
  }
  if (errorCode === 403 || lower.includes("forbidden") || lower.includes("kicked") || lower.includes("blocked")) {
    return "Bot không có quyền gửi tin nhắn vào cuộc trò chuyện này (lỗi 403). Hãy kiểm tra quyền gửi tin của bot trong nhóm.";
  }
  if (errorCode === 429 || lower.includes("too many requests")) {
    return "Telegram tạm giới hạn tốc độ gửi tin (lỗi 429). Vui lòng thử lại sau ít giây.";
  }
  if (desc) {
    return `Telegram phản hồi lỗi (${errorCode ?? "unknown"}): ${desc}`;
  }
  return "Không thể gửi tin nhắn tới Telegram.";
}

function isValidHttpsButtonUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Kiểm tra Bot Token hợp lệ qua Telegram `getMe`
 */
export async function getTelegramBotInfo(
  botToken: string,
  timeoutMs: number = DEFAULT_TELEGRAM_TIMEOUT_MS
): Promise<TelegramBotInfoResult> {
  const token = botToken.trim();
  if (!token) {
    return {
      ok: false,
      latencyMs: 0,
      errorMessage: "Chưa có Bot Token Telegram.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();

  try {
    const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/getMe`, {
      method: "GET",
      signal: controller.signal,
    });
    const latencyMs = Date.now() - startedAt;

    const json = (await res.json().catch(() => null)) as
      | TelegramApiResponse<TelegramUserResult>
      | null;

    if (!res.ok || !json?.ok || !json.result) {
      return {
        ok: false,
        latencyMs,
        errorCode: json?.error_code ?? res.status,
        errorMessage: translateTelegramApiError(
          json?.error_code ?? res.status,
          json?.description
        ),
      };
    }

    return {
      ok: true,
      id: json.result.id,
      username: json.result.username,
      firstName: json.result.first_name,
      latencyMs,
    };
  } catch (err: unknown) {
    const latencyMs = Date.now() - startedAt;
    const error = err instanceof Error ? err : new Error(String(err));
    if (error.name === "AbortError") {
      return {
        ok: false,
        latencyMs,
        errorMessage: `Kết nối tới máy chủ Telegram quá thời gian chờ (${Math.round(timeoutMs / 1000)} giây).`,
      };
    }
    return {
      ok: false,
      latencyMs,
      errorMessage: `Lỗi kết nối tới Telegram: ${sanitizeSensitiveText(error.message)}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Gửi tin nhắn HTML tới Telegram Chat / Group / Topic
 */
export async function sendTelegramMessage(
  params: SendTelegramMessageParams
): Promise<SendTelegramMessageResult> {
  const token = params.botToken.trim();
  const chatId = params.chatId.trim();
  const timeoutMs = params.timeoutMs ?? DEFAULT_TELEGRAM_TIMEOUT_MS;

  if (!token || !chatId) {
    return {
      ok: false,
      latencyMs: 0,
      errorMessage: "Thiếu Bot Token hoặc Chat ID Telegram.",
    };
  }

  const safeText =
    params.text.length > MAX_TELEGRAM_TEXT_LENGTH
      ? `${params.text.slice(0, MAX_TELEGRAM_TEXT_LENGTH - 20)}\n\n<i>...(đã rút gọn)</i>`
      : params.text;

  const validButtons = (params.buttons ?? []).filter((btn) =>
    isValidHttpsButtonUrl(btn.url)
  );

  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text: safeText,
    parse_mode: "HTML",
    disable_notification: Boolean(params.disableNotification),
    link_preview_options: {
      is_disabled: true,
    },
  };

  if (
    typeof params.messageThreadId === "number" &&
    Number.isInteger(params.messageThreadId) &&
    params.messageThreadId > 0
  ) {
    payload.message_thread_id = params.messageThreadId;
  }

  if (validButtons.length > 0) {
    payload.reply_markup = {
      inline_keyboard: [
        validButtons.map((btn) => ({
          text: btn.text,
          url: btn.url,
        })),
      ],
    };
  }

  const maxAttempts = 2;
  let lastResult: SendTelegramMessageResult = {
    ok: false,
    latencyMs: 0,
    errorMessage: "Không thể gửi tin nhắn tới Telegram.",
  };

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const startedAt = Date.now();

    try {
      const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/sendMessage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const latencyMs = Date.now() - startedAt;

      const json = (await res.json().catch(() => null)) as
        | TelegramApiResponse<TelegramMessageResult>
        | null;

      if (res.ok && json?.ok) {
        return {
          ok: true,
          messageId: json.result?.message_id,
          latencyMs,
        };
      }

      const errorCode = json?.error_code ?? res.status;
      lastResult = {
        ok: false,
        latencyMs,
        errorCode,
        errorMessage: translateTelegramApiError(errorCode, json?.description),
      };

      if (attempt < maxAttempts) {
        // Retry nhẹ 1 lần cho lỗi 429 (nếu retry_after <= 3s) hoặc lỗi 5xx tạm thời từ Telegram
        if (errorCode === 429) {
          const retryAfterSec = json?.parameters?.retry_after;
          if (
            typeof retryAfterSec === "number" &&
            retryAfterSec > 0 &&
            retryAfterSec <= MAX_RETRY_AFTER_SECONDS
          ) {
            await waitMs(retryAfterSec * 1000);
            continue;
          }
        } else if (errorCode >= 500) {
          await waitMs(TRANSIENT_RETRY_DELAY_MS);
          continue;
        }
      }

      return lastResult;
    } catch (err: unknown) {
      const latencyMs = Date.now() - startedAt;
      const error = err instanceof Error ? err : new Error(String(err));

      if (error.name === "AbortError") {
        return {
          ok: false,
          latencyMs,
          errorMessage: `Gửi tin nhắn Telegram quá thời gian chờ (${Math.round(timeoutMs / 1000)} giây).`,
        };
      }

      lastResult = {
        ok: false,
        latencyMs,
        errorMessage: `Lỗi gửi tin nhắn Telegram: ${sanitizeSensitiveText(error.message)}`,
      };

      if (attempt < maxAttempts) {
        await waitMs(TRANSIENT_RETRY_DELAY_MS);
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  return lastResult;
}
