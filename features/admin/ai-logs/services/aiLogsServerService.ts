import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import {
  AiGradingErrorType,
  AiGradingLogStatusType,
  AiGradingSeverity,
  AiGradingTriggerSourceType,
  ALL_AI_GRADING_ERROR_TYPES,
  MissionSubmissionTypeValue,
} from "@/constants/missions";
import { formatDate } from "@/lib/date";
import { supabase } from "@/lib/supabase/db";
import { MaybeArray, unwrapFirst } from "@/lib/supabase/helpers";
import { normalizeStringList } from "@/lib/utils";
import { EMPTY_AI_LOGS_PAYLOAD } from "../constants";
import {
  AiErrorTypeDismissStat,
  AiLogDetailItem,
  AiLogListItem,
  AiLogsKpiSummary,
  AiLogsPagePayload,
  AiLogsQueryParams,
  AiLogsRangeFilter,
  DismissedAiErrorItem,
} from "../types";

interface AiLogListDbRow {
  id: string;
  submission_id: string | null;
  mission_id: string | null;
  student_id: string | null;
  student_name_snapshot: string | null;
  mission_title_snapshot: string | null;
  trigger_source: string;
  submission_type: string;
  status: string;
  model_name: string;
  thinking_mode: string;
  template_name_snapshot: string | null;
  image_count: number;
  http_status: number | null;
  attempt: number;
  duration_ms: number;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  readable: boolean | null;
  ai_score: number | null;
  correct_count: number | null;
  total_questions: number | null;
  errors_count: number;
  auto_approved: boolean;
  error_message: string | null;
  created_at: string;
}

interface AiLogDetailDbRow extends AiLogListDbRow {
  triggered_by: string | null;
  temperature: number | null;
  max_tokens: number | null;
  prompt_template_id: string | null;
  prompt_sent: string;
  proof_image_urls: unknown;
  raw_response_text: string | null;
  parsed_response: unknown;
  is_payload_purged: boolean;
}

interface RpcByTypeStatRow {
  error_type: string;
  total_count: number;
  dismissed_count: number;
}

interface RpcAiLogsStatsResponse {
  total_calls: number;
  completed_calls: number;
  unreadable_calls: number;
  failed_calls: number;
  avg_duration_ms: number;
  max_duration_ms: number;
  total_prompt_tokens: number;
  total_completion_tokens: number;
  total_tokens: number;
  avg_tokens_per_call: number;
  total_detected_errors: number;
  total_dismissed_errors: number;
  by_type: RpcByTypeStatRow[] | null;
}

interface JoinedSubmissionForErrorRow {
  id: string;
  mission_id: string;
  student_id: string;
  missions: MaybeArray<{ title: string | null }>;
  student: MaybeArray<{ full_name: string | null }>;
}

interface DismissedErrorDbRow {
  id: string;
  submission_id: string;
  line_number: number | null;
  student_text: string;
  correction_text: string;
  error_type: string;
  severity: string;
  explanation: string | null;
  dismissed_by: string | null;
  dismissed_at: string | null;
  created_at: string;
  submission: MaybeArray<JoinedSubmissionForErrorRow>;
}

function getRangeSinceIso(range: AiLogsRangeFilter): string | null {
  const now = Date.now();
  if (range === "24h") return new Date(now - 24 * 60 * 60 * 1000).toISOString();
  if (range === "7d") {
    return new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
  }
  if (range === "30d") {
    return new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();
  }
  return null;
}

function formatRelativeTimeSafe(isoString: string | null): string {
  if (!isoString) return "Vừa xong";
  try {
    return formatDistanceToNow(new Date(isoString), {
      addSuffix: true,
      locale: vi,
    });
  } catch {
    return "";
  }
}

function sanitizePostgrestSearch(raw: string): string {
  return raw.trim().replace(/[,()%_\\]/g, " ").trim();
}

function mapAiLogListItem(row: AiLogListDbRow): AiLogListItem {
  return {
    id: row.id,
    submissionId: row.submission_id,
    missionId: row.mission_id,
    studentId: row.student_id,
    studentName: row.student_name_snapshot?.trim() || "Học sinh",
    missionTitle: row.mission_title_snapshot?.trim() || "Bài tập",
    triggerSource: row.trigger_source as AiGradingTriggerSourceType,
    submissionType: row.submission_type as MissionSubmissionTypeValue,
    status: row.status as AiGradingLogStatusType,
    modelName: row.model_name,
    thinkingMode: row.thinking_mode,
    templateName: row.template_name_snapshot,
    imageCount: row.image_count ?? 0,
    httpStatus: row.http_status,
    attempt: row.attempt ?? 1,
    durationMs: row.duration_ms ?? 0,
    promptTokens: row.prompt_tokens,
    completionTokens: row.completion_tokens,
    totalTokens: row.total_tokens,
    readable: row.readable,
    aiScore: row.ai_score !== null ? Number(row.ai_score) : null,
    correctCount: row.correct_count,
    totalQuestions: row.total_questions,
    errorsCount: row.errors_count ?? 0,
    autoApproved: Boolean(row.auto_approved),
    errorMessage: row.error_message,
    timestamp: formatDate(row.created_at, "HH:mm - dd/MM/yyyy"),
    relativeTime: formatRelativeTimeSafe(row.created_at),
  };
}

async function fetchKpiAndDismissStats(sinceIso: string | null): Promise<{
  kpiSummary: AiLogsKpiSummary;
  dismissStatsByType: AiErrorTypeDismissStat[];
}> {
  let { data, error } = await supabase.rpc("get_admin_ai_logs_stats", {
    p_since: sinceIso,
  });

  if (error?.message?.toLowerCase().includes("fetch failed")) {
    const retryRes = await supabase.rpc("get_admin_ai_logs_stats", {
      p_since: sinceIso,
    });
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error || !data) {
    console.warn(
      "[AdminAiLogs] Lỗi RPC get_admin_ai_logs_stats:",
      error?.message
    );
    return {
      kpiSummary: EMPTY_AI_LOGS_PAYLOAD.kpiSummary,
      dismissStatsByType: ALL_AI_GRADING_ERROR_TYPES.map((errorType) => ({
        errorType,
        totalCount: 0,
        dismissedCount: 0,
        dismissRatePercent: 0,
      })),
    };
  }

  const raw = data as RpcAiLogsStatsResponse;
  const totalCalls = Number(raw.total_calls ?? 0);
  const completedCalls = Number(raw.completed_calls ?? 0);
  const unreadableCalls = Number(raw.unreadable_calls ?? 0);
  const failedCalls = Number(raw.failed_calls ?? 0);
  const totalDetectedErrors = Number(raw.total_detected_errors ?? 0);
  const totalDismissedErrors = Number(raw.total_dismissed_errors ?? 0);

  const successRatePercent =
    totalCalls > 0 ? Math.round((completedCalls / totalCalls) * 100) : 0;
  const dismissRatePercent =
    totalDetectedErrors > 0
      ? Math.round((totalDismissedErrors / totalDetectedErrors) * 1000) / 10
      : 0;

  const byTypeMap = new Map<
    AiGradingErrorType,
    { total: number; dismissed: number }
  >();
  for (const item of raw.by_type ?? []) {
    byTypeMap.set(item.error_type as AiGradingErrorType, {
      total: Number(item.total_count ?? 0),
      dismissed: Number(item.dismissed_count ?? 0),
    });
  }

  const dismissStatsByType: AiErrorTypeDismissStat[] =
    ALL_AI_GRADING_ERROR_TYPES.map((errorType) => {
      const counts = byTypeMap.get(errorType) ?? { total: 0, dismissed: 0 };
      return {
        errorType,
        totalCount: counts.total,
        dismissedCount: counts.dismissed,
        dismissRatePercent:
          counts.total > 0
            ? Math.round((counts.dismissed / counts.total) * 1000) / 10
            : 0,
      };
    });

  return {
    kpiSummary: {
      totalCalls,
      completedCalls,
      unreadableCalls,
      failedCalls,
      successRatePercent,
      totalTokens: Number(raw.total_tokens ?? 0),
      totalPromptTokens: Number(raw.total_prompt_tokens ?? 0),
      totalCompletionTokens: Number(raw.total_completion_tokens ?? 0),
      avgTokensPerCall: Number(raw.avg_tokens_per_call ?? 0),
      avgDurationMs: Number(raw.avg_duration_ms ?? 0),
      maxDurationMs: Number(raw.max_duration_ms ?? 0),
      totalDetectedErrors,
      totalDismissedErrors,
      dismissRatePercent,
    },
    dismissStatsByType,
  };
}

async function fetchPaginatedCalls(
  params: AiLogsQueryParams,
  sinceIso: string | null
): Promise<{ items: AiLogListItem[]; totalItems: number }> {
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  let query = supabase
    .from("ai_grading_logs")
    .select(
      `
      id,
      submission_id,
      mission_id,
      student_id,
      student_name_snapshot,
      mission_title_snapshot,
      trigger_source,
      submission_type,
      status,
      model_name,
      thinking_mode,
      template_name_snapshot,
      image_count,
      http_status,
      attempt,
      duration_ms,
      prompt_tokens,
      completion_tokens,
      total_tokens,
      readable,
      ai_score,
      correct_count,
      total_questions,
      errors_count,
      auto_approved,
      error_message,
      created_at
    `,
      { count: "exact" }
    );

  if (sinceIso) {
    query = query.gte("created_at", sinceIso);
  }
  if (params.status !== "all") {
    query = query.eq("status", params.status);
  }
  if (params.submissionType !== "all") {
    query = query.eq("submission_type", params.submissionType);
  }
  if (params.triggerSource !== "all") {
    query = query.eq("trigger_source", params.triggerSource);
  }

  const safeSearch = sanitizePostgrestSearch(params.search);
  if (safeSearch) {
    query = query.or(
      `student_name_snapshot.ilike.%${safeSearch}%,mission_title_snapshot.ilike.%${safeSearch}%,model_name.ilike.%${safeSearch}%,error_message.ilike.%${safeSearch}%`
    );
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    console.warn("[AdminAiLogs] Lỗi tải danh sách ai_grading_logs:", error.message);
    return { items: [], totalItems: 0 };
  }

  const rows = (data ?? []) as AiLogListDbRow[];
  return {
    items: rows.map(mapAiLogListItem),
    totalItems: count ?? rows.length,
  };
}

async function fetchPaginatedDismissedErrors(
  params: AiLogsQueryParams,
  sinceIso: string | null
): Promise<{ items: DismissedAiErrorItem[]; totalItems: number }> {
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  let query = supabase
    .from("ai_submission_errors")
    .select(
      `
      id,
      submission_id,
      line_number,
      student_text,
      correction_text,
      error_type,
      severity,
      explanation,
      dismissed_by,
      dismissed_at,
      created_at,
      submission:homework_submissions!inner (
        id,
        mission_id,
        student_id,
        missions ( title ),
        student:users!homework_submissions_student_id_fkey ( full_name )
      )
    `,
      { count: "exact" }
    )
    .eq("is_dismissed", true);

  if (sinceIso) {
    query = query.gte("created_at", sinceIso);
  }
  if (params.errorType !== "all") {
    query = query.eq("error_type", params.errorType);
  }
  if (params.severity !== "all") {
    query = query.eq("severity", params.severity);
  }

  const safeSearch = sanitizePostgrestSearch(params.search);
  if (safeSearch) {
    query = query.or(
      `student_text.ilike.%${safeSearch}%,correction_text.ilike.%${safeSearch}%,explanation.ilike.%${safeSearch}%`
    );
  }

  const { data, count, error } = await query
    .order("dismissed_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    console.warn(
      "[AdminAiLogs] Lỗi tải danh sách ai_submission_errors bị bỏ qua:",
      error.message
    );
    return { items: [], totalItems: 0 };
  }

  const rows = (data ?? []) as unknown as DismissedErrorDbRow[];
  const dismisserIds = Array.from(
    new Set(
      rows
        .map((r) => r.dismissed_by)
        .filter((id): id is string => Boolean(id))
    )
  );

  const dismisserNameMap = new Map<string, string>();
  if (dismisserIds.length > 0) {
    const { data: usersData } = await supabase
      .from("users")
      .select("id, full_name")
      .in("id", dismisserIds);

    for (const u of (usersData ?? []) as { id: string; full_name: string }[]) {
      dismisserNameMap.set(u.id, u.full_name);
    }
  }

  const items: DismissedAiErrorItem[] = rows.map((row) => {
    const sub = unwrapFirst(row.submission);
    const missionObj = sub ? unwrapFirst(sub.missions) : null;
    const studentObj = sub ? unwrapFirst(sub.student) : null;
    const timeIso = row.dismissed_at || row.created_at;

    return {
      id: row.id,
      submissionId: row.submission_id,
      missionId: sub?.mission_id ?? null,
      studentId: sub?.student_id ?? null,
      studentName: studentObj?.full_name?.trim() || "Học sinh",
      missionTitle: missionObj?.title?.trim() || "Bài tập",
      dismissedByName:
        (row.dismissed_by && dismisserNameMap.get(row.dismissed_by)) ||
        "Giáo viên",
      lineNumber: row.line_number,
      errorType: row.error_type as AiGradingErrorType,
      severity: row.severity as AiGradingSeverity,
      studentText: row.student_text,
      correctionText: row.correction_text,
      explanation: row.explanation,
      dismissedAtText: formatDate(timeIso, "HH:mm - dd/MM/yyyy"),
      relativeTime: formatRelativeTimeSafe(timeIso),
    };
  });

  return {
    items,
    totalItems: count ?? rows.length,
  };
}

/**
 * Lấy dữ liệu trang Nhật ký AI Chấm bài cho Admin (SSR & API phân trang)
 */
export async function getAdminAiLogsServer(
  params: AiLogsQueryParams
): Promise<AiLogsPagePayload> {
  try {
    const sinceIso = getRangeSinceIso(params.range);

    const [statsResult, listResult] = await Promise.all([
      fetchKpiAndDismissStats(sinceIso),
      params.tab === "calls"
        ? fetchPaginatedCalls(params, sinceIso)
        : fetchPaginatedDismissedErrors(params, sinceIso),
    ]);

    const totalItems = listResult.totalItems;
    const totalPages = Math.max(1, Math.ceil(totalItems / params.pageSize));

    return {
      calls:
        params.tab === "calls" ? (listResult.items as AiLogListItem[]) : [],
      dismissedErrors:
        params.tab === "dismissed_errors"
          ? (listResult.items as DismissedAiErrorItem[])
          : [],
      dismissStatsByType: statsResult.dismissStatsByType,
      kpiSummary: statsResult.kpiSummary,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        totalItems,
        totalPages,
      },
    };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.error("[AdminAiLogs] Lỗi ngoại lệ getAdminAiLogsServer:", error.message);
    return EMPTY_AI_LOGS_PAYLOAD;
  }
}

/**
 * Lazy-load chi tiết Prompt đã gửi, Response thô & Ảnh minh chứng của 1 lượt gọi AI
 */
export async function getAdminAiLogDetailServer(
  id: string
): Promise<AiLogDetailItem | null> {
  const { data: rawRow, error } = await supabase
    .from("ai_grading_logs")
    .select(
      `
      id,
      submission_id,
      mission_id,
      student_id,
      triggered_by,
      student_name_snapshot,
      mission_title_snapshot,
      trigger_source,
      submission_type,
      status,
      model_name,
      thinking_mode,
      temperature,
      max_tokens,
      prompt_template_id,
      template_name_snapshot,
      prompt_sent,
      image_count,
      proof_image_urls,
      http_status,
      attempt,
      duration_ms,
      prompt_tokens,
      completion_tokens,
      total_tokens,
      readable,
      ai_score,
      correct_count,
      total_questions,
      errors_count,
      auto_approved,
      error_message,
      raw_response_text,
      parsed_response,
      is_payload_purged,
      created_at
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !rawRow) {
    return null;
  }

  const row = rawRow as AiLogDetailDbRow;
  let triggeredByName: string | null = null;
  if (row.triggered_by) {
    const { data: userRow } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", row.triggered_by)
      .maybeSingle();
    triggeredByName = userRow?.full_name ?? null;
  }

  const parsedResponse =
    typeof row.parsed_response === "object" &&
    row.parsed_response !== null &&
    !Array.isArray(row.parsed_response)
      ? (row.parsed_response as Record<string, unknown>)
      : null;

  return {
    ...mapAiLogListItem(row),
    temperature: row.temperature !== null ? Number(row.temperature) : null,
    maxTokens: row.max_tokens,
    promptTemplateId: row.prompt_template_id,
    promptSent: row.prompt_sent,
    proofImageUrls: normalizeStringList(row.proof_image_urls),
    rawResponseText: row.raw_response_text,
    parsedResponse,
    triggeredByName,
    isPayloadPurged: Boolean(row.is_payload_purged),
  };
}
