import { headers } from "next/headers";
import { after, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth/jwt";
import {
  isTelegramApi500Active,
  notifyTelegramApi500,
} from "@/lib/telegram/telegramNotifier";
import { ApiResponse, HttpStatus, HttpStatusCode } from "@/types/api";

export interface ApiErrorAlertMeta {
  /** Lỗi gốc (Error, Supabase PostgrestError, v.v.) để gửi nguyên nhân chi tiết về Telegram */
  cause?: unknown;
  /** Bỏ qua cảnh báo Telegram (dùng khi Cronjob đã gửi cảnh báo chi tiết qua logCronExecution) */
  skipTelegramAlert?: boolean;
  /** Ghi đè method/path nếu route muốn khai báo tường minh */
  method?: string;
  path?: string;
}

/**
 * Tạo phản hồi thành công chuẩn cho API Route
 * - Mặc định statusCode là HttpStatus.OK (200), không cần truyền thủ công
 *
 * @param data Dữ liệu trả về
 * @param message Thông điệp kèm theo (tùy chọn)
 * @param statusCode Mã trạng thái HTTP (mặc định 200)
 */
export function apiSuccess<T>(
  data: T,
  message?: string,
  statusCode: HttpStatusCode = HttpStatus.OK
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      statusCode,
      data,
      message,
    },
    { status: statusCode }
  );
}

function scheduleServerErrorTelegramAlert(params: {
  userMessage: string;
  statusCode: HttpStatusCode;
  callSiteStack?: string;
  meta?: ApiErrorAlertMeta;
}): void {
  const runAlert = async () => {
    let method = params.meta?.method;
    let path = params.meta?.path;
    let query: string | undefined;
    let actorLabel: string | null = null;

    try {
      const reqHeaders = await headers();
      if (!method) method = reqHeaders.get("x-portal-method") ?? undefined;
      if (!path) path = reqHeaders.get("x-portal-path") ?? undefined;
      query = reqHeaders.get("x-portal-query") ?? undefined;
    } catch {
      // Bỏ qua nếu gọi ngoài request context
    }

    try {
      const session = await getAuthSession();
      if (session?.userId) {
        const shortId = session.userId.slice(0, 8);
        actorLabel = `${session.role} (${shortId}...)`;
      }
    } catch {
      // Không để lỗi đọc session cản trở cảnh báo lỗi 500
    }

    await notifyTelegramApi500({
      method,
      path,
      query,
      statusCode: params.statusCode,
      userMessage: params.userMessage,
      cause: params.meta?.cause,
      callSiteStack: params.callSiteStack,
      source: "api_error",
      actorLabel,
    });
  };

  try {
    after(runAlert);
  } catch {
    // Fallback an toàn nếu gọi ngoài Next.js request lifecycle
    void runAlert();
  }
}

/**
 * Tạo phản hồi lỗi chuẩn cho API Route
 * - Mặc định statusCode là HttpStatus.INTERNAL_SERVER_ERROR (500)
 * - Tự động đẩy cảnh báo Telegram nền (qua Next.js `after()`) khi statusCode >= 500
 *
 * @param error Thông điệp lỗi trả về client
 * @param statusCode Mã trạng thái HTTP lỗi (mặc định 500)
 * @param data Dữ liệu bổ sung kèm theo lỗi (nếu có, ví dụ trạng thái khóa, số lần thử...)
 * @param meta Ngữ cảnh lỗi gốc (`cause`) hoặc cờ `skipTelegramAlert`
 */
export function apiError(
  error: string,
  meta: ApiErrorAlertMeta
): NextResponse<ApiResponse<never>>;
export function apiError(
  error: string,
  statusCode?: HttpStatusCode,
  data?: undefined,
  meta?: ApiErrorAlertMeta
): NextResponse<ApiResponse<never>>;
export function apiError<T>(
  error: string,
  statusCode: HttpStatusCode,
  data: T,
  meta?: ApiErrorAlertMeta
): NextResponse<ApiResponse<T>>;
export function apiError<T = never>(
  error: string,
  statusCodeOrMeta?: HttpStatusCode | ApiErrorAlertMeta,
  data?: T,
  meta?: ApiErrorAlertMeta
): NextResponse<ApiResponse<T>> {
  const isMetaSecondArg =
    typeof statusCodeOrMeta === "object" && statusCodeOrMeta !== null;
  const resolvedStatusCode: HttpStatusCode = isMetaSecondArg
    ? HttpStatus.INTERNAL_SERVER_ERROR
    : (statusCodeOrMeta ?? HttpStatus.INTERNAL_SERVER_ERROR);
  const resolvedMeta: ApiErrorAlertMeta | undefined = isMetaSecondArg
    ? statusCodeOrMeta
    : meta;

  if (
    resolvedStatusCode >= HttpStatus.INTERNAL_SERVER_ERROR &&
    !resolvedMeta?.skipTelegramAlert &&
    isTelegramApi500Active()
  ) {
    const callSiteStack = new Error().stack;
    scheduleServerErrorTelegramAlert({
      userMessage: error,
      statusCode: resolvedStatusCode,
      callSiteStack,
      meta: resolvedMeta,
    });
  }

  return NextResponse.json(
    {
      success: false,
      statusCode: resolvedStatusCode,
      error,
      ...(data !== undefined ? { data } : {}),
    },
    { status: resolvedStatusCode }
  );
}
