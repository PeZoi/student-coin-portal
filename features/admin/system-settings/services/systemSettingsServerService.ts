import { supabase } from "@/lib/supabase/db";
import { normalizeAiEndpoint } from "@/lib/ai/aiClient";
import { formatDate } from "@/lib/date";
import { invalidateSystemSettingCache } from "@/lib/system/serverConfig";
import {
  escapeTelegramHtml,
  getTelegramBotInfo,
  sendTelegramMessage,
} from "@/lib/telegram/telegramClient";
import { getTelegramEnvCredentials } from "@/lib/telegram/telegramNotifier";
import { asRecord, logServerError } from "@/lib/utils";
import {
  ALL_MISSION_SUBMISSION_TYPES,
  MissionSubmissionTypeValue,
} from "@/constants/missions";
import {
  ALL_ADMIN_SETTING_DB_KEYS,
  buildDefaultAiPromptTemplates,
  DEFAULT_SYSTEM_SETTINGS,
  DEFAULT_SYSTEM_SETTINGS_PAYLOAD,
  SYSTEM_SETTING_DB_KEYS,
} from "../constants";
import {
  AiPromptTemplatesMap,
  AiThinkingMode,
  ReportEmailTemplateConfig,
  ReportTemplateKey,
  SystemSettingsFormState,
  SystemSettingsPayload,
  TelegramEnvStatus,
  TestAiConnectionPayload,
  TestAiConnectionResult,
  TestTelegramConnectionPayload,
  TestTelegramConnectionResult,
} from "../types";

interface SystemSettingRow {
  key: string;
  value: Record<string, unknown> | null;
  updated_at: string | null;
}

interface AiPromptTemplateRow {
  id: string;
  prompt_code: string;
  template_name: string;
  system_prompt: string;
  max_tokens: number;
  temperature: number;
  description: string | null;
  is_active: boolean | null;
  updated_at: string | null;
}

function readNumber(
  obj: Record<string, unknown>,
  key: string,
  fallback: number
): number {
  const val = obj[key];
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function readBoolean(
  obj: Record<string, unknown>,
  key: string,
  fallback: boolean
): boolean {
  const val = obj[key];
  return typeof val === "boolean" ? val : fallback;
}

function readString(
  obj: Record<string, unknown>,
  key: string,
  fallback: string
): string {
  const val = obj[key];
  return typeof val === "string" ? val : fallback;
}

function readSessionUnit(
  obj: Record<string, unknown>,
  key: string,
  fallback: SystemSettingsFormState["security"]["studentSessionUnit"]
): SystemSettingsFormState["security"]["studentSessionUnit"] {
  const val = obj[key];
  if (val === "minutes" || val === "hours" || val === "days") {
    return val;
  }
  return fallback;
}

function readThinkingMode(
  obj: Record<string, unknown>,
  key: string,
  fallback: AiThinkingMode
): AiThinkingMode {
  const val = obj[key];
  if (val === "off" || val === "low" || val === "high") {
    return val;
  }
  return fallback;
}

function readReportTemplate(
  raw: Record<string, unknown>,
  key: ReportTemplateKey
): ReportEmailTemplateConfig {
  const tplRaw = asRecord(raw[key]);
  const fallback = DEFAULT_SYSTEM_SETTINGS.reportEmail.templates[key];
  return {
    subjectTemplate: readString(
      tplRaw,
      "subject_template",
      fallback.subjectTemplate
    ),
    heading: readString(tplRaw, "heading", fallback.heading),
    introText: readString(tplRaw, "intro_text", fallback.introText),
    ctaLabel: readString(tplRaw, "cta_label", fallback.ctaLabel),
    detailPath: readString(tplRaw, "detail_path", fallback.detailPath),
    attachExcel: readBoolean(tplRaw, "attach_excel", fallback.attachExcel),
    excelFileNamePrefix: readString(
      tplRaw,
      "excel_file_name_prefix",
      fallback.excelFileNamePrefix
    ),
    footerNote: readString(tplRaw, "footer_note", fallback.footerNote),
  };
}

function buildTelegramEnvStatus(): TelegramEnvStatus {
  const creds = getTelegramEnvCredentials();
  return {
    isConfigured: creds.isConfigured,
    hasBotToken: creds.hasBotToken,
    hasChatId: creds.hasChatId,
    hasThreadId: creds.messageThreadId !== null,
  };
}

/**
 * Đọc toàn bộ các nhóm cấu hình hệ thống trực tiếp từ Supabase trên Server
 * - Dùng trực tiếp trong Server Component (0ms HTTP round-trip) và GET /api/admin/system-settings
 * - Luôn merge an toàn với DEFAULT_SYSTEM_SETTINGS để chống thiếu trường
 * - Không trả nguyên văn chuỗi api_key về client (chỉ trả cờ hasStoredAiApiKey)
 */
export async function getAdminSystemSettingsServer(): Promise<SystemSettingsPayload> {
  try {
    const [settingsRes, templatesRes] = await Promise.all([
      supabase
        .from("system_settings")
        .select("key, value, updated_at")
        .in("key", [...ALL_ADMIN_SETTING_DB_KEYS]),
      supabase
        .from("ai_prompt_templates")
        .select(
          "id, prompt_code, template_name, system_prompt, max_tokens, temperature, description, is_active, updated_at"
        ),
    ]);

    const { data, error } = settingsRes;

    if (error || !data) {
      if (error) {
        logServerError("[SystemSettingsServer] Lỗi đọc system_settings:", error);
      }
      return {
        ...DEFAULT_SYSTEM_SETTINGS_PAYLOAD,
        telegramEnvStatus: buildTelegramEnvStatus(),
      };
    }

    if (templatesRes.error) {
      logServerError(
        "[SystemSettingsServer] Lỗi đọc ai_prompt_templates:",
        templatesRes.error
      );
    }

    const rowMap = new Map<string, SystemSettingRow>();
    let latestUpdatedAt: string | null = null;

    for (const row of data as SystemSettingRow[]) {
      rowMap.set(row.key, row);
      if (
        row.updated_at &&
        (!latestUpdatedAt || row.updated_at > latestUpdatedAt)
      ) {
        latestUpdatedAt = row.updated_at;
      }
    }

    const aiPromptTemplates: AiPromptTemplatesMap =
      buildDefaultAiPromptTemplates();
    for (const row of (templatesRes.data ?? []) as AiPromptTemplateRow[]) {
      const code = row.prompt_code as MissionSubmissionTypeValue;
      if (!ALL_MISSION_SUBMISSION_TYPES.includes(code)) continue;

      const fallback = aiPromptTemplates[code];
      aiPromptTemplates[code] = {
        id: row.id,
        promptCode: code,
        templateName: row.template_name?.trim() || fallback.templateName,
        description: row.description ?? fallback.description,
        systemPrompt: row.system_prompt?.trim() || fallback.systemPrompt,
        maxTokens:
          typeof row.max_tokens === "number" && row.max_tokens > 0
            ? row.max_tokens
            : fallback.maxTokens,
        temperature:
          typeof row.temperature === "number" && Number.isFinite(row.temperature)
            ? Number(row.temperature)
            : fallback.temperature,
        isActive:
          typeof row.is_active === "boolean"
            ? row.is_active
            : fallback.isActive,
        updatedAt: row.updated_at ?? null,
      };

      if (
        row.updated_at &&
        (!latestUpdatedAt || row.updated_at > latestUpdatedAt)
      ) {
        latestUpdatedAt = row.updated_at;
      }
    }

    const authRaw = asRecord(
      rowMap.get(SYSTEM_SETTING_DB_KEYS.AUTH_SECURITY)?.value
    );
    const exchangeRaw = asRecord(
      rowMap.get(SYSTEM_SETTING_DB_KEYS.EXCHANGE_SETTING)?.value
    );
    const retentionRaw = asRecord(
      rowMap.get(SYSTEM_SETTING_DB_KEYS.DATA_RETENTION_SETTING)?.value
    );
    const aiRaw = asRecord(
      rowMap.get(SYSTEM_SETTING_DB_KEYS.AI_SYSTEM_SETTING)?.value
    );
    const reportEmailRaw = asRecord(
      rowMap.get(SYSTEM_SETTING_DB_KEYS.REPORT_EMAIL_SETTING)?.value
    );
    const reportTemplatesRaw = asRecord(reportEmailRaw.templates);
    const telegramRaw = asRecord(
      rowMap.get(SYSTEM_SETTING_DB_KEYS.TELEGRAM_SETTING)?.value
    );
    const maintenanceRaw = asRecord(
      rowMap.get(SYSTEM_SETTING_DB_KEYS.MAINTENANCE_SETTING)?.value
    );

    const storedApiKey = readString(aiRaw, "api_key", "").trim();

    const settings: SystemSettingsFormState = {
      security: {
        maxFailedAttempts: readNumber(
          authRaw,
          "max_failed_attempts",
          DEFAULT_SYSTEM_SETTINGS.security.maxFailedAttempts
        ),
        lockoutMinutes: readNumber(
          authRaw,
          "lockout_minutes",
          DEFAULT_SYSTEM_SETTINGS.security.lockoutMinutes
        ),
        autoResetOnSuccess: readBoolean(
          authRaw,
          "auto_reset_on_success",
          DEFAULT_SYSTEM_SETTINGS.security.autoResetOnSuccess
        ),
        studentSessionDuration: readNumber(
          authRaw,
          "student_session_duration",
          DEFAULT_SYSTEM_SETTINGS.security.studentSessionDuration
        ),
        studentSessionUnit: readSessionUnit(
          authRaw,
          "student_session_unit",
          DEFAULT_SYSTEM_SETTINGS.security.studentSessionUnit
        ),
        staffSessionDuration: readNumber(
          authRaw,
          "staff_session_duration",
          DEFAULT_SYSTEM_SETTINGS.security.staffSessionDuration
        ),
        staffSessionUnit: readSessionUnit(
          authRaw,
          "staff_session_unit",
          DEFAULT_SYSTEM_SETTINGS.security.staffSessionUnit
        ),
      },
      exchange: {
        stepCoins: readNumber(
          exchangeRaw,
          "step_coins",
          DEFAULT_SYSTEM_SETTINGS.exchange.stepCoins
        ),
        vndPerStep: readNumber(
          exchangeRaw,
          "vnd_per_step",
          DEFAULT_SYSTEM_SETTINGS.exchange.vndPerStep
        ),
        minExchangeCoins: readNumber(
          exchangeRaw,
          "min_exchange_coins",
          DEFAULT_SYSTEM_SETTINGS.exchange.minExchangeCoins
        ),
        maxSpinGiftVnd: readNumber(
          exchangeRaw,
          "max_spin_gift_vnd",
          DEFAULT_SYSTEM_SETTINGS.exchange.maxSpinGiftVnd
        ),
        isExchangeWindowEnabled: readBoolean(
          exchangeRaw,
          "is_exchange_window_enabled",
          DEFAULT_SYSTEM_SETTINGS.exchange.isExchangeWindowEnabled
        ),
        exchangeOpenDay: readNumber(
          exchangeRaw,
          "exchange_open_day",
          DEFAULT_SYSTEM_SETTINGS.exchange.exchangeOpenDay
        ),
        exchangeCloseDay: readNumber(
          exchangeRaw,
          "exchange_close_day",
          DEFAULT_SYSTEM_SETTINGS.exchange.exchangeCloseDay
        ),
      },
      submissionArchive: {
        lateSubmissionGraceDays: readNumber(
          retentionRaw,
          "late_submission_grace_days",
          DEFAULT_SYSTEM_SETTINGS.submissionArchive.lateSubmissionGraceDays
        ),
        maxUploadFileSizeMb: readNumber(
          retentionRaw,
          "max_upload_file_size_mb",
          DEFAULT_SYSTEM_SETTINGS.submissionArchive.maxUploadFileSizeMb
        ),
        maxUploadImages: readNumber(
          retentionRaw,
          "max_upload_images",
          DEFAULT_SYSTEM_SETTINGS.submissionArchive.maxUploadImages
        ),
        autoPurgeOldMedia: readBoolean(
          retentionRaw,
          "auto_cleanup_enabled",
          DEFAULT_SYSTEM_SETTINGS.submissionArchive.autoPurgeOldMedia
        ),
        mediaRetentionDays: readNumber(
          retentionRaw,
          "submission_media_days",
          DEFAULT_SYSTEM_SETTINGS.submissionArchive.mediaRetentionDays
        ),
        authLogsDays: readNumber(
          retentionRaw,
          "auth_logs_days",
          DEFAULT_SYSTEM_SETTINGS.submissionArchive.authLogsDays
        ),
        auditLogsDays: readNumber(
          retentionRaw,
          "audit_logs_days",
          DEFAULT_SYSTEM_SETTINGS.submissionArchive.auditLogsDays
        ),
        readNotificationsDays: readNumber(
          retentionRaw,
          "read_notifications_days",
          DEFAULT_SYSTEM_SETTINGS.submissionArchive.readNotificationsDays
        ),
        aiLogsDays: readNumber(
          retentionRaw,
          "ai_logs_days",
          DEFAULT_SYSTEM_SETTINGS.submissionArchive.aiLogsDays
        ),
      },
      aiGrading: {
        baseUrl: readString(
          aiRaw,
          "api_url",
          DEFAULT_SYSTEM_SETTINGS.aiGrading.baseUrl
        ),
        // Không trả nguyên văn api_key về trình duyệt để đảm bảo an toàn
        apiKey: "",
        modelName: readString(
          aiRaw,
          "model_name",
          DEFAULT_SYSTEM_SETTINGS.aiGrading.modelName
        ),
        thinkingMode: readThinkingMode(
          aiRaw,
          "thinking_mode",
          DEFAULT_SYSTEM_SETTINGS.aiGrading.thinkingMode
        ),
        timeoutSeconds: readNumber(
          aiRaw,
          "timeout_seconds",
          DEFAULT_SYSTEM_SETTINGS.aiGrading.timeoutSeconds
        ),
        majorErrorPenalty: readNumber(
          aiRaw,
          "major_error_penalty",
          DEFAULT_SYSTEM_SETTINGS.aiGrading.majorErrorPenalty
        ),
        minorErrorPenalty: readNumber(
          aiRaw,
          "minor_error_penalty",
          DEFAULT_SYSTEM_SETTINGS.aiGrading.minorErrorPenalty
        ),
        feedbackStyleGuide: readString(
          aiRaw,
          "feedback_style_guide",
          DEFAULT_SYSTEM_SETTINGS.aiGrading.feedbackStyleGuide
        ),
      },
      aiPromptTemplates,
      reportEmail: {
        brandName: readString(
          reportEmailRaw,
          "brand_name",
          DEFAULT_SYSTEM_SETTINGS.reportEmail.brandName
        ),
        logoUrl: readString(
          reportEmailRaw,
          "logo_url",
          DEFAULT_SYSTEM_SETTINGS.reportEmail.logoUrl
        ),
        portalBaseUrl: readString(
          reportEmailRaw,
          "portal_base_url",
          DEFAULT_SYSTEM_SETTINGS.reportEmail.portalBaseUrl
        ),
        templates: {
          submissions: readReportTemplate(reportTemplatesRaw, "submissions"),
          rewards: readReportTemplate(reportTemplatesRaw, "rewards"),
        },
      },
      telegram: {
        enabled: readBoolean(
          telegramRaw,
          "enabled",
          DEFAULT_SYSTEM_SETTINGS.telegram.enabled
        ),
        notifyApi500: readBoolean(
          telegramRaw,
          "notify_api_500",
          DEFAULT_SYSTEM_SETTINGS.telegram.notifyApi500
        ),
        notifyCronErrors: readBoolean(
          telegramRaw,
          "notify_cron_errors",
          DEFAULT_SYSTEM_SETTINGS.telegram.notifyCronErrors
        ),
        notifyCronSuccess: readBoolean(
          telegramRaw,
          "notify_cron_success",
          DEFAULT_SYSTEM_SETTINGS.telegram.notifyCronSuccess
        ),
        notifyAiGradingFailed: readBoolean(
          telegramRaw,
          "notify_ai_grading_failed",
          DEFAULT_SYSTEM_SETTINGS.telegram.notifyAiGradingFailed
        ),
        notifyBusinessEvents: readBoolean(
          telegramRaw,
          "notify_business_events",
          DEFAULT_SYSTEM_SETTINGS.telegram.notifyBusinessEvents
        ),
        errorCooldownSeconds: readNumber(
          telegramRaw,
          "error_cooldown_seconds",
          DEFAULT_SYSTEM_SETTINGS.telegram.errorCooldownSeconds
        ),
        disableNotification: readBoolean(
          telegramRaw,
          "disable_notification",
          DEFAULT_SYSTEM_SETTINGS.telegram.disableNotification
        ),
        ignoreDevApiErrors: readBoolean(
          telegramRaw,
          "ignore_dev_api_errors",
          DEFAULT_SYSTEM_SETTINGS.telegram.ignoreDevApiErrors
        ),
      },
      maintenance: {
        isMaintenanceMode: readBoolean(
          maintenanceRaw,
          "is_maintenance_mode",
          DEFAULT_SYSTEM_SETTINGS.maintenance.isMaintenanceMode
        ),
        maintenanceMessage: readString(
          maintenanceRaw,
          "maintenance_message",
          DEFAULT_SYSTEM_SETTINGS.maintenance.maintenanceMessage
        ),
      },
    };

    return {
      settings,
      hasStoredAiApiKey: storedApiKey.length > 0,
      telegramEnvStatus: buildTelegramEnvStatus(),
      updatedAt: latestUpdatedAt,
    };
  } catch (err: unknown) {
    logServerError(
      "[SystemSettingsServer] Lỗi ngoại lệ getAdminSystemSettingsServer:",
      err
    );
    return {
      ...DEFAULT_SYSTEM_SETTINGS_PAYLOAD,
      telegramEnvStatus: buildTelegramEnvStatus(),
    };
  }
}

function serializeReportTemplate(tpl: ReportEmailTemplateConfig) {
  return {
    subject_template: tpl.subjectTemplate.trim(),
    heading: tpl.heading.trim(),
    intro_text: tpl.introText.trim(),
    cta_label: tpl.ctaLabel.trim(),
    detail_path: tpl.detailPath.trim(),
    attach_excel: tpl.attachExcel,
    excel_file_name_prefix: tpl.excelFileNamePrefix.trim(),
    footer_note: tpl.footerNote.trim(),
  };
}

/**
 * Lưu đồng bộ toàn bộ 6 nhóm cấu hình vào bảng `public.system_settings`
 * - Tự động giữ nguyên `api_key` cũ nếu quản trị viên không nhập khóa mới
 * - Tự động xóa Server In-Memory Cache ngay sau khi lưu thành công
 */
export async function updateAdminSystemSettingsServer(
  settings: SystemSettingsFormState,
  updatedByUserId: string
): Promise<SystemSettingsPayload> {
  // Đọc api_key hiện tại để giữ nguyên nếu admin để trống ô apiKey
  const { data: currentAiRow } = await supabase
    .from("system_settings")
    .select("value")
    .eq("key", SYSTEM_SETTING_DB_KEYS.AI_SYSTEM_SETTING)
    .maybeSingle();

  const existingApiKey = readString(
    asRecord(currentAiRow?.value),
    "api_key",
    ""
  ).trim();

  const nextApiKey = settings.aiGrading.apiKey.trim() || existingApiKey;
  const nowIso = new Date().toISOString();

  const rowsToUpsert = [
    {
      key: SYSTEM_SETTING_DB_KEYS.AUTH_SECURITY,
      value: {
        max_failed_attempts: settings.security.maxFailedAttempts,
        lockout_minutes: settings.security.lockoutMinutes,
        auto_reset_on_success: settings.security.autoResetOnSuccess,
        student_session_duration: settings.security.studentSessionDuration,
        student_session_unit: settings.security.studentSessionUnit,
        staff_session_duration: settings.security.staffSessionDuration,
        staff_session_unit: settings.security.staffSessionUnit,
      },
      description:
        "Cấu hình bảo mật mã PIN & thời gian duy trì phiên đăng nhập (Học sinh / Giáo viên & Admin)",
      is_public: false,
      updated_at: nowIso,
      updated_by: updatedByUserId,
    },
    {
      key: SYSTEM_SETTING_DB_KEYS.EXCHANGE_SETTING,
      value: {
        step_coins: settings.exchange.stepCoins,
        vnd_per_step: settings.exchange.vndPerStep,
        min_exchange_coins: settings.exchange.minExchangeCoins,
        max_spin_gift_vnd: settings.exchange.maxSpinGiftVnd,
        is_exchange_window_enabled: settings.exchange.isExchangeWindowEnabled,
        exchange_open_day: settings.exchange.exchangeOpenDay,
        exchange_close_day: settings.exchange.exchangeCloseDay,
      },
      description:
        "Cấu hình quy đổi sang tiền mặt, quà tự chọn và điều kiện mở cổng đổi quà",
      is_public: true,
      updated_at: nowIso,
      updated_by: updatedByUserId,
    },
    {
      key: SYSTEM_SETTING_DB_KEYS.DATA_RETENTION_SETTING,
      value: {
        late_submission_grace_days:
          settings.submissionArchive.lateSubmissionGraceDays,
        max_upload_file_size_mb: settings.submissionArchive.maxUploadFileSizeMb,
        max_upload_images: settings.submissionArchive.maxUploadImages,
        auto_cleanup_enabled: settings.submissionArchive.autoPurgeOldMedia,
        submission_media_days: settings.submissionArchive.mediaRetentionDays,
        auth_logs_days: settings.submissionArchive.authLogsDays,
        audit_logs_days: settings.submissionArchive.auditLogsDays,
        read_notifications_days:
          settings.submissionArchive.readNotificationsDays,
        ai_logs_days: settings.submissionArchive.aiLogsDays,
      },
      description:
        "Cấu hình quy định nộp bài, thời gian lưu trữ và dọn dẹp dữ liệu tự động (Private/Internal)",
      is_public: false,
      updated_at: nowIso,
      updated_by: updatedByUserId,
    },
    {
      key: SYSTEM_SETTING_DB_KEYS.AI_SYSTEM_SETTING,
      value: {
        api_url: settings.aiGrading.baseUrl.trim(),
        api_key: nextApiKey,
        model_name: settings.aiGrading.modelName.trim(),
        thinking_mode: settings.aiGrading.thinkingMode,
        timeout_seconds: settings.aiGrading.timeoutSeconds,
        major_error_penalty: settings.aiGrading.majorErrorPenalty,
        minor_error_penalty: settings.aiGrading.minorErrorPenalty,
        feedback_style_guide: settings.aiGrading.feedbackStyleGuide.trim(),
      },
      description: "Cấu hình tích hợp AI chấm bài tự động (Private/Internal)",
      is_public: false,
      updated_at: nowIso,
      updated_by: updatedByUserId,
    },
    {
      key: SYSTEM_SETTING_DB_KEYS.REPORT_EMAIL_SETTING,
      value: {
        brand_name: settings.reportEmail.brandName.trim(),
        logo_url: settings.reportEmail.logoUrl.trim(),
        portal_base_url: settings.reportEmail.portalBaseUrl.trim(),
        templates: {
          submissions: serializeReportTemplate(
            settings.reportEmail.templates.submissions
          ),
          rewards: serializeReportTemplate(
            settings.reportEmail.templates.rewards
          ),
        },
      },
      description:
        "Cấu hình mẫu Email báo cáo HTML, logo, đường dẫn chi tiết và đính kèm Excel (Private/Internal)",
      is_public: false,
      updated_at: nowIso,
      updated_by: updatedByUserId,
    },
    {
      key: SYSTEM_SETTING_DB_KEYS.TELEGRAM_SETTING,
      value: {
        enabled: settings.telegram.enabled,
        notify_api_500: settings.telegram.notifyApi500,
        notify_cron_errors: settings.telegram.notifyCronErrors,
        notify_cron_success: settings.telegram.notifyCronSuccess,
        notify_ai_grading_failed: settings.telegram.notifyAiGradingFailed,
        notify_business_events: settings.telegram.notifyBusinessEvents,
        error_cooldown_seconds: Math.min(
          3600,
          Math.max(10, Math.trunc(settings.telegram.errorCooldownSeconds))
        ),
        disable_notification: settings.telegram.disableNotification,
        ignore_dev_api_errors: settings.telegram.ignoreDevApiErrors,
      },
      description:
        "Cấu hình phạm vi & chống spam thông báo Telegram (Credentials đọc từ .env)",
      is_public: false,
      updated_at: nowIso,
      updated_by: updatedByUserId,
    },
    {
      key: SYSTEM_SETTING_DB_KEYS.MAINTENANCE_SETTING,
      value: {
        is_maintenance_mode: settings.maintenance.isMaintenanceMode,
        maintenance_message: settings.maintenance.maintenanceMessage.trim(),
      },
      description: "Cấu hình chế độ bảo trì cổng học sinh",
      is_public: true,
      updated_at: nowIso,
      updated_by: updatedByUserId,
    },
  ];

  // Upsert song song cả system_settings và ai_prompt_templates để giảm độ trễ round-trip
  const templateRowsToUpsert = ALL_MISSION_SUBMISSION_TYPES.map((code) => {
    const tpl = settings.aiPromptTemplates[code];
    return {
      prompt_code: code,
      template_name: tpl.templateName.trim(),
      system_prompt: tpl.systemPrompt.trim(),
      max_tokens: Math.trunc(tpl.maxTokens),
      temperature: Math.round(tpl.temperature * 100) / 100,
      description: tpl.description.trim() || null,
      is_active: tpl.isActive,
      updated_by: updatedByUserId,
      updated_at: nowIso,
    };
  });

  const [settingsResult, templateResult] = await Promise.all([
    supabase
      .from("system_settings")
      .upsert(rowsToUpsert, { onConflict: "key" }),
    supabase
      .from("ai_prompt_templates")
      .upsert(templateRowsToUpsert, { onConflict: "prompt_code" }),
  ]);

  if (settingsResult.error) {
    throw new Error(
      `Không thể lưu cài đặt hệ thống: ${settingsResult.error.message}`
    );
  }

  if (templateResult.error) {
    throw new Error(
      `Không thể lưu mẫu Prompt chấm bài AI: ${templateResult.error.message}`
    );
  }

  // Xóa toàn bộ RAM cache server ngay lập tức để cấu hình mới có hiệu lực tức thì
  invalidateSystemSettingCache();

  return getAdminSystemSettingsServer();
}

/**
 * Kiểm tra kết nối thực tế tới máy chủ AI đã cấu hình
 * - Nếu ô apiKey để trống sẽ tự động dùng khóa đang lưu trong Database
 */
export async function testAiConnectionServer(
  input: TestAiConnectionPayload
): Promise<TestAiConnectionResult> {
  let effectiveApiKey = input.apiKey.trim();

  if (!effectiveApiKey) {
    const { data: currentAiRow } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", SYSTEM_SETTING_DB_KEYS.AI_SYSTEM_SETTING)
      .maybeSingle();

    effectiveApiKey = readString(
      asRecord(currentAiRow?.value),
      "api_key",
      ""
    ).trim();
  }

  if (!effectiveApiKey) {
    throw new Error(
      "Chưa có khóa kết nối bí mật. Vui lòng nhập khóa trước khi kiểm tra."
    );
  }

  const endpoint = normalizeAiEndpoint(input.baseUrl);
  const timeoutMs = Math.min(20000, (input.timeoutSeconds ?? 15) * 1000);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${effectiveApiKey}`,
      },
      body: JSON.stringify({
        model: input.modelName.trim(),
        messages: [{ role: "user", content: "Reply OK" }],
        max_tokens: 5,
      }),
      signal: controller.signal,
    });

    const latencyMs = Date.now() - startedAt;

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error(
          "Khóa kết nối bí mật không hợp lệ hoặc đã hết hạn (lỗi 401/403)."
        );
      }
      if (res.status === 404) {
        throw new Error(
          "Không tìm thấy đường dẫn máy chủ hoặc tên mô hình AI không tồn tại (lỗi 404)."
        );
      }
      throw new Error(`Máy chủ AI phản hồi mã lỗi ${res.status}.`);
    }

    return {
      connected: true,
      latencyMs,
      model: input.modelName.trim(),
      message: `Kết nối thành công tới mô hình ${input.modelName.trim()} (${latencyMs}ms).`,
    };
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    if (error.name === "AbortError") {
      throw new Error(
        `Kết nối quá thời gian chờ (${Math.round(timeoutMs / 1000)} giây). Vui lòng kiểm tra lại đường dẫn máy chủ.`
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Kiểm tra kết nối Bot Telegram từ `.env` và gửi 1 tin nhắn thử nghiệm thực tế
 */
export async function testTelegramConnectionServer(
  input: TestTelegramConnectionPayload
): Promise<TestTelegramConnectionResult> {
  const creds = getTelegramEnvCredentials();

  if (!creds.hasBotToken) {
    throw new Error(
      "Thiếu biến môi trường TELEGRAM_BOT_TOKEN trong .env (hoặc Vercel Environment Variables)."
    );
  }
  if (!creds.hasChatId) {
    throw new Error(
      "Thiếu biến môi trường TELEGRAM_CHAT_ID trong .env (hoặc Vercel Environment Variables)."
    );
  }

  const botInfo = await getTelegramBotInfo(creds.botToken);
  if (!botInfo.ok) {
    throw new Error(
      botInfo.errorMessage || "Không thể xác thực TELEGRAM_BOT_TOKEN."
    );
  }

  const nowText = `${formatDate(new Date(), "HH:mm:ss dd/MM/yyyy")} (GMT+7)`;
  const botLabel = botInfo.username
    ? `@${botInfo.username}`
    : botInfo.firstName || "Telegram Bot";

  const testMessage = [
    `✅ <b>[KIỂM TRA KẾT NỐI TELEGRAM]</b>`,
    "",
    `• <b>Bot:</b> <code>${escapeTelegramHtml(botLabel)}</code>`,
    `• <b>Đích nhận:</b> <code>${escapeTelegramHtml(creds.chatId)}</code>${
      creds.messageThreadId
        ? ` (Topic <code>#${creds.messageThreadId}</code>)`
        : ""
    }`,
    `• <b>Thời gian:</b> ${escapeTelegramHtml(nowText)}`,
    `• <b>Trạng thái:</b> Kết nối từ <code>.env</code> thành công! Hệ thống đã sẵn sàng đẩy cảnh báo Cronjob &amp; lỗi API 500.`,
  ].join("\n");

  const sendRes = await sendTelegramMessage({
    botToken: creds.botToken,
    chatId: creds.chatId,
    messageThreadId: creds.messageThreadId,
    disableNotification: Boolean(input.disableNotification),
    text: testMessage,
  });

  if (!sendRes.ok) {
    throw new Error(
      sendRes.errorMessage || "Gửi tin nhắn thử nghiệm tới Telegram thất bại."
    );
  }

  const totalLatencyMs = botInfo.latencyMs + sendRes.latencyMs;

  return {
    connected: true,
    latencyMs: totalLatencyMs,
    botUsername: botInfo.username ?? null,
    messageId: sendRes.messageId ?? null,
    message: `Đã gửi tin nhắn thử thành công qua ${botLabel} (${totalLatencyMs}ms)!`,
  };
}
