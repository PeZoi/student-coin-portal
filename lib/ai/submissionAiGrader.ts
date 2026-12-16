import { supabase } from "@/lib/supabase/db";
import { normalizeStringList } from "@/lib/utils";
import {
  AI_GRADING_ERROR_TYPE_LABELS,
  ALL_AI_GRADING_ERROR_TYPES,
  AiGradingErrorType,
  AiGradingLogStatus,
  AiGradingLogStatusType,
  AiGradingStatus,
  AiGradingTriggerSource,
  AiGradingTriggerSourceType,
  AutoApproveOperator,
  MissionSubmissionType,
  MissionSubmissionTypeValue,
  SubmissionApprovalStatus,
} from "@/constants";
import {
  getAiPromptTemplateForMission,
  getAiSystemSettingConfig,
} from "@/lib/system/serverConfig";
import {
  AiGradingRawResponse,
  callAiChatCompletionWithRetry,
  cleanStudentTranscribedText,
  computePlatformProofCoins,
  computeSubjectiveCoins,
  computeSubjectiveScore,
  fetchR2ImagesAsBase64,
  isValidAiErrorItem,
  matchesAutoApproveThreshold,
  normalizeAiErrorType,
  normalizeAiSeverity,
  resolveAllowedFocusTypes,
} from "./aiClient";

export interface GradeSubmissionAiResult {
  success: boolean;
  submissionId: string;
  status: "completed" | "failed" | "skipped";
  autoApproved: boolean;
  readable?: boolean;
  aiScore?: number | null;
  aiSuggestedCoins?: number;
  errorMessage?: string;
}

interface JoinedMissionRow {
  id: string;
  title: string;
  description: string | null;
  submission_type: string;
  grading_focus: string[] | null;
  ai_prompt_template_id: string | null;
  custom_ai_prompt: string | null;
  min_reward_coins: number;
  max_reward_coins: number;
  enable_ai_grading: boolean | null;
  auto_approve_enabled: boolean | null;
  auto_approve_operator: string | null;
  auto_approve_min_score: number | null;
}

interface JoinedStudentRow {
  full_name: string | null;
}

interface SubmissionContextRow {
  id: string;
  mission_id: string;
  student_id: string;
  submission_type: string;
  proof_image_urls: unknown;
  student_note: string | null;
  approval_status: string;
  is_media_purged: boolean;
  ai_grading_status: string;
  updated_at: string | null;
  missions: JoinedMissionRow | JoinedMissionRow[] | null;
  student: JoinedStudentRow | JoinedStudentRow[] | null;
}

const PROCESSING_LOCK_WINDOW_MS = 3 * 60 * 1000;

function unwrapSingle<T>(raw: T | T[] | null): T | null {
  if (!raw) return null;
  return Array.isArray(raw) ? (raw[0] ?? null) : raw;
}

interface AiGradingLogInsertParams {
  submissionId: string;
  missionId: string;
  studentId: string;
  triggeredBy: string | null;
  studentNameSnapshot: string | null;
  missionTitleSnapshot: string;
  triggerSource: AiGradingTriggerSourceType;
  submissionType: MissionSubmissionTypeValue;
  status: AiGradingLogStatusType;
  modelName: string;
  thinkingMode: string;
  temperature: number | null;
  maxTokens: number | null;
  promptTemplateId: string | null;
  templateNameSnapshot: string | null;
  promptSent: string;
  proofImageUrls: readonly string[];
  httpStatus: number | null;
  attempt: number;
  durationMs: number;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  readable: boolean | null;
  aiScore: number | null;
  correctCount: number | null;
  totalQuestions: number | null;
  errorsCount: number;
  autoApproved: boolean;
  errorMessage: string | null;
  rawResponseText: string | null;
  parsedResponse: Record<string, unknown> | null;
}

async function insertAiGradingLog(
  params: AiGradingLogInsertParams
): Promise<void> {
  try {
    const { error } = await supabase.from("ai_grading_logs").insert({
      submission_id: params.submissionId,
      mission_id: params.missionId,
      student_id: params.studentId,
      triggered_by: params.triggeredBy,
      student_name_snapshot: params.studentNameSnapshot,
      mission_title_snapshot: params.missionTitleSnapshot,
      trigger_source: params.triggerSource,
      submission_type: params.submissionType,
      status: params.status,
      model_name: params.modelName,
      thinking_mode: params.thinkingMode,
      temperature: params.temperature,
      max_tokens: params.maxTokens,
      prompt_template_id: params.promptTemplateId,
      template_name_snapshot: params.templateNameSnapshot,
      prompt_sent: params.promptSent,
      image_count: params.proofImageUrls.length,
      proof_image_urls: params.proofImageUrls,
      http_status: params.httpStatus,
      attempt: params.attempt,
      duration_ms: Math.max(0, Math.round(params.durationMs)),
      prompt_tokens: params.promptTokens,
      completion_tokens: params.completionTokens,
      total_tokens: params.totalTokens,
      readable: params.readable,
      ai_score: params.aiScore,
      correct_count: params.correctCount,
      total_questions: params.totalQuestions,
      errors_count: params.errorsCount,
      auto_approved: params.autoApproved,
      error_message: params.errorMessage
        ? params.errorMessage.slice(0, 1000)
        : null,
      raw_response_text: params.rawResponseText
        ? params.rawResponseText.slice(0, 30000)
        : null,
      parsed_response: params.parsedResponse,
    });

    if (error) {
      console.warn(
        `[AI Log] Không thể ghi ai_grading_logs (${params.submissionId}):`,
        error.message
      );
    }
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    console.warn("[AI Log] Ngoại lệ khi ghi ai_grading_logs:", error.message);
  }
}

function buildCombinedPrompt(params: {
  baseSystemPrompt: string;
  submissionType: MissionSubmissionTypeValue;
  mission: JoinedMissionRow;
  feedbackStyleGuide: string;
}): string {
  const {
    baseSystemPrompt,
    submissionType,
    mission,
    feedbackStyleGuide,
  } = params;

  if (submissionType === MissionSubmissionType.PLATFORM_PROOF) {
    return `${baseSystemPrompt}

Hãy đọc ảnh chụp màn hình minh chứng trắc nghiệm và trích xuất đúng 2 số: "correctCount" (số câu/điểm đúng) và "totalQuestions" (tổng số câu/điểm) dưới dạng JSON.`;
  }

  const allowedTypes = resolveAllowedFocusTypes(mission.grading_focus);
  const allowedSet = new Set<AiGradingErrorType>(allowedTypes);
  const formatFocusType = (type: AiGradingErrorType) =>
    `${AI_GRADING_ERROR_TYPE_LABELS[type]} ("${type}")`;

  const allowedLabels = allowedTypes.map(formatFocusType);
  const excludedLabels =
    allowedTypes.length > 0
      ? ALL_AI_GRADING_ERROR_TYPES.filter((type) => !allowedSet.has(type)).map(
        formatFocusType
      )
      : [];

  const sections: string[] = [
    baseSystemPrompt,
    "---",
    "THÔNG TIN BÀI TẬP CỦA GIÁO VIÊN:",
    `- Tên bài tập: "${mission.title}"`,
  ];

  if (mission.description?.trim()) {
    sections.push(`- Đề bài / Hướng dẫn: "${mission.description.trim()}"`);
  }

  if (allowedLabels.length > 0) {
    sections.push(
      `- Tiêu chí ĐƯỢC CHẤM (CHỈ bắt và đưa vào mảng "errors" các lỗi thuộc nhóm): ${allowedLabels.join(", ")}`
    );
  }

  if (excludedLabels.length > 0) {
    sections.push(
      `- Tiêu chí BỎ QUA (TUYỆT ĐỐI KHÔNG bắt lỗi, KHÔNG đưa vào "errors" và KHÔNG nhắc trong "overallComment" / "suggestedRevision"): ${excludedLabels.join(", ")}`
    );
  }

  if (mission.custom_ai_prompt?.trim()) {
    sections.push(
      `- Chỉ dẫn riêng của giáo viên: "${mission.custom_ai_prompt.trim()}"`
    );
  }

  if (feedbackStyleGuide.trim()) {
    sections.push(`- Phong cách nhận xét mong muốn: "${feedbackStyleGuide.trim()}"`);
  }

  if (!baseSystemPrompt.includes("suggestedRevision")) {
    sections.push(
      '- Bổ sung khóa "suggestedRevision" vào JSON: bản viết lại hoàn chỉnh bằng tiếng Anh dựa trên "transcribedText" (giữ nguyên ý và xuống dòng), chỉ sửa các lỗi đã chỉ ra sao cho đúng ngữ pháp; nếu bài không có lỗi thì trả chuỗi rỗng "".'
    );
  }

  sections.push(
    '- Lưu ý bắt buộc cho "errors": chỉ liệt kê chỗ thật sự có lỗi và "correction" BẮT BUỘC phải khác "studentText"; tuyệt đối không đưa câu đã đúng ngữ pháp hoặc ghi "không có lỗi" vào mảng "errors".',
    "Hãy đọc kỹ ảnh bài viết tay của học sinh theo đúng thứ tự trang, thực hiện chấm nháp theo đúng thứ tự (1) chép chữ -> (2) liệt kê lỗi -> (3) nhận xét -> (4) gợi ý viết lại và trả về duy nhất một JSON hợp lệ."
  );

  return sections.join("\n");
}

function parseFiniteMetricNumber(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

async function markSubmissionUnreadable(params: {
  submissionId: string;
  unreadableReason: string;
  modelName: string;
  ms: number;
  attempt: number;
  usage: unknown;
  nowIso: string;
}): Promise<GradeSubmissionAiResult> {
  const {
    submissionId,
    unreadableReason,
    modelName,
    ms,
    attempt,
    usage,
    nowIso,
  } = params;

  await supabase
    .from("ai_submission_errors")
    .delete()
    .eq("submission_id", submissionId);

  await supabase
    .from("homework_submissions")
    .update({
      readable: false,
      unreadable_reason: unreadableReason,
      ai_score: null,
      correct_count: null,
      total_questions: null,
      ai_suggested_coins: 0,
      ai_raw_response: {
        readable: false,
        unreadable_reason: unreadableReason,
        possibly_truncated: false,
        transcribed_text: "",
        uncertainties: [],
        overall_comment: unreadableReason,
        suggested_revision: null,
        _meta: {
          model: modelName,
          ms,
          attempt,
          usage,
        },
      },
      ai_grading_status: AiGradingStatus.COMPLETED,
      ai_grading_error: null,
      ai_graded_at: nowIso,
      ai_model_used: modelName,
    })
    .eq("id", submissionId)
    .eq("approval_status", SubmissionApprovalStatus.PENDING_APPROVAL);

  return {
    success: true,
    submissionId,
    status: AiGradingStatus.COMPLETED,
    autoApproved: false,
    readable: false,
    aiScore: null,
    aiSuggestedCoins: 0,
  };
}

async function markSubmissionAiFailed(
  submissionId: string,
  errorMessage: string
): Promise<void> {
  await supabase
    .from("homework_submissions")
    .update({
      ai_grading_status: AiGradingStatus.FAILED,
      ai_grading_error: errorMessage.slice(0, 1000),
    })
    .eq("id", submissionId)
    .eq("approval_status", SubmissionApprovalStatus.PENDING_APPROVAL);
}

export interface GradeSubmissionAiOptions {
  force?: boolean;
  triggerSource?: AiGradingTriggerSourceType;
  triggeredBy?: string | null;
}

/**
 * Core Server Grader: Chấm bài tập bằng AI Vision từ dữ liệu thật trong DB & Cloudflare R2
 * - Dùng chung cho Next.js `after()` lúc học sinh nộp bài, nút "Chấm lại AI" của giáo viên, và Cronjob Fallback
 * - Luôn an toàn tuyệt đối (không ném unhandled error), có chống Race Condition và ghi Log AI chi tiết
 */
export async function gradeHomeworkSubmissionById(
  submissionId: string,
  options?: GradeSubmissionAiOptions
): Promise<GradeSubmissionAiResult> {
  const triggerSource: AiGradingTriggerSourceType =
    options?.triggerSource ?? AiGradingTriggerSource.STUDENT_SUBMIT_AFTER;
  const triggeredBy: string | null = options?.triggeredBy ?? null;
  let earlyLogContext: Omit<
    AiGradingLogInsertParams,
    | "status"
    | "readable"
    | "aiScore"
    | "correctCount"
    | "totalQuestions"
    | "errorsCount"
    | "autoApproved"
    | "errorMessage"
    | "rawResponseText"
    | "parsedResponse"
  > | null = null;
  let hasLoggedAttempt = false;

  try {
    // 1. Tải thông tin bài nộp + bài tập + tên học sinh
    const { data: rawSub, error: fetchError } = await supabase
      .from("homework_submissions")
      .select(
        `
        id,
        mission_id,
        student_id,
        submission_type,
        proof_image_urls,
        student_note,
        approval_status,
        is_media_purged,
        ai_grading_status,
        updated_at,
        missions!inner (
          id,
          title,
          description,
          submission_type,
          grading_focus,
          ai_prompt_template_id,
          custom_ai_prompt,
          min_reward_coins,
          max_reward_coins,
          enable_ai_grading,
          auto_approve_enabled,
          auto_approve_operator,
          auto_approve_min_score
        ),
        student:users!homework_submissions_student_id_fkey (
          full_name
        )
      `
      )
      .eq("id", submissionId)
      .maybeSingle();

    if (fetchError || !rawSub) {
      return {
        success: false,
        submissionId,
        status: "failed",
        autoApproved: false,
        errorMessage: "Không tìm thấy bài nộp để chấm AI.",
      };
    }

    const sub = rawSub as unknown as SubmissionContextRow;
    const mission = unwrapSingle(sub.missions);
    const studentInfo = unwrapSingle(sub.student);
    const studentNameSnapshot = studentInfo?.full_name?.trim() || null;

    if (!mission) {
      return {
        success: false,
        submissionId,
        status: "failed",
        autoApproved: false,
        errorMessage: "Không tìm thấy thông tin bài tập gắn với bài nộp.",
      };
    }

    if (sub.approval_status !== SubmissionApprovalStatus.PENDING_APPROVAL) {
      return {
        success: false,
        submissionId,
        status: "skipped",
        autoApproved: false,
        errorMessage: "Bài nộp không còn ở trạng thái chờ duyệt.",
      };
    }

    const proofUrls = normalizeStringList(sub.proof_image_urls);
    if (sub.is_media_purged || proofUrls.length === 0) {
      const purgedMsg =
        "Ảnh bài làm đã được dọn dẹp khỏi hệ thống lưu trữ, không thể chấm bằng AI.";
      await markSubmissionAiFailed(submissionId, purgedMsg);
      return {
        success: false,
        submissionId,
        status: AiGradingStatus.FAILED,
        autoApproved: false,
        errorMessage: purgedMsg,
      };
    }

    const enableAi = mission.enable_ai_grading ?? true;
    if (!enableAi && !options?.force) {
      await supabase
        .from("homework_submissions")
        .update({
          ai_grading_status: AiGradingStatus.SKIPPED,
          ai_grading_error: null,
        })
        .eq("id", submissionId)
        .eq("approval_status", SubmissionApprovalStatus.PENDING_APPROVAL);

      return {
        success: true,
        submissionId,
        status: AiGradingStatus.SKIPPED,
        autoApproved: false,
      };
    }

    // 2. Atomic Claim sang trạng thái `processing` (khóa ngay ở mức SQL UPDATE để chống 2 request chạy trùng)
    const processingCutoffIso = new Date(
      Date.now() - PROCESSING_LOCK_WINDOW_MS
    ).toISOString();

    let claimQuery = supabase
      .from("homework_submissions")
      .update({
        ai_grading_status: AiGradingStatus.PROCESSING,
        ai_grading_error: null,
      })
      .eq("id", submissionId)
      .eq("approval_status", SubmissionApprovalStatus.PENDING_APPROVAL);

    if (!options?.force) {
      claimQuery = claimQuery.or(
        `ai_grading_status.neq.${AiGradingStatus.PROCESSING},updated_at.lt.${processingCutoffIso},updated_at.is.null`
      );
    }

    const { data: claimedRow } = await claimQuery.select("id").maybeSingle();
    if (!claimedRow) {
      return {
        success: true,
        submissionId,
        status: AiGradingStatus.SKIPPED,
        autoApproved: false,
      };
    }

    // 3. Đọc cấu hình AI + Prompt Template song song từ Server RAM Cache
    const submissionType =
      (sub.submission_type as MissionSubmissionTypeValue) ||
      (mission.submission_type as MissionSubmissionTypeValue) ||
      MissionSubmissionType.SUBJECTIVE_WRITING;

    const [aiConfig, promptTemplate] = await Promise.all([
      getAiSystemSettingConfig(),
      getAiPromptTemplateForMission(
        mission.ai_prompt_template_id,
        submissionType
      ),
    ]);

    earlyLogContext = {
      submissionId,
      missionId: mission.id,
      studentId: sub.student_id,
      triggeredBy,
      studentNameSnapshot,
      missionTitleSnapshot: mission.title,
      triggerSource,
      submissionType,
      modelName: aiConfig.model_name || "unknown",
      thinkingMode: aiConfig.thinking_mode || "off",
      temperature: promptTemplate.temperature,
      maxTokens: promptTemplate.maxTokens,
      promptTemplateId: promptTemplate.id,
      templateNameSnapshot: promptTemplate.templateName,
      promptSent: "(Lỗi xảy ra ở bước chuẩn bị trước khi gọi AI)",
      proofImageUrls: proofUrls,
      httpStatus: null,
      attempt: 1,
      durationMs: 0,
      promptTokens: null,
      completionTokens: null,
      totalTokens: null,
    };

    if (!aiConfig.api_url || !aiConfig.api_key) {
      const configMsg =
        "Hệ thống chưa cấu hình đầy đủ URL hoặc API Key cho trợ lý AI.";
      hasLoggedAttempt = true;
      await Promise.all([
        markSubmissionAiFailed(submissionId, configMsg),
        insertAiGradingLog({
          ...earlyLogContext,
          status: AiGradingLogStatus.FAILED,
          readable: null,
          aiScore: null,
          correctCount: null,
          totalQuestions: null,
          errorsCount: 0,
          autoApproved: false,
          errorMessage: configMsg,
          rawResponseText: null,
          parsedResponse: null,
        }),
      ]);
      return {
        success: false,
        submissionId,
        status: "failed",
        autoApproved: false,
        errorMessage: configMsg,
      };
    }

    // 4. Tải ảnh từ Cloudflare R2 -> Base64 Data URL
    const base64Images = await fetchR2ImagesAsBase64(proofUrls);

    // 5. Dựng prompt & Gọi AI Endpoint
    const combinedPrompt = buildCombinedPrompt({
      baseSystemPrompt: promptTemplate.systemPrompt,
      submissionType,
      mission,
      feedbackStyleGuide: aiConfig.feedback_style_guide,
    });
    earlyLogContext.promptSent = combinedPrompt;

    const aiOutput = await callAiChatCompletionWithRetry({
      apiUrl: aiConfig.api_url,
      apiKey: aiConfig.api_key,
      model: aiConfig.model_name,
      promptText: combinedPrompt,
      imageUrls: base64Images,
      maxTokens: promptTemplate.maxTokens,
      temperature: promptTemplate.temperature,
      thinkingMode: aiConfig.thinking_mode,
      timeoutMs: aiConfig.timeout_seconds * 1000,
    });

    const buildLogBase = () => ({
      submissionId,
      missionId: mission.id,
      studentId: sub.student_id,
      triggeredBy,
      studentNameSnapshot,
      missionTitleSnapshot: mission.title,
      triggerSource,
      submissionType,
      modelName: aiConfig.model_name,
      thinkingMode: aiConfig.thinking_mode,
      temperature: promptTemplate.temperature,
      maxTokens: promptTemplate.maxTokens,
      promptTemplateId: promptTemplate.id,
      templateNameSnapshot: promptTemplate.templateName,
      promptSent: combinedPrompt,
      proofImageUrls: proofUrls,
      httpStatus: aiOutput.rawResult.status,
      attempt: aiOutput.attempt,
      durationMs: aiOutput.rawResult.ms,
      promptTokens: aiOutput.rawResult.usage?.prompt_tokens ?? null,
      completionTokens: aiOutput.rawResult.usage?.completion_tokens ?? null,
      totalTokens: aiOutput.rawResult.usage?.total_tokens ?? null,
    });

    if (!aiOutput.success || !aiOutput.data) {
      const failMsg =
        aiOutput.errorMessage ||
        "AI không trả về kết quả phân tích hợp lệ.";
      hasLoggedAttempt = true;
      await Promise.all([
        markSubmissionAiFailed(submissionId, failMsg),
        insertAiGradingLog({
          ...buildLogBase(),
          status: AiGradingLogStatus.FAILED,
          readable: null,
          aiScore: null,
          correctCount: null,
          totalQuestions: null,
          errorsCount: 0,
          autoApproved: false,
          errorMessage: failMsg,
          rawResponseText:
            aiOutput.rawResult.content || aiOutput.rawResult.rawError || null,
          parsedResponse: null,
        }),
      ]);
      return {
        success: false,
        submissionId,
        status: "failed",
        autoApproved: false,
        errorMessage: failMsg,
      };
    }

    const data: AiGradingRawResponse = aiOutput.data;
    const isPlatformProof =
      submissionType === MissionSubmissionType.PLATFORM_PROOF;

    // 6. Kiểm tra lại trạng thái duyệt trước khi ghi (Race-condition guard)
    const { data: freshStatusRow } = await supabase
      .from("homework_submissions")
      .select("approval_status")
      .eq("id", submissionId)
      .maybeSingle();

    if (
      !freshStatusRow ||
      freshStatusRow.approval_status !== SubmissionApprovalStatus.PENDING_APPROVAL
    ) {
      return {
        success: false,
        submissionId,
        status: "skipped",
        autoApproved: false,
        errorMessage: "Bài nộp đã thay đổi trạng thái trong lúc AI xử lý.",
      };
    }

    const nowIso = new Date().toISOString();

    // 7. Nhánh ảnh không đọc được (readable = false)
    if (!data.readable) {
      const defaultReason = isPlatformProof
        ? "Ảnh chụp màn hình bị mờ hoặc không nhận diện được điểm số trắc nghiệm."
        : "Ảnh bài làm bị mờ hoặc không nhận diện được chữ viết tay.";
      const unreadableReason = data.unreadableReason?.trim() || defaultReason;

      hasLoggedAttempt = true;
      await insertAiGradingLog({
        ...buildLogBase(),
        status: AiGradingLogStatus.UNREADABLE,
        readable: false,
        aiScore: null,
        correctCount: null,
        totalQuestions: null,
        errorsCount: 0,
        autoApproved: false,
        errorMessage: unreadableReason,
        rawResponseText: aiOutput.rawResult.content || null,
        parsedResponse: data as Record<string, unknown>,
      });

      return markSubmissionUnreadable({
        submissionId,
        unreadableReason,
        modelName: aiConfig.model_name,
        ms: aiOutput.rawResult.ms,
        attempt: aiOutput.attempt,
        usage: aiOutput.rawResult.usage,
        nowIso,
      });
    }

    // 8. Tính toán kết quả cho từng loại bài
    let aiScore: number | null = null;
    let correctCount: number | null = null;
    let totalQuestions: number | null = null;
    let aiSuggestedCoins = 0;
    let rawResponsePayload: Record<string, unknown>;

    const minCoins = mission.min_reward_coins ?? 0;
    const maxCoins = mission.max_reward_coins ?? 0;

    if (isPlatformProof) {
      const parsedTotal = parseFiniteMetricNumber(data.totalQuestions);
      const parsedCorrect = parseFiniteMetricNumber(data.correctCount);

      if (
        parsedTotal === null ||
        parsedTotal <= 0 ||
        parsedCorrect === null ||
        parsedCorrect < 0
      ) {
        const unreadableReason =
          data.unreadableReason?.trim() ||
          "AI chưa trích xuất được rõ số câu đúng và tổng số câu trên ảnh minh chứng.";

        hasLoggedAttempt = true;
        await insertAiGradingLog({
          ...buildLogBase(),
          status: AiGradingLogStatus.UNREADABLE,
          readable: false,
          aiScore: null,
          correctCount: null,
          totalQuestions: null,
          errorsCount: 0,
          autoApproved: false,
          errorMessage: unreadableReason,
          rawResponseText: aiOutput.rawResult.content || null,
          parsedResponse: data as Record<string, unknown>,
        });

        return markSubmissionUnreadable({
          submissionId,
          unreadableReason,
          modelName: aiConfig.model_name,
          ms: aiOutput.rawResult.ms,
          attempt: aiOutput.attempt,
          usage: aiOutput.rawResult.usage,
          nowIso,
        });
      }

      const safeTotal = Math.max(1, Math.round(parsedTotal));
      const safeCorrect = Math.max(
        0,
        Math.min(safeTotal, Math.round(parsedCorrect))
      );
      const percentage = Math.round((safeCorrect / safeTotal) * 100);
      const isFull = safeCorrect === safeTotal;

      aiScore = Math.round((safeCorrect / safeTotal) * 10 * 2) / 2;
      correctCount = safeCorrect;
      totalQuestions = safeTotal;
      aiSuggestedCoins = computePlatformProofCoins(
        safeCorrect,
        safeTotal,
        minCoins,
        maxCoins
      );

      const autoApproveOperator: AutoApproveOperator =
        mission.auto_approve_operator === "gt" ? "gt" : "gte";
      const autoApproveMinScore =
        mission.auto_approve_min_score !== null &&
          mission.auto_approve_min_score !== undefined
          ? Number(mission.auto_approve_min_score)
          : 9;
      const meetsAutoApproveScore =
        Boolean(mission.auto_approve_enabled) &&
        matchesAutoApproveThreshold(
          aiScore,
          autoApproveOperator,
          autoApproveMinScore
        );
      const hasStudentNote = Boolean(sub.student_note?.trim());

      const uncertainties: string[] = [];
      if (meetsAutoApproveScore && hasStudentNote) {
        uncertainties.push(
          "Học sinh có để lại ghi chú riêng nên hệ thống giữ lại để cô giáo xem và duyệt."
        );
      }

      const overallComment = isFull
        ? `Tuyệt vời! Con đã hoàn thành xuất sắc bài tập với ${safeCorrect}/${safeTotal} câu đúng (${percentage}%) và nhận ${aiSuggestedCoins} xu thưởng.`
        : `Con đã hoàn thành bài tập với kết quả ${safeCorrect}/${safeTotal} câu đúng (${aiScore}/10 điểm).`;

      rawResponsePayload = {
        readable: true,
        unreadable_reason: null,
        possibly_truncated: false,
        transcribed_text: `Minh chứng ứng dụng: ${safeCorrect}/${safeTotal} câu đúng (${percentage}%) - Điểm quy đổi: ${aiScore}/10đ`,
        uncertainties,
        overall_comment: overallComment,
        suggested_revision: null,
        _meta: {
          model: aiConfig.model_name,
          ms: aiOutput.rawResult.ms,
          attempt: aiOutput.attempt,
          usage: aiOutput.rawResult.usage,
        },
      };

      await supabase
        .from("ai_submission_errors")
        .delete()
        .eq("submission_id", submissionId);

      await supabase
        .from("homework_submissions")
        .update({
          readable: true,
          unreadable_reason: null,
          ai_score: aiScore,
          correct_count: correctCount,
          total_questions: totalQuestions,
          ai_suggested_coins: aiSuggestedCoins,
          ai_raw_response: rawResponsePayload,
          ai_grading_status: AiGradingStatus.COMPLETED,
          ai_grading_error: null,
          ai_graded_at: nowIso,
          ai_model_used: aiConfig.model_name,
        })
        .eq("id", submissionId)
        .eq("approval_status", SubmissionApprovalStatus.PENDING_APPROVAL);

      // Tự động duyệt nếu bật trên bài tập, đạt mốc điểm và học sinh KHÔNG có ghi chú
      let autoApproved = false;
      if (meetsAutoApproveScore && !hasStudentNote) {
        const { error: approveRpcError } = await supabase.rpc(
          "approve_homework_submission",
          {
            p_submission_id: submissionId,
            p_reviewer_id: null,
            p_final_coins: aiSuggestedCoins,
            p_final_score: aiScore,
            p_teacher_feedback: overallComment,
            p_correct_count: correctCount,
            p_total_questions: totalQuestions,
          }
        );

        if (approveRpcError) {
          console.warn(
            "[AI Grader] Không thể tự động duyệt bài (có thể đã được xử lý trước):",
            approveRpcError.message
          );
        } else {
          autoApproved = true;
        }
      }

      hasLoggedAttempt = true;
      await insertAiGradingLog({
        ...buildLogBase(),
        status: AiGradingLogStatus.COMPLETED,
        readable: true,
        aiScore,
        correctCount,
        totalQuestions,
        errorsCount: 0,
        autoApproved,
        errorMessage: null,
        rawResponseText: aiOutput.rawResult.content || null,
        parsedResponse: rawResponsePayload,
      });

      return {
        success: true,
        submissionId,
        status: "completed",
        autoApproved,
        readable: true,
        aiScore,
        aiSuggestedCoins,
      };
    }

    // 9. Nhánh Tự luận / Viết tay (`subjective_writing`)
    const allowedFocusTypes = resolveAllowedFocusTypes(mission.grading_focus);
    const allowedFocusSet =
      allowedFocusTypes.length > 0 ? new Set(allowedFocusTypes) : null;

    const rawErrors = Array.isArray(data.errors) ? data.errors : [];
    const normalizedErrors = rawErrors
      .filter(isValidAiErrorItem)
      .map((err) => ({
        line_number:
          typeof err.line === "number" && err.line > 0
            ? Math.trunc(err.line)
            : null,
        student_text: (err.studentText || "").trim() || "(không rõ đoạn gốc)",
        correction_text: (err.correction || "").trim() || "(cần sửa lại)",
        error_type: normalizeAiErrorType(err.type),
        severity: normalizeAiSeverity(err.severity),
        explanation: err.explanation?.trim() || null,
      }))
      .filter((err) => !allowedFocusSet || allowedFocusSet.has(err.error_type))
      .slice(0, 15);

    aiScore = computeSubjectiveScore(
      normalizedErrors.map((e) => ({ severity: e.severity })),
      aiConfig.major_error_penalty,
      aiConfig.minor_error_penalty
    );
    aiSuggestedCoins = computeSubjectiveCoins(aiScore, minCoins, maxCoins);

    const cleanedTranscript = cleanStudentTranscribedText(
      data.transcribedText || ""
    );

    const rawSuggestedRevision =
      typeof data.suggestedRevision === "string"
        ? data.suggestedRevision.trim()
        : "";
    const suggestedRevision =
      normalizedErrors.length > 0 && rawSuggestedRevision
        ? rawSuggestedRevision
        : null;

    rawResponsePayload = {
      readable: true,
      unreadable_reason: null,
      possibly_truncated: Boolean(data.possiblyTruncated),
      transcribed_text: cleanedTranscript,
      uncertainties: normalizeStringList(data.uncertainties),
      overall_comment:
        data.overallComment?.trim() ||
        "Bài làm đã được AI chấm nháp và phân tích chi tiết các điểm cần sửa.",
      suggested_revision: suggestedRevision,
      _meta: {
        model: aiConfig.model_name,
        ms: aiOutput.rawResult.ms,
        attempt: aiOutput.attempt,
        usage: aiOutput.rawResult.usage,
      },
    };

    // Ghi lỗi chi tiết vào bảng `ai_submission_errors` (xóa trước để đảm bảo idempotent khi chấm lại)
    await supabase
      .from("ai_submission_errors")
      .delete()
      .eq("submission_id", submissionId);

    if (normalizedErrors.length > 0) {
      const errorRows = normalizedErrors.map((err) => ({
        submission_id: submissionId,
        line_number: err.line_number,
        student_text: err.student_text,
        correction_text: err.correction_text,
        error_type: err.error_type,
        severity: err.severity,
        explanation: err.explanation,
      }));
      const { error: insertErrorsErr } = await supabase
        .from("ai_submission_errors")
        .insert(errorRows);

      if (insertErrorsErr) {
        console.error(
          "[AI Grader] Lỗi lưu chi tiết ai_submission_errors:",
          insertErrorsErr.message
        );
      }
    }

    hasLoggedAttempt = true;
    await Promise.all([
      supabase
        .from("homework_submissions")
        .update({
          readable: true,
          unreadable_reason: null,
          ai_score: aiScore,
          correct_count: null,
          total_questions: null,
          ai_suggested_coins: aiSuggestedCoins,
          ai_raw_response: rawResponsePayload,
          ai_grading_status: AiGradingStatus.COMPLETED,
          ai_grading_error: null,
          ai_graded_at: nowIso,
          ai_model_used: aiConfig.model_name,
        })
        .eq("id", submissionId)
        .eq("approval_status", SubmissionApprovalStatus.PENDING_APPROVAL),
      insertAiGradingLog({
        ...buildLogBase(),
        status: AiGradingLogStatus.COMPLETED,
        readable: true,
        aiScore,
        correctCount: null,
        totalQuestions: null,
        errorsCount: normalizedErrors.length,
        autoApproved: false,
        errorMessage: null,
        rawResponseText: aiOutput.rawResult.content || null,
        parsedResponse: rawResponsePayload,
      }),
    ]);

    return {
      success: true,
      submissionId,
      status: "completed",
      autoApproved: false,
      readable: true,
      aiScore,
      aiSuggestedCoins,
    };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    const errMsg =
      error.message || "Đã xảy ra lỗi không xác định khi AI chấm bài.";
    console.error(
      `[AI Grader] Ngoại lệ khi chấm bài ${submissionId}:`,
      errMsg
    );

    await Promise.all([
      markSubmissionAiFailed(submissionId, errMsg).catch(() => { }),
      !hasLoggedAttempt && earlyLogContext
        ? insertAiGradingLog({
          ...earlyLogContext,
          status: AiGradingLogStatus.FAILED,
          readable: null,
          aiScore: null,
          correctCount: null,
          totalQuestions: null,
          errorsCount: 0,
          autoApproved: false,
          errorMessage: errMsg,
          rawResponseText: null,
          parsedResponse: null,
        })
        : Promise.resolve(),
    ]);

    return {
      success: false,
      submissionId,
      status: "failed",
      autoApproved: false,
      errorMessage: error.message,
    };
  }
}
