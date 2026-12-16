import {
  AiGradingErrorType,
  AiGradingSeverity,
  ALL_AI_GRADING_ERROR_TYPES,
  AutoApproveOperator,
} from "@/constants";
import { AiThinkingMode } from "@/types/systemConfig";

export interface AiRawErrorItem {
  line?: number;
  studentText?: string;
  correction?: string;
  type?: AiGradingErrorType;
  severity?: AiGradingSeverity;
  explanation?: string;
}

export interface AiGradingRawResponse {
  readable?: boolean;
  unreadableReason?: string | null;
  possiblyTruncated?: boolean;
  transcribedText?: string;
  uncertainties?: string[];
  errors?: AiRawErrorItem[];
  totalQuestions?: number;
  correctCount?: number;
  score?: number;
  isFullScore?: boolean;
  overallComment?: string;
  suggestedRevision?: string;
  comment?: string;
  feedback?: string;
  [key: string]: unknown;
}

interface OpenAiChoice {
  message?: {
    content?: string | null;
  };
  finish_reason?: string;
}

interface OpenAiUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
}

interface OpenAiResponse {
  choices?: OpenAiChoice[];
  usage?: OpenAiUsage;
  error?: {
    message?: string;
  };
  message?: string;
  raw?: string;
}

interface AiCallResult {
  ok: boolean;
  status: number;
  content: string;
  finish: string | undefined;
  ms: number;
  usage: OpenAiUsage | null;
  rawError: string | null;
}

type UserContentItem =
  | { type: "text"; text: string }
  | {
      type: "image_url";
      image_url: { url: string; detail?: "auto" | "low" | "high" };
    };

interface ChatCompletionPayload {
  model: string;
  messages: { role: string; content: UserContentItem[] }[];
  max_tokens: number;
  temperature?: number;
  seed?: number;
  response_format?: { type: string };
  reasoning_effort?: string;
  thinking_budget?: number;
  thinking?: { type: string };
}

const DEFAULT_AI_SEED = 42;

/**
 * Chuẩn hóa URL endpoint OpenAI-compatible (`/v1/chat/completions`)
 */
export function normalizeAiEndpoint(url: string): string {
  const trimmed = url.trim();
  if (trimmed.endsWith("/v1") || trimmed.endsWith("/v1/")) {
    return trimmed.replace(/\/+$/, "") + "/chat/completions";
  }

  if (
    (trimmed.includes("oxionai.com") ||
      trimmed.includes("openai.com") ||
      trimmed.includes("api.xah.io")) &&
    !trimmed.includes("/chat/completions")
  ) {
    if (trimmed.endsWith("/v1")) {
      return trimmed + "/chat/completions";
    }
    return trimmed.replace(/\/+$/, "") + "/v1/chat/completions";
  }

  return trimmed;
}

/**
 * Bóc tách an toàn JSON từ phản hồi AI (loại bỏ `<think>`, markdown fence và xuống dòng thô)
 */
function extractJson<T = AiGradingRawResponse>(
  content: string
): T | null {
  if (!content) return null;
  const cleaned = content
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<thought>[\s\S]*?<\/thought>/gi, "")
    .replace(/```(?:json)?/gi, "")
    .trim();

  const startIdx = cleaned.indexOf("{");
  const endIdx = cleaned.lastIndexOf("}");
  if (startIdx === -1 || endIdx <= startIdx) return null;

  const rawJson = cleaned.slice(startIdx, endIdx + 1);

  try {
    return JSON.parse(rawJson) as T;
  } catch {
    // Fallback xử lý ký tự xuống dòng chưa escape trong chuỗi JSON
  }

  try {
    const sanitized = rawJson.replace(
      /(?<=:\s*"[\s\S]*?)\n(?=[\s\S]*?")/g,
      "\\n"
    );
    return JSON.parse(sanitized) as T;
  } catch {
    return null;
  }
}

/**
 * Làm sạch văn bản chép tay phòng trường hợp AI chèn lời dẫn độc thoại
 */
export function cleanStudentTranscribedText(rawText: string): string {
  if (!rawText) return "";
  const text = rawText.trim();

  const verbatimMatch = text.match(
    /(?:transcription should be verbatim|transcription should be|transcribed text is|transcription:)\s*[:\-]?\s*["“]([\s\S]*?)["”]/i
  );
  if (verbatimMatch && verbatimMatch[1] && verbatimMatch[1].trim().length > 30) {
    return verbatimMatch[1].replace(/~~.*?~~/g, "").trim();
  }

  const reasoningPhrases = [
    /^reading the handwritten/i,
    /^wait,\b/i,
    /^actually\b/i,
    /^hmm,\b/i,
    /^the circled word\b/i,
    /^also there's\b/i,
    /^it says\b/i,
    /^so the transcription\b/i,
    /^let me\b/i,
    /^the student wrote\b/i,
    /^from the image\b/i,
    /^i can see\b/i,
    /^line \d+:/i,
    /^the image shows\b/i,
  ];

  const lines = text.split("\n");
  const filtered = lines.filter((line) => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    return !reasoningPhrases.some((pattern) => pattern.test(trimmed));
  });

  return (filtered.length > 0 ? filtered.join("\n") : text)
    .replace(/~~.*?~~/g, "")
    .trim();
}

/**
 * Tính điểm tự luận theo danh sách lỗi và mức trừ điểm cấu hình (thang 10, làm tròn 0.5)
 */
export function computeSubjectiveScore(
  errors: readonly { severity: AiGradingSeverity }[],
  majorPenalty: number = 1,
  minorPenalty: number = 0.5
): number {
  const penalty = errors.reduce(
    (sum, item) =>
      sum +
      (item.severity === AiGradingSeverity.MAJOR ? majorPenalty : minorPenalty),
    0
  );
  const clamped = Math.max(0, Math.min(10, 10 - penalty));
  return Math.round(clamped * 2) / 2;
}

/**
 * Quy đổi xu đề xuất cho bài tự luận theo khoảng [minCoins, maxCoins]
 */
export function computeSubjectiveCoins(
  score: number,
  minCoins: number,
  maxCoins: number
): number {
  return Math.round(minCoins + ((maxCoins - minCoins) * score) / 10);
}

/**
 * Quy đổi xu cho bài minh chứng ứng dụng (`platform_proof`):
 * - Đúng hết 100%: maxCoins
 * - Đúng một phần (> 0): minCoins
 * - 0 câu đúng: 0 xu
 */
export function computePlatformProofCoins(
  correctCount: number,
  totalQuestions: number,
  minCoins: number,
  maxCoins: number
): number {
  if (correctCount >= totalQuestions && totalQuestions > 0) {
    return maxCoins;
  }
  if (correctCount > 0) {
    return minCoins;
  }
  return 0;
}

/**
 * Kiểm tra điểm số có đạt điều kiện tự động duyệt của bài tập hay không
 */
export function matchesAutoApproveThreshold(
  score: number,
  operator: AutoApproveOperator,
  minScore: number
): boolean {
  if (operator === "gt") {
    return score > minScore;
  }
  return score >= minScore;
}

const NO_ERROR_CORRECTION_RE =
  /^(?:\(?\s*(?:không\s+(?:có\s+|cần\s+)?(?:sửa|lỗi)|đúng\s+(?:rồi|ngữ\s+pháp)|no\s+errors?|none)\s*\)?)[.,!;]*$/i;

const NO_ERROR_EXPLANATION_RE =
  /^(?:(?:câu|đoạn|chỗ|từ|bài)\s+(?:này\s+)?)?(?:đã\s+)?(?:đúng(?:\s+ngữ\s+pháp|\s+chính\s+tả)?|chính\s+xác|không\s+(?:có\s+|bị\s+)?lỗi(?:\s+nào)?|không\s+sai|no\s+(?:grammar\s+)?errors?|no\s+mistakes?|correct\s+as\s+written)[.,!;\s]*$/i;

/**
 * Loại bỏ các mục lỗi giả do AI tự tạo nhầm cho câu đã đúng
 * (ví dụ `studentText === correction` hoặc `explanation` xác nhận "không có lỗi")
 */
export function isValidAiErrorItem(err: AiRawErrorItem): boolean {
  const collapseSpaces = (value: unknown) =>
    typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";

  const studentText = collapseSpaces(err.studentText);
  const correctionText = collapseSpaces(err.correction);
  const explanationText = collapseSpaces(err.explanation);

  if (!studentText && !correctionText) {
    return false;
  }

  if (studentText && studentText === correctionText) {
    return false;
  }

  if (correctionText && NO_ERROR_CORRECTION_RE.test(correctionText)) {
    return false;
  }

  if (
    !correctionText &&
    explanationText &&
    NO_ERROR_EXPLANATION_RE.test(explanationText)
  ) {
    return false;
  }

  return true;
}

/**
 * Chuẩn hóa danh sách tiêu chí bắt lỗi (`grading_focus`) hợp lệ của bài tập
 */
export function resolveAllowedFocusTypes(
  rawFocus: unknown
): AiGradingErrorType[] {
  if (!Array.isArray(rawFocus)) return [];
  const unique = new Set<AiGradingErrorType>();
  for (const item of rawFocus) {
    if (
      typeof item === "string" &&
      ALL_AI_GRADING_ERROR_TYPES.includes(item as AiGradingErrorType)
    ) {
      unique.add(item as AiGradingErrorType);
    }
  }
  return Array.from(unique);
}

/**
 * Chuẩn hóa loại lỗi về Postgres ENUM `ai_error_type`
 */
export function normalizeAiErrorType(rawType: unknown): AiGradingErrorType {
  if (
    typeof rawType === "string" &&
    ALL_AI_GRADING_ERROR_TYPES.includes(rawType as AiGradingErrorType)
  ) {
    return rawType as AiGradingErrorType;
  }
  return AiGradingErrorType.GRAMMAR;
}

/**
 * Chuẩn hóa mức độ lỗi về Postgres ENUM `ai_error_severity`
 */
export function normalizeAiSeverity(rawSeverity: unknown): AiGradingSeverity {
  return rawSeverity === AiGradingSeverity.MAJOR
    ? AiGradingSeverity.MAJOR
    : AiGradingSeverity.MINOR;
}

/**
 * Tải danh sách ảnh từ Cloudflare R2 và chuyển sang `data:<mime>;base64,...`
 */
export async function fetchR2ImagesAsBase64(
  imageUrls: readonly string[],
  timeoutPerImageMs: number = 15_000
): Promise<string[]> {
  const targets = imageUrls.slice(0, 10).filter(Boolean);
  if (targets.length === 0) {
    throw new Error("Bài nộp không có ảnh hợp lệ để gửi AI chấm.");
  }

  return Promise.all(
    targets.map(async (url, idx) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutPerImageMs);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(
            `Không tải được ảnh #${idx + 1} từ lưu trữ (HTTP ${res.status}).`
          );
        }
        const arrayBuffer = await res.arrayBuffer();
        const contentType =
          res.headers.get("content-type")?.split(";")[0].trim() || "image/webp";
        const base64 = Buffer.from(arrayBuffer).toString("base64");
        return `data:${contentType};base64,${base64}`;
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        if (error.name === "AbortError") {
          throw new Error(`Tải ảnh #${idx + 1} từ lưu trữ bị quá thời gian.`);
        }
        throw error;
      } finally {
        clearTimeout(timer);
      }
    })
  );
}

/**
 * Gọi AI Endpoint 1 lần với AbortController timeout (KHÔNG đọc reasoning_content)
 */
async function callAiEndpointOnce(
  payload: object,
  url: string,
  apiKey: string,
  timeoutMs: number = 90_000
): Promise<AiCallResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startTime = Date.now();

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) StudentCoinPortal/1.0",
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const responseText = await res.text();
    let json: OpenAiResponse | null = null;
    try {
      json = JSON.parse(responseText) as OpenAiResponse;
    } catch {
      json = { raw: responseText };
    }

    const choice = json?.choices?.[0];

    return {
      ok: res.ok,
      status: res.status,
      content: choice?.message?.content ?? "",
      finish: choice?.finish_reason,
      ms: Date.now() - startTime,
      usage: json?.usage ?? null,
      rawError: !res.ok
        ? json?.error?.message ||
          json?.message ||
          responseText ||
          `Mã lỗi ${res.status}`
        : null,
    };
  } catch (err: unknown) {
    const errorObj = err instanceof Error ? err : new Error(String(err));
    const isAborted =
      errorObj.name === "AbortError" ||
      errorObj.message.toLowerCase().includes("aborted");

    const errorWithCause = err as {
      cause?: { message?: string; code?: string } | string;
    };
    const causeMsg =
      typeof errorWithCause?.cause === "object" &&
      errorWithCause.cause !== null
        ? errorWithCause.cause.message || errorWithCause.cause.code || ""
        : typeof errorWithCause?.cause === "string"
          ? errorWithCause.cause
          : "";
    const detailedErrMsg = causeMsg
      ? `${errorObj.message} (${causeMsg})`
      : errorObj.message || "Lỗi mạng khi kết nối AI Server";

    return {
      ok: false,
      status: isAborted ? 504 : 502,
      content: "",
      finish: "error",
      ms: Date.now() - startTime,
      usage: null,
      rawError: isAborted
        ? `AI Server phản hồi quá lâu (Timeout sau ${Math.round(timeoutMs / 1000)}s).`
        : `Lỗi kết nối tới AI Endpoint: ${detailedErrMsg}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface CallAiCompletionParams {
  apiUrl: string;
  apiKey: string;
  model: string;
  promptText: string;
  imageUrls: readonly string[];
  maxTokens: number;
  temperature?: number;
  thinkingMode?: AiThinkingMode;
  timeoutMs?: number;
}

export interface CallAiCompletionOutput {
  success: boolean;
  data: AiGradingRawResponse | null;
  rawResult: AiCallResult;
  attempt: number;
  errorMessage: string | null;
}

/**
 * Gọi AI Chat Completions (tối đa 2 lần thử, tự động bỏ `response_format` ở lần 2
 * và chèn jittered backoff 1.5s–3.5s nếu gặp rate-limit 429 hoặc lỗi 5xx)
 */
export async function callAiChatCompletionWithRetry({
  apiUrl,
  apiKey,
  model,
  promptText,
  imageUrls,
  maxTokens,
  temperature,
  thinkingMode = "off",
  timeoutMs = 90_000,
}: CallAiCompletionParams): Promise<CallAiCompletionOutput> {
  const targetUrl = normalizeAiEndpoint(apiUrl);
  const chosenModel = model.trim() || "gpt-4o";

  const userContent: UserContentItem[] = [{ type: "text", text: promptText }];
  for (const imgUrl of imageUrls) {
    userContent.push({
      type: "image_url",
      image_url: { url: imgUrl, detail: "high" },
    });
  }

  const isReasoningModel = /3\.7|o1|o3|r1|reason|thinking|high|low/i.test(
    chosenModel
  );

  const basePayload: ChatCompletionPayload = {
    model: chosenModel,
    messages: [{ role: "user", content: userContent }],
    max_tokens: maxTokens,
    seed: DEFAULT_AI_SEED,
    response_format: { type: "json_object" },
  };

  if (typeof temperature === "number" && Number.isFinite(temperature)) {
    basePayload.temperature = temperature;
  }

  if (thinkingMode === "off" && isReasoningModel) {
    basePayload.reasoning_effort = "low";
    basePayload.thinking_budget = 0;
    basePayload.thinking = { type: "disabled" };
  } else if (thinkingMode === "low" && isReasoningModel) {
    basePayload.reasoning_effort = "low";
    basePayload.thinking_budget = 1024;
  } else if (thinkingMode === "high" && isReasoningModel) {
    basePayload.reasoning_effort = "high";
  }

  let lastResult: AiCallResult = {
    ok: false,
    status: 500,
    content: "",
    finish: "error",
    ms: 0,
    usage: null,
    rawError: "Chưa thực hiện gọi AI.",
  };

  for (let attempt = 1; attempt <= 2; attempt++) {
    const currentPayload: ChatCompletionPayload =
      attempt === 2
        ? {
            model: chosenModel,
            messages: [{ role: "user", content: userContent }],
            max_tokens: maxTokens,
            ...(typeof temperature === "number" && Number.isFinite(temperature)
              ? { temperature }
              : {}),
          }
        : basePayload;

    const r = await callAiEndpointOnce(
      currentPayload,
      targetUrl,
      apiKey,
      timeoutMs
    );
    lastResult = r;

    if (!r.ok) {
      if (r.status === 401 || attempt === 2) {
        break;
      }
      if (r.status === 429 || r.status >= 500) {
        const jitterMs = 1500 + Math.floor(Math.random() * 2000);
        await sleep(jitterMs);
      }
      continue;
    }

    const parsed = r.finish === "length" ? null : extractJson(r.content);
    if (parsed && typeof parsed.readable === "boolean") {
      return {
        success: true,
        data: parsed,
        rawResult: r,
        attempt,
        errorMessage: null,
      };
    }

    lastResult = {
      ...r,
      ok: false,
      rawError:
        r.finish === "length"
          ? `Phản hồi AI bị cắt do vượt giới hạn max_tokens (${maxTokens}).`
          : "AI trả về dữ liệu không đúng định dạng JSON hợp lệ.",
    };
  }

  return {
    success: false,
    data: null,
    rawResult: lastResult,
    attempt: 2,
    errorMessage:
      lastResult.rawError ||
      "AI không thể phân tích bài làm từ ảnh này. Vui lòng thử lại hoặc chấm tay.",
  };
}
