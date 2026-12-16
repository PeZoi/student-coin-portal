import { AppRoutes } from "@/constants/routes";
import { formatDate } from "@/lib/date";
import {
  getReportEmailSettingConfig,
  getTelegramSettingConfig,
} from "@/lib/system/serverConfig";
import {
  escapeTelegramHtml,
  sanitizeSensitiveText,
  sendTelegramMessage,
  TelegramInlineButton,
  truncatePlainText,
} from "./telegramClient";

/**
 * ==============================================================================
 * TELEGRAM NOTIFICATION DISPATCHER (HYBRID: .ENV CREDENTIALS + UI SETTINGS)
 * - Bot Token, Chat ID / Channel ID & Topic ID luôn đọc trực tiếp từ `.env` (0ms, bảo mật)
 * - Các công tắc sự kiện & chống spam đọc từ `system_settings.telegram_setting` (RAM Cache)
 * - Nếu Supabase sập lúc cold start, tự fallback về mặc định bật cảnh báo 500/Cron -> không bao giờ mù cảnh báo
 * ==============================================================================
 */

export interface TelegramEnvCredentials {
  isConfigured: boolean;
  hasBotToken: boolean;
  hasChatId: boolean;
  botToken: string;
  chatId: string;
  messageThreadId: number | null;
}

/**
 * Đọc thông tin kết nối Telegram trực tiếp từ biến môi trường (.env)
 */
export function getTelegramEnvCredentials(): TelegramEnvCredentials {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID ?? "").trim();
  const rawThread = (process.env.TELEGRAM_THREAD_ID ?? "").trim();
  const messageThreadId =
    rawThread && /^[1-9]\d*$/.test(rawThread) ? Number(rawThread) : null;

  const hasBotToken = botToken.length > 0;
  const hasChatId = chatId.length > 0;

  return {
    isConfigured: hasBotToken && hasChatId,
    hasBotToken,
    hasChatId,
    botToken,
    chatId,
    messageThreadId,
  };
}

/**
 * Kiểm tra nhanh đồng bộ (0ms) xem môi trường đã cấu hình đủ credentials Telegram chưa
 * Dùng để early-exit ngay tại `apiError()` khi chưa gắn `.env`
 */
export function isTelegramApi500Active(): boolean {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return false;
  }
  return getTelegramEnvCredentials().isConfigured;
}

interface CooldownEntry {
  lastSentAt: number;
  suppressedCount: number;
}

const MAX_COOLDOWN_ENTRIES = 300;
const apiErrorCooldownMap = new Map<string, CooldownEntry>();

const CRON_JOB_LABELS: Record<string, string> = {
  "cleanup-data": "Dọn dữ liệu cũ",
  "cleanup-ai-logs": "Dọn log AI cũ",
  "retry-ai-grading": "Chấm lại AI lỗi",
  "close-leaderboard": "Chốt sổ Bảng xếp hạng",
  "send-scheduled-reports": "Gửi báo cáo email tự động",
};

interface ExtractedCauseDetails {
  rootMessage: string | null;
  errorCode: string | null;
  details: string | null;
  hint: string | null;
  location: string | null;
  stackSnippet: string | null;
}

function getStringField(obj: Record<string, unknown>, key: string): string | null {
  const val = obj[key];
  if (typeof val === "string" && val.trim()) {
    return val.trim();
  }
  return null;
}

function extractProjectStackLines(rawStack?: string): string[] {
  if (!rawStack) return [];
  const lines = rawStack
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("at "));

  const relevant = lines.filter((line) => {
    const lower = line.toLowerCase();
    return (
      !lower.includes("node_modules") &&
      !lower.includes("node:internal") &&
      !lower.includes("lib/api/response") &&
      !lower.includes("lib\\api\\response") &&
      !lower.includes("lib/telegram/") &&
      !lower.includes("lib\\telegram\\")
    );
  });

  const chosen = relevant.length > 0 ? relevant : lines;
  return chosen.slice(0, 5).map((line) =>
    line
      .replace(/^at\s+/, "")
      .replace(/[A-Za-z]:\\[^()\s]+\\student-coin-portal\\/gi, "")
      .replace(/\/var\/task\//g, "")
      .replace(/webpack-internal:\/\/\/\(rsc\)\/\.\//g, "")
  );
}

function extractCauseDetails(
  cause: unknown,
  callSiteStack?: string
): ExtractedCauseDetails {
  let rootMessage: string | null = null;
  let errorCode: string | null = null;
  let details: string | null = null;
  let hint: string | null = null;
  let causeStack: string | undefined;

  if (cause instanceof Error) {
    rootMessage = cause.message?.trim() || cause.name || null;
    causeStack = cause.stack;
    const rec = cause as unknown as Record<string, unknown>;
    errorCode = getStringField(rec, "code") ?? getStringField(rec, "digest");
    details = getStringField(rec, "details");
    hint = getStringField(rec, "hint");
  } else if (typeof cause === "object" && cause !== null) {
    const rec = cause as Record<string, unknown>;
    rootMessage =
      getStringField(rec, "message") ??
      getStringField(rec, "error") ??
      getStringField(rec, "description");
    errorCode = getStringField(rec, "code") ?? getStringField(rec, "digest");
    details = getStringField(rec, "details");
    hint = getStringField(rec, "hint");
    causeStack = getStringField(rec, "stack") ?? undefined;
  } else if (typeof cause === "string" && cause.trim()) {
    rootMessage = cause.trim();
  }

  const stackLines = extractProjectStackLines(causeStack ?? callSiteStack);
  const location = stackLines[0] ?? null;
  const stackSnippet =
    stackLines.length > 1 ? stackLines.join("\n") : null;

  return {
    rootMessage,
    errorCode,
    details,
    hint,
    location,
    stackSnippet,
  };
}

function checkApiErrorCooldown(
  dedupeKey: string,
  cooldownSeconds: number
): { shouldSend: boolean; suppressedCount: number } {
  const now = Date.now();
  const cooldownMs = Math.max(10, cooldownSeconds) * 1000;

  if (apiErrorCooldownMap.size >= MAX_COOLDOWN_ENTRIES) {
    for (const [k, entry] of apiErrorCooldownMap.entries()) {
      if (now - entry.lastSentAt > cooldownMs * 2) {
        apiErrorCooldownMap.delete(k);
      }
    }
    if (apiErrorCooldownMap.size >= MAX_COOLDOWN_ENTRIES) {
      const oldestKey = apiErrorCooldownMap.keys().next().value;
      if (oldestKey) apiErrorCooldownMap.delete(oldestKey);
    }
  }

  const existing = apiErrorCooldownMap.get(dedupeKey);
  if (existing && now - existing.lastSentAt < cooldownMs) {
    existing.suppressedCount += 1;
    return { shouldSend: false, suppressedCount: existing.suppressedCount };
  }

  const previousSuppressed = existing?.suppressedCount ?? 0;
  apiErrorCooldownMap.set(dedupeKey, {
    lastSentAt: now,
    suppressedCount: 0,
  });
  return { shouldSend: true, suppressedCount: previousSuppressed };
}

async function resolvePortalUrlAndBrand(relativePath?: string): Promise<{
  brandName: string;
  buttonUrl: string | null;
}> {
  const envBase = (process.env.NEXT_PUBLIC_APP_URL ?? "")
    .trim()
    .replace(/\/+$/, "");

  const buildUrl = (base: string): string | null => {
    if (!relativePath || !base) return null;
    const normalizedPath = relativePath.startsWith("/")
      ? relativePath
      : `/${relativePath}`;
    return `${base}${normalizedPath}`;
  };

  try {
    const reportCfg = await getReportEmailSettingConfig();
    const brandName = reportCfg.brand_name?.trim() || "Spark The Present";
    const base =
      reportCfg.portal_base_url?.trim().replace(/\/+$/, "") || envBase;
    return { brandName, buttonUrl: buildUrl(base) };
  } catch {
    return { brandName: "Spark The Present", buttonUrl: buildUrl(envBase) };
  }
}

function formatVietnamNow(): string {
  return `${formatDate(new Date(), "HH:mm:ss dd/MM/yyyy")} (GMT+7)`;
}

function formatDurationText(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs < 1000) {
    return `${Math.max(0, Math.round(durationMs))}ms`;
  }
  return `${(durationMs / 1000).toFixed(1)}s`;
}

export interface NotifyTelegramApi500Params {
  method?: string;
  path?: string;
  query?: string;
  statusCode?: number;
  userMessage?: string;
  cause?: unknown;
  callSiteStack?: string;
  source?: "api_error" | "unhandled_request";
  routeType?: string;
  actorLabel?: string | null;
}

const NEXT_INTERNAL_NON_ALERT_PATTERNS = [
  "needs to bail out of prerendering",
  "during prerendering, fetch() rejects",
  "dynamic_server_usage",
  "next_prerender_interrupted",
  "next_redirect",
  "next_not_found",
];

function isNextInternalBailoutError(cause: unknown): boolean {
  if (!cause) return false;
  let text = "";
  if (cause instanceof Error) {
    const rec = cause as unknown as Record<string, unknown>;
    text = `${cause.message} ${String(rec.digest ?? "")}`;
  } else if (typeof cause === "object") {
    const rec = cause as Record<string, unknown>;
    text = `${String(rec.message ?? "")} ${String(rec.digest ?? "")}`;
  } else {
    text = String(cause);
  }
  const lower = text.toLowerCase();
  return NEXT_INTERNAL_NON_ALERT_PATTERNS.some((p) => lower.includes(p));
}

/**
 * 1. Cảnh báo lỗi hệ thống API HTTP 500 hoặc Unhandled Server Crash
 */
export async function notifyTelegramApi500(
  params: NotifyTelegramApi500Params
): Promise<void> {
  try {
    // Tuyệt đối không gửi cảnh báo trong lúc Next.js đang build / prerender
    if (process.env.NEXT_PHASE === "phase-production-build") {
      return;
    }

    if (isNextInternalBailoutError(params.cause)) {
      return;
    }

    const creds = getTelegramEnvCredentials();
    if (!creds.isConfigured) {
      return;
    }

    const config = await getTelegramSettingConfig();
    if (!config.enabled || !config.notify_api_500) {
      return;
    }

    if (
      config.ignore_dev_api_errors &&
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    const method = (params.method || "API").toUpperCase();
    const path = params.path || "(không xác định đường dẫn)";
    const statusCode = params.statusCode ?? 500;
    const extracted = extractCauseDetails(params.cause, params.callSiteStack);

    const normalizedCauseForKey = (
      extracted.rootMessage ||
      params.userMessage ||
      "unknown"
    ).slice(0, 120);
    const dedupeKey = `${method}:${path}:${normalizedCauseForKey}`;
    const cooldown = checkApiErrorCooldown(
      dedupeKey,
      config.error_cooldown_seconds
    );

    if (!cooldown.shouldSend) {
      return;
    }

    const { brandName, buttonUrl } = await resolvePortalUrlAndBrand(
      AppRoutes.TEACHER.AUDIT_LOGS
    );

    const badge =
      params.source === "unhandled_request"
        ? `💥 <b>[SERVER CRASH ${statusCode}]</b>`
        : `🚨 <b>[API ${statusCode}] LỖI MÁY CHỦ</b>`;

    const endpointDisplay = params.query ? `${path}${params.query}` : path;
    const lines: string[] = [
      `${badge} — <b>${escapeTelegramHtml(brandName)}</b>`,
      "",
      `• <b>Endpoint:</b> <code>${escapeTelegramHtml(method)} ${escapeTelegramHtml(truncatePlainText(endpointDisplay, 220))}</code>`,
      `• <b>Thời gian:</b> ${escapeTelegramHtml(formatVietnamNow())}`,
    ];

    if (params.routeType) {
      lines.push(`• <b>Ngữ cảnh:</b> <code>${escapeTelegramHtml(params.routeType)}</code>`);
    }

    if (params.actorLabel) {
      lines.push(`• <b>Người gọi:</b> <code>${escapeTelegramHtml(params.actorLabel)}</code>`);
    }

    if (params.userMessage) {
      lines.push(
        `• <b>Thông báo trả client:</b> ${escapeTelegramHtml(truncatePlainText(params.userMessage, 300))}`
      );
    }

    if (extracted.rootMessage) {
      const codeSuffix = extracted.errorCode ? ` [${extracted.errorCode}]` : "";
      lines.push(
        `• <b>Nguyên nhân gốc${escapeTelegramHtml(codeSuffix)}:</b>\n<pre>${escapeTelegramHtml(truncatePlainText(extracted.rootMessage, 700))}</pre>`
      );
    }

    if (extracted.details) {
      lines.push(
        `• <b>Chi tiết DB:</b> <code>${escapeTelegramHtml(truncatePlainText(extracted.details, 300))}</code>`
      );
    }

    if (extracted.hint) {
      lines.push(
        `• <b>Gợi ý DB:</b> ${escapeTelegramHtml(truncatePlainText(extracted.hint, 200))}`
      );
    }

    if (extracted.location) {
      lines.push(
        `• <b>Vị trí nguồn:</b> <code>${escapeTelegramHtml(truncatePlainText(extracted.location, 220))}</code>`
      );
    }

    if (extracted.stackSnippet) {
      lines.push(
        `• <b>Stack rút gọn:</b>\n<pre>${escapeTelegramHtml(truncatePlainText(extracted.stackSnippet, 800))}</pre>`
      );
    }

    if (cooldown.suppressedCount > 0) {
      lines.push(
        `• <b>Gom trùng:</b> Lỗi này đã lặp lại <b>+${cooldown.suppressedCount} lần</b> trong ${config.error_cooldown_seconds}s qua.`
      );
    }

    const buttons: TelegramInlineButton[] = buttonUrl
      ? [{ text: "🔗 Mở Nhật ký hệ thống", url: buttonUrl }]
      : [];

    const result = await sendTelegramMessage({
      botToken: creds.botToken,
      chatId: creds.chatId,
      messageThreadId: creds.messageThreadId,
      disableNotification: config.disable_notification,
      text: lines.join("\n"),
      buttons,
    });

    if (!result.ok) {
      console.error(
        "[TelegramNotifier] Gửi cảnh báo API 500 thất bại:",
        result.errorMessage
      );
    }
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "[TelegramNotifier] Ngoại lệ tại notifyTelegramApi500:",
      sanitizeSensitiveText(error.message)
    );
  }
}

export interface NotifyTelegramCronParams {
  jobName: string;
  triggerType?: "cron" | "manual";
  status: "success" | "partial" | "failed";
  summary: string;
  errorMessage?: string | null;
  affectedCount: number;
  failedCount?: number;
  durationMs: number;
}

/**
 * 2. Thông báo kết quả thực thi toàn bộ Cronjob (Lỗi / Lỗi một phần / Hoàn tất có xử lý dữ liệu)
 */
export async function notifyTelegramCronEvent(
  params: NotifyTelegramCronParams
): Promise<void> {
  try {
    const creds = getTelegramEnvCredentials();
    if (!creds.isConfigured) {
      return;
    }

    const config = await getTelegramSettingConfig();
    if (!config.enabled) {
      return;
    }

    const isError = params.status === "failed" || params.status === "partial";
    const isSuccessWithWork =
      params.status === "success" && params.affectedCount > 0;

    if (isError && !config.notify_cron_errors) {
      return;
    }
    if (!isError && (!isSuccessWithWork || !config.notify_cron_success)) {
      return;
    }

    const { brandName, buttonUrl } = await resolvePortalUrlAndBrand(
      AppRoutes.TEACHER.AUDIT_LOGS
    );

    const jobLabel = CRON_JOB_LABELS[params.jobName] ?? params.jobName;
    const header =
      params.status === "failed"
        ? `🔴 <b>[CRON FAILED]</b> ${escapeTelegramHtml(jobLabel)}`
        : params.status === "partial"
        ? `🟠 <b>[CRON PARTIAL]</b> ${escapeTelegramHtml(jobLabel)}`
        : `🟢 <b>[CRON DONE]</b> ${escapeTelegramHtml(jobLabel)}`;

    const triggerLabel =
      params.triggerType === "manual" ? "Thủ công (Admin)" : "Tự động (Cron)";

    const lines: string[] = [
      `${header} — <b>${escapeTelegramHtml(brandName)}</b>`,
      "",
      `• <b>Job:</b> <code>${escapeTelegramHtml(params.jobName)}</code>`,
      `• <b>Nguồn chạy:</b> ${escapeTelegramHtml(triggerLabel)} • <b>Thời lượng:</b> ${escapeTelegramHtml(formatDurationText(params.durationMs))}`,
      `• <b>Thời gian:</b> ${escapeTelegramHtml(formatVietnamNow())}`,
      `• <b>Kết quả:</b> Đã xử lý <b>${params.affectedCount}</b> • Lỗi <b>${params.failedCount ?? 0}</b>`,
      `• <b>Tóm tắt:</b> ${escapeTelegramHtml(truncatePlainText(params.summary, 450))}`,
    ];

    if (params.errorMessage) {
      lines.push(
        `• <b>Nguyên nhân lỗi:</b>\n<pre>${escapeTelegramHtml(truncatePlainText(params.errorMessage, 900))}</pre>`
      );
    }

    const buttons: TelegramInlineButton[] = buttonUrl
      ? [{ text: "🔗 Xem Nhật ký Cronjob", url: buttonUrl }]
      : [];

    const result = await sendTelegramMessage({
      botToken: creds.botToken,
      chatId: creds.chatId,
      messageThreadId: creds.messageThreadId,
      disableNotification: config.disable_notification,
      text: lines.join("\n"),
      buttons,
    });

    if (!result.ok) {
      console.error(
        `[TelegramNotifier] Gửi thông báo Cron [${params.jobName}] thất bại:`,
        result.errorMessage
      );
    }
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "[TelegramNotifier] Ngoại lệ tại notifyTelegramCronEvent:",
      sanitizeSensitiveText(error.message)
    );
  }
}

/**
 * 3. Cảnh báo khi Trợ lý AI chấm bài lỗi hết lượt tự động thử lại
 */
export async function notifyTelegramAiGradingFailed(params: {
  studentName: string;
  className: string;
  missionTitle: string;
  targetUrl: string;
}): Promise<void> {
  try {
    const creds = getTelegramEnvCredentials();
    if (!creds.isConfigured) {
      return;
    }

    const config = await getTelegramSettingConfig();
    if (!config.enabled || !config.notify_ai_grading_failed) {
      return;
    }

    const { brandName, buttonUrl } = await resolvePortalUrlAndBrand(
      params.targetUrl
    );

    const lines = [
      `🤖 <b>[AI CHẤM BÀI LỖI]</b> — <b>${escapeTelegramHtml(brandName)}</b>`,
      "",
      `• <b>Học sinh:</b> ${escapeTelegramHtml(params.studentName)} (${escapeTelegramHtml(params.className)})`,
      `• <b>Bài tập:</b> ${escapeTelegramHtml(truncatePlainText(params.missionTitle, 200))}`,
      `• <b>Thời gian:</b> ${escapeTelegramHtml(formatVietnamNow())}`,
      `• <b>Trạng thái:</b> Đã hết lượt chấm lại tự động — cần giáo viên kiểm tra và chấm tay.`,
    ];

    const buttons: TelegramInlineButton[] = buttonUrl
      ? [{ text: "🔗 Mở bài nộp cần chấm", url: buttonUrl }]
      : [];

    await sendTelegramMessage({
      botToken: creds.botToken,
      chatId: creds.chatId,
      messageThreadId: creds.messageThreadId,
      disableNotification: config.disable_notification,
      text: lines.join("\n"),
      buttons,
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "[TelegramNotifier] Ngoại lệ tại notifyTelegramAiGradingFailed:",
      sanitizeSensitiveText(error.message)
    );
  }
}

/**
 * 4. Thông báo sự kiện vận hành quan trọng (tùy chọn bật): Yêu cầu đổi quà mới, Chốt sổ BXH tháng
 */
export async function notifyTelegramBusinessEvent(params: {
  title: string;
  lines: string[];
  targetUrl?: string;
  buttonText?: string;
}): Promise<void> {
  try {
    const creds = getTelegramEnvCredentials();
    if (!creds.isConfigured) {
      return;
    }

    const config = await getTelegramSettingConfig();
    if (!config.enabled || !config.notify_business_events) {
      return;
    }

    const { brandName, buttonUrl } = await resolvePortalUrlAndBrand(
      params.targetUrl
    );

    const textLines = [
      `📌 <b>${escapeTelegramHtml(params.title)}</b> — <b>${escapeTelegramHtml(brandName)}</b>`,
      "",
      ...params.lines.map((line) => `• ${escapeTelegramHtml(truncatePlainText(line, 300))}`),
      `• <b>Thời gian:</b> ${escapeTelegramHtml(formatVietnamNow())}`,
    ];

    const buttons: TelegramInlineButton[] = buttonUrl
      ? [{ text: params.buttonText || "🔗 Xem chi tiết", url: buttonUrl }]
      : [];

    await sendTelegramMessage({
      botToken: creds.botToken,
      chatId: creds.chatId,
      messageThreadId: creds.messageThreadId,
      disableNotification: config.disable_notification,
      text: textLines.join("\n"),
      buttons,
    });
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error(
      "[TelegramNotifier] Ngoại lệ tại notifyTelegramBusinessEvent:",
      sanitizeSensitiveText(error.message)
    );
  }
}
