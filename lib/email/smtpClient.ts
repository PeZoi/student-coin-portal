import nodemailer from "nodemailer";

export interface SmtpEmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface SendSmtpEmailParams {
  to: string[];
  subject: string;
  html: string;
  fromName?: string;
  attachments?: SmtpEmailAttachment[];
}

export interface SendSmtpEmailResult {
  messageId: string;
  accepted: string[];
  rejected: string[];
}

interface SmtpErrorLike {
  code?: string;
  responseCode?: number;
  message?: string;
}

const TRANSIENT_SMTP_CODES = new Set([
  "ETIMEDOUT",
  "ECONNRESET",
  "ECONNREFUSED",
  "EAI_AGAIN",
  "ESOCKET",
  "ENOTFOUND",
]);

const TRANSIENT_RESPONSE_CODES = new Set([421, 450, 451, 452, 454]);
const MAX_SMTP_RETRIES = 2;
const RETRY_DELAYS_MS = [1500, 3000];

function isTransientSmtpError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const smtpErr = err as SmtpErrorLike;

  if (smtpErr.code && TRANSIENT_SMTP_CODES.has(smtpErr.code)) {
    return true;
  }
  if (
    typeof smtpErr.responseCode === "number" &&
    TRANSIENT_RESPONSE_CODES.has(smtpErr.responseCode)
  ) {
    return true;
  }
  const msg = (smtpErr.message ?? "").toLowerCase();
  return (
    msg.includes("timeout") ||
    msg.includes("temporarily unavailable") ||
    msg.includes("connection closed") ||
    msg.includes("socket")
  );
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getSmtpConfig() {
  const user = (process.env.SMTP_USER ?? "").trim();
  const pass = (process.env.SMTP_PASS ?? "").replace(/\s+/g, "").trim();
  const host = (process.env.SMTP_HOST ?? "").trim();
  const portRaw = Number(process.env.SMTP_PORT ?? "");
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 465;
  const defaultFromName = (process.env.SMTP_FROM_NAME ?? "").trim();

  if (!user || !pass) {
    throw new Error(
      "Thiếu cấu hình Gmail SMTP (SMTP_USER hoặc SMTP_PASS trong biến môi trường)."
    );
  }

  return { user, pass, host, port, defaultFromName };
}

function sanitizeDisplayName(name: string): string {
  return name.replace(/[\r\n"<>]/g, "").trim();
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

const SMTP_CONNECTION_TIMEOUT_MS = 10_000;
const SMTP_GREETING_TIMEOUT_MS = 10_000;
const SMTP_SOCKET_TIMEOUT_MS = 20_000;

/**
 * Gửi Email HTML (có hỗ trợ đính kèm file Buffer như .xlsx) qua Gmail SMTP bằng Nodemailer
 * - Tự động xóa khoảng trắng thừa trong App Password 16 ký tự
 * - Cấu hình timeout tường minh (10s connect / 20s socket) & đóng kết nối sạch trong finally
 * - Tự động retry tối đa 2 lần (1.5s -> 3s) nếu gặp lỗi mạng/SMTP tạm thời
 */
export async function sendSmtpEmail(
  params: SendSmtpEmailParams
): Promise<SendSmtpEmailResult> {
  const recipients = params.to.map((e) => e.trim()).filter(Boolean);
  if (recipients.length === 0) {
    throw new Error("Danh sách email người nhận không được để trống.");
  }

  const { user, pass, host, port, defaultFromName } = getSmtpConfig();

  const transporter = host
    ? nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
        connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
        greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
        socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
      })
    : nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
        connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
        greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
        socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
      });

  const displayName = sanitizeDisplayName(
    params.fromName || defaultFromName
  );
  const fromAddress = displayName ? `"${displayName}" <${user}>` : user;

  const mailOptions = {
    from: fromAddress,
    to: recipients,
    subject: sanitizeHeaderValue(params.subject),
    html: params.html,
    attachments: params.attachments?.map((att) => ({
      filename: sanitizeHeaderValue(att.filename),
      content: att.content,
      contentType:
        att.contentType ??
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    })),
  };

  let lastError: unknown = null;
  try {
    for (let attempt = 0; attempt <= MAX_SMTP_RETRIES; attempt += 1) {
      try {
        const info = await transporter.sendMail(mailOptions);
        const accepted = (info.accepted ?? []).map((item) => String(item));
        const rejected = (info.rejected ?? []).map((item) => String(item));

        return {
          messageId: info.messageId ?? "",
          accepted,
          rejected,
        };
      } catch (err: unknown) {
        lastError = err;
        const canRetry =
          attempt < MAX_SMTP_RETRIES && isTransientSmtpError(err);
        if (!canRetry) {
          throw err;
        }
        await waitMs(RETRY_DELAYS_MS[attempt] ?? 2000);
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error("Không thể gửi email qua Gmail SMTP.");
  } finally {
    transporter.close();
  }
}
