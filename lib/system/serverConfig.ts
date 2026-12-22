import { supabase } from "@/lib/supabase/db";
import {
  AiSystemSettingConfig,
  AiThinkingMode,
  AuthSecurityConfig,
  ExchangeSettingConfig,
  MaintenanceSettingConfig,
  PetSettingConfig,
  ReportEmailSettingConfig,
  ReportEmailTemplateStoredConfig,
  SystemPublicConfigs,
  TelegramSettingConfig,
} from "@/types/systemConfig";
import { ReportEmailTemplateConfig } from "@/features/admin/system-settings/types";
import {
  DEFAULT_REPORT_EMAIL_SETTINGS,
  SYSTEM_SETTING_DB_KEYS,
} from "@/features/admin/system-settings/constants";
import { asRecord, logServerError } from "@/lib/utils";
import {
  DEFAULT_AUTH_SECURITY_CONFIG,
  DEFAULT_CACHE_TTL_MS,
  DEFAULT_MAINTENANCE_SETTING_CONFIG,
} from "@/constants/system";
import { DEFAULT_PET_SETTING } from "@/constants/pets";
import {
  ALL_MISSION_SUBMISSION_TYPES,
  MissionSubmissionTypeValue,
} from "@/constants/missions";
import { DEFAULT_AI_PROMPT_TEMPLATES } from "@/constants/aiPrompts";
import { normalizeExchangeConfig } from "@/lib/system/exchangeRules";

export { DEFAULT_AUTH_SECURITY_CONFIG };

/**
 * Cấu trúc bản ghi cache trong bộ nhớ RAM của Server
 */
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

/**
 * Bộ nhớ đệm In-Memory trên Server
 * - Lưu trữ các cấu hình hệ thống ít biến động
 * - Tránh việc mỗi request API lại tốn một kết nối truy vấn sang cơ sở dữ liệu Supabase
 */
const memoryCache = new Map<string, CacheEntry<unknown>>();

/**
 * Lấy một giá trị cấu hình cụ thể theo key từ bảng system_settings
 * - Có cơ chế Server-side In-Memory Caching
 * - Tự động tái sử dụng cache cũ (Stale-on-error) nếu truy vấn DB gặp sự cố
 *
 * @param key Khóa cấu hình (ví dụ: 'auth_security', 'wheel_setting'...)
 * @param ttlMs Thời gian lưu cache tính bằng mili-giây (mặc định 5 phút)
 */
export async function getSystemSetting<T>(
  key: string,
  ttlMs: number = DEFAULT_CACHE_TTL_MS
): Promise<T | null> {
  const now = Date.now();
  const cached = memoryCache.get(key);

  // Nếu cache còn hiệu lực thì lấy ngay lập tức từ RAM (0ms, 0 kết nối Supabase)
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  try {
    const { data, error } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    if (error || !data) {
      // Nếu lỗi truy vấn nhưng trong RAM có cache cũ thì tạm dùng cache cũ
      if (cached) return cached.data as T;
      return null;
    }

    const value = data.value as T;
    memoryCache.set(key, {
      data: value,
      expiresAt: now + ttlMs,
    });

    return value;
  } catch (err: unknown) {
    logServerError(`[ServerCache] Lỗi khi đọc system_settings [${key}]:`, err);
    if (cached) return cached.data as T;
    return null;
  }
}

/**
 * Lấy cấu hình bảo mật xác thực (auth_security) có sẵn Server In-Memory Cache
 * - Dùng cho API Login, Lookup, Reset mã PIN...
 * - Đảm bảo luôn trả về giá trị an toàn, không bao giờ gây gián đoạn luồng đăng nhập
 */
function normalizeSessionUnit(
  raw: unknown,
  fallback: AuthSecurityConfig["student_session_unit"]
): AuthSecurityConfig["student_session_unit"] {
  if (raw === "minutes" || raw === "hours" || raw === "days") {
    return raw;
  }
  return fallback;
}

export async function getAuthSecurityConfig(): Promise<AuthSecurityConfig> {
  const rawConfig = await getSystemSetting<Partial<AuthSecurityConfig>>("auth_security");

  if (!rawConfig) {
    return DEFAULT_AUTH_SECURITY_CONFIG;
  }

  return {
    max_failed_attempts:
      typeof rawConfig.max_failed_attempts === "number" && rawConfig.max_failed_attempts > 0
        ? Math.trunc(rawConfig.max_failed_attempts)
        : DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts,
    lockout_minutes:
      typeof rawConfig.lockout_minutes === "number" && rawConfig.lockout_minutes > 0
        ? Math.trunc(rawConfig.lockout_minutes)
        : DEFAULT_AUTH_SECURITY_CONFIG.lockout_minutes,
    auto_reset_on_success:
      typeof rawConfig.auto_reset_on_success === "boolean"
        ? rawConfig.auto_reset_on_success
        : DEFAULT_AUTH_SECURITY_CONFIG.auto_reset_on_success,
    student_session_duration:
      typeof rawConfig.student_session_duration === "number" &&
      rawConfig.student_session_duration > 0
        ? Math.trunc(rawConfig.student_session_duration)
        : DEFAULT_AUTH_SECURITY_CONFIG.student_session_duration,
    student_session_unit: normalizeSessionUnit(
      rawConfig.student_session_unit,
      DEFAULT_AUTH_SECURITY_CONFIG.student_session_unit
    ),
    staff_session_duration:
      typeof rawConfig.staff_session_duration === "number" &&
      rawConfig.staff_session_duration > 0
        ? Math.trunc(rawConfig.staff_session_duration)
        : DEFAULT_AUTH_SECURITY_CONFIG.staff_session_duration,
    staff_session_unit: normalizeSessionUnit(
      rawConfig.staff_session_unit,
      DEFAULT_AUTH_SECURITY_CONFIG.staff_session_unit
    ),
  };
}

/**
 * Lấy cấu hình tỷ giá đổi quà Heo Đất & điều kiện mở cổng (exchange_setting) có sẵn Server In-Memory Cache
 */
export async function getExchangeSettingConfig(): Promise<ExchangeSettingConfig> {
  const rawConfig =
    await getSystemSetting<Partial<ExchangeSettingConfig>>("exchange_setting");

  return normalizeExchangeConfig(rawConfig);
}

/**
 * Chuẩn hóa cấu hình chế độ bảo trì cổng học sinh (maintenance_setting)
 */
function normalizeMaintenanceConfig(
  rawConfig?: Partial<MaintenanceSettingConfig> | null
): MaintenanceSettingConfig {
  const is_maintenance_mode =
    typeof rawConfig?.is_maintenance_mode === "boolean"
      ? rawConfig.is_maintenance_mode
      : DEFAULT_MAINTENANCE_SETTING_CONFIG.is_maintenance_mode;

  const trimmedMessage =
    typeof rawConfig?.maintenance_message === "string"
      ? rawConfig.maintenance_message.trim()
      : "";

  return {
    is_maintenance_mode,
    maintenance_message:
      trimmedMessage || DEFAULT_MAINTENANCE_SETTING_CONFIG.maintenance_message,
  };
}

/**
 * Cấu hình quy định nộp bài & lưu trữ / dọn dẹp dữ liệu (data_retention_setting)
 */
export interface DataRetentionRuntimeConfig {
  late_submission_grace_days: number;
  max_upload_file_size_mb: number;
  max_upload_images: number;
  auto_cleanup_enabled: boolean;
  submission_media_days: number;
  read_notifications_days: number;
  auth_logs_days: number;
  audit_logs_days: number;
  ai_logs_days: number;
}

const DEFAULT_DATA_RETENTION_CONFIG: DataRetentionRuntimeConfig = {
  late_submission_grace_days: 7,
  max_upload_file_size_mb: 5,
  max_upload_images: 5,
  auto_cleanup_enabled: true,
  submission_media_days: 60,
  read_notifications_days: 60,
  auth_logs_days: 90,
  audit_logs_days: 365,
  ai_logs_days: 30,
};

function normalizePositiveInt(raw: unknown, fallback: number, minValue = 1): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= minValue) {
    return Math.trunc(raw);
  }
  return fallback;
}

export function normalizeDataRetentionConfig(
  rawConfig?: Partial<DataRetentionRuntimeConfig> | null
): DataRetentionRuntimeConfig {
  if (!rawConfig) {
    return DEFAULT_DATA_RETENTION_CONFIG;
  }

  return {
    late_submission_grace_days: normalizePositiveInt(
      rawConfig.late_submission_grace_days,
      DEFAULT_DATA_RETENTION_CONFIG.late_submission_grace_days,
      0
    ),
    max_upload_file_size_mb: normalizePositiveInt(
      rawConfig.max_upload_file_size_mb,
      DEFAULT_DATA_RETENTION_CONFIG.max_upload_file_size_mb,
      1
    ),
    max_upload_images: normalizePositiveInt(
      rawConfig.max_upload_images,
      DEFAULT_DATA_RETENTION_CONFIG.max_upload_images,
      1
    ),
    auto_cleanup_enabled:
      typeof rawConfig.auto_cleanup_enabled === "boolean"
        ? rawConfig.auto_cleanup_enabled
        : DEFAULT_DATA_RETENTION_CONFIG.auto_cleanup_enabled,
    submission_media_days: normalizePositiveInt(
      rawConfig.submission_media_days,
      DEFAULT_DATA_RETENTION_CONFIG.submission_media_days,
      1
    ),
    read_notifications_days: normalizePositiveInt(
      rawConfig.read_notifications_days,
      DEFAULT_DATA_RETENTION_CONFIG.read_notifications_days,
      1
    ),
    auth_logs_days: normalizePositiveInt(
      rawConfig.auth_logs_days,
      DEFAULT_DATA_RETENTION_CONFIG.auth_logs_days,
      1
    ),
    audit_logs_days: normalizePositiveInt(
      rawConfig.audit_logs_days,
      DEFAULT_DATA_RETENTION_CONFIG.audit_logs_days,
      1
    ),
    ai_logs_days: normalizePositiveInt(
      rawConfig.ai_logs_days,
      DEFAULT_DATA_RETENTION_CONFIG.ai_logs_days,
      1
    ),
  };
}

/**
 * Lấy toàn bộ cấu hình nộp bài & lưu trữ từ system_settings (có RAM cache, hỗ trợ bypassCache cho Cron)
 */
export async function getDataRetentionConfig(
  options?: { bypassCache?: boolean }
): Promise<DataRetentionRuntimeConfig> {
  const rawConfig = await getSystemSetting<Partial<DataRetentionRuntimeConfig>>(
    "data_retention_setting",
    options?.bypassCache ? 0 : DEFAULT_CACHE_TTL_MS
  );

  return normalizeDataRetentionConfig(rawConfig);
}

/**
 * Lấy cấu hình chế độ bảo trì cổng học sinh (maintenance_setting) có sẵn Server In-Memory Cache
 */
export async function getMaintenanceSettingConfig(): Promise<MaintenanceSettingConfig> {
  const rawConfig =
    await getSystemSetting<Partial<MaintenanceSettingConfig>>(
      "maintenance_setting"
    );

  return normalizeMaintenanceConfig(rawConfig);
}

/**
 * Lấy cấu hình hệ thống thú cưng (`pet_setting`) có Server In-Memory Cache
 */
export async function getPetSettingConfig(): Promise<PetSettingConfig> {
  const rawConfig =
    await getSystemSetting<Partial<PetSettingConfig>>("pet_setting");

  if (!rawConfig) {
    return { ...DEFAULT_PET_SETTING };
  }

  return {
    coin_to_exp_ratio:
      typeof rawConfig.coin_to_exp_ratio === "number" &&
      Number.isFinite(rawConfig.coin_to_exp_ratio) &&
      rawConfig.coin_to_exp_ratio >= 0
        ? rawConfig.coin_to_exp_ratio
        : DEFAULT_PET_SETTING.coin_to_exp_ratio,
    enable_starter_pet_gacha:
      typeof rawConfig.enable_starter_pet_gacha === "boolean"
        ? rawConfig.enable_starter_pet_gacha
        : DEFAULT_PET_SETTING.enable_starter_pet_gacha,
  };
}

/**
 * Lấy toàn bộ danh sách cấu hình công khai (is_public = true) có Server In-Memory Cache
 * - Dùng cho API GET /api/system/config phục vụ Client
 */
export async function getPublicSystemConfigs(
  ttlMs: number = DEFAULT_CACHE_TTL_MS
): Promise<SystemPublicConfigs> {
  const cacheKey = "__all_public_configs__";
  const now = Date.now();
  const cached = memoryCache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    return cached.data as SystemPublicConfigs;
  }

  try {
    const { data, error } = await supabase
      .from("system_settings")
      .select("key, value")
      .eq("is_public", true);

    if (error) {
      if (cached) return cached.data as SystemPublicConfigs;
      throw error;
    }

    const configMap: Record<string, unknown> = {};
    if (data) {
      for (const row of data as { key: string; value: unknown }[]) {
        configMap[row.key] = row.value;
      }
    }

    // Luôn chuẩn hóa exchange_setting và maintenance_setting để client luôn nhận đủ trường hợp lệ
    configMap.exchange_setting = normalizeExchangeConfig(
      configMap.exchange_setting as Partial<ExchangeSettingConfig> | undefined
    );
    configMap.maintenance_setting = normalizeMaintenanceConfig(
      configMap.maintenance_setting as
        | Partial<MaintenanceSettingConfig>
        | undefined
    );

    const result = configMap as unknown as SystemPublicConfigs;
    memoryCache.set(cacheKey, {
      data: result,
      expiresAt: now + ttlMs,
    });

    return result;
  } catch (err: unknown) {
    const error = err instanceof Error ? err : new Error(String(err));
    logServerError("[ServerCache] Lỗi khi đọc danh sách cấu hình công khai:", error);
    if (cached) return cached.data as SystemPublicConfigs;
    throw error;
  }
}

/**
 * Cấu hình Prompt AI hiệu lực dùng cho luồng chấm bài tự động
 */
export interface AiPromptTemplateRuntimeConfig {
  id: string | null;
  promptCode: MissionSubmissionTypeValue;
  templateName: string;
  systemPrompt: string;
  maxTokens: number;
  temperature: number;
  isActive: boolean;
}

type AiPromptTemplatesRuntimeMap = Record<
  MissionSubmissionTypeValue,
  AiPromptTemplateRuntimeConfig
>;

function buildFallbackPromptTemplatesMap(): AiPromptTemplatesRuntimeMap {
  const result = {} as AiPromptTemplatesRuntimeMap;
  for (const type of ALL_MISSION_SUBMISSION_TYPES) {
    const meta = DEFAULT_AI_PROMPT_TEMPLATES[type];
    result[type] = {
      id: null,
      promptCode: type,
      templateName: meta.templateName,
      systemPrompt: meta.systemPrompt,
      maxTokens: meta.maxTokens,
      temperature: meta.temperature,
      isActive: meta.isActive,
    };
  }
  return result;
}

/**
 * Lấy danh sách mẫu Prompt AI theo từng loại nhiệm vụ có Server In-Memory Cache
 */
export async function getAiPromptTemplatesConfig(
  ttlMs: number = DEFAULT_CACHE_TTL_MS
): Promise<AiPromptTemplatesRuntimeMap> {
  const cacheKey = "__ai_prompt_templates__";
  const now = Date.now();
  const cached = memoryCache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    return cached.data as AiPromptTemplatesRuntimeMap;
  }

  const fallbackMap = buildFallbackPromptTemplatesMap();

  try {
    const { data, error } = await supabase
      .from("ai_prompt_templates")
      .select("id, prompt_code, template_name, system_prompt, max_tokens, temperature, is_active");

    if (error || !data) {
      if (cached) return cached.data as AiPromptTemplatesRuntimeMap;
      return fallbackMap;
    }

    const result = { ...fallbackMap };
    for (const row of data) {
      const code = row.prompt_code as MissionSubmissionTypeValue;
      if (!ALL_MISSION_SUBMISSION_TYPES.includes(code)) continue;

      const defaultMeta = DEFAULT_AI_PROMPT_TEMPLATES[code];
      result[code] = {
        id: row.id,
        promptCode: code,
        templateName: row.template_name?.trim() || defaultMeta.templateName,
        systemPrompt: row.system_prompt?.trim() || defaultMeta.systemPrompt,
        maxTokens:
          typeof row.max_tokens === "number" && row.max_tokens > 0
            ? row.max_tokens
            : defaultMeta.maxTokens,
        temperature:
          typeof row.temperature === "number" && Number.isFinite(row.temperature)
            ? row.temperature
            : defaultMeta.temperature,
        isActive: typeof row.is_active === "boolean" ? row.is_active : true,
      };
    }

    memoryCache.set(cacheKey, {
      data: result,
      expiresAt: now + ttlMs,
    });

    return result;
  } catch (err: unknown) {
    logServerError("[ServerCache] Lỗi khi đọc ai_prompt_templates:", err);
    if (cached) return cached.data as AiPromptTemplatesRuntimeMap;
    return fallbackMap;
  }
}

/**
 * Cấu hình AI chấm bài mặc định nếu DB chưa thiết lập
 */
const DEFAULT_AI_SYSTEM_SETTING_CONFIG: AiSystemSettingConfig = {
  api_url: "https://api.xah.io/v1",
  api_key: "",
  model_name: "gpt-4o",
  thinking_mode: "off",
  timeout_seconds: 60,
  major_error_penalty: 1,
  minor_error_penalty: 0.5,
  feedback_style_guide:
    "Nhận xét bằng giọng văn ấm áp, gần gũi, xưng cô - con. Luôn khen ngợi điểm làm tốt trước khi góp ý nhẹ nhàng những chỗ cần cẩn thận hơn.",
};

/**
 * Lấy cấu hình kết nối & quy tắc chấm AI (`ai_system_setting`) có Server In-Memory Cache
 */
export async function getAiSystemSettingConfig(): Promise<AiSystemSettingConfig> {
  const rawConfig = await getSystemSetting<Partial<AiSystemSettingConfig>>(
    "ai_system_setting"
  );

  if (!rawConfig) {
    return DEFAULT_AI_SYSTEM_SETTING_CONFIG;
  }

  const thinkingMode: AiThinkingMode =
    rawConfig.thinking_mode === "low" || rawConfig.thinking_mode === "high"
      ? rawConfig.thinking_mode
      : "off";

  return {
    api_url:
      typeof rawConfig.api_url === "string" && rawConfig.api_url.trim()
        ? rawConfig.api_url.trim()
        : DEFAULT_AI_SYSTEM_SETTING_CONFIG.api_url,
    api_key: typeof rawConfig.api_key === "string" ? rawConfig.api_key.trim() : "",
    model_name:
      typeof rawConfig.model_name === "string" && rawConfig.model_name.trim()
        ? rawConfig.model_name.trim()
        : DEFAULT_AI_SYSTEM_SETTING_CONFIG.model_name,
    thinking_mode: thinkingMode,
    timeout_seconds:
      typeof rawConfig.timeout_seconds === "number" &&
      Number.isFinite(rawConfig.timeout_seconds) &&
      rawConfig.timeout_seconds >= 15
        ? Math.min(180, Math.trunc(rawConfig.timeout_seconds))
        : DEFAULT_AI_SYSTEM_SETTING_CONFIG.timeout_seconds,
    major_error_penalty:
      typeof rawConfig.major_error_penalty === "number" &&
      Number.isFinite(rawConfig.major_error_penalty) &&
      rawConfig.major_error_penalty >= 0
        ? rawConfig.major_error_penalty
        : DEFAULT_AI_SYSTEM_SETTING_CONFIG.major_error_penalty,
    minor_error_penalty:
      typeof rawConfig.minor_error_penalty === "number" &&
      Number.isFinite(rawConfig.minor_error_penalty) &&
      rawConfig.minor_error_penalty >= 0
        ? rawConfig.minor_error_penalty
        : DEFAULT_AI_SYSTEM_SETTING_CONFIG.minor_error_penalty,
    feedback_style_guide:
      typeof rawConfig.feedback_style_guide === "string"
        ? rawConfig.feedback_style_guide.trim()
        : DEFAULT_AI_SYSTEM_SETTING_CONFIG.feedback_style_guide,
  };
}

/**
 * Lấy mẫu Prompt đang kích hoạt cho một loại nhiệm vụ; tự động fallback về mẫu chuẩn nếu bị tắt
 */
export async function getActiveAiPromptTemplate(
  submissionType: MissionSubmissionTypeValue
): Promise<AiPromptTemplateRuntimeConfig> {
  const templates = await getAiPromptTemplatesConfig();
  const configured = templates[submissionType];
  const defaultMeta = DEFAULT_AI_PROMPT_TEMPLATES[submissionType];

  if (configured && configured.isActive && configured.systemPrompt.trim()) {
    return configured;
  }

  return {
    id: configured?.id ?? null,
    promptCode: submissionType,
    templateName: defaultMeta.templateName,
    systemPrompt: defaultMeta.systemPrompt,
    maxTokens: defaultMeta.maxTokens,
    temperature: defaultMeta.temperature,
    isActive: true,
  };
}

/**
 * Ưu tiên lấy mẫu Prompt theo `templateId` được gán trên bài tập, fallback sang template active của loại bài
 */
export async function getAiPromptTemplateForMission(
  templateId: string | null | undefined,
  submissionType: MissionSubmissionTypeValue
): Promise<AiPromptTemplateRuntimeConfig> {
  if (templateId) {
    const templates = await getAiPromptTemplatesConfig();
    const matched = Object.values(templates).find(
      (tpl) => tpl.id === templateId && tpl.isActive && tpl.systemPrompt.trim()
    );
    if (matched) {
      return matched;
    }

    try {
      const { data } = await supabase
        .from("ai_prompt_templates")
        .select(
          "id, prompt_code, template_name, system_prompt, max_tokens, temperature, is_active"
        )
        .eq("id", templateId)
        .eq("is_active", true)
        .maybeSingle();

      if (data && data.system_prompt?.trim()) {
        const defaultMeta = DEFAULT_AI_PROMPT_TEMPLATES[submissionType];
        return {
          id: data.id,
          promptCode: submissionType,
          templateName: data.template_name?.trim() || defaultMeta.templateName,
          systemPrompt: data.system_prompt.trim(),
          maxTokens:
            typeof data.max_tokens === "number" && data.max_tokens > 0
              ? data.max_tokens
              : defaultMeta.maxTokens,
          temperature:
            typeof data.temperature === "number" && Number.isFinite(data.temperature)
              ? data.temperature
              : defaultMeta.temperature,
          isActive: true,
        };
      }
    } catch (err: unknown) {
      logServerError("[ServerCache] Lỗi đọc template riêng của bài tập:", err);
    }
  }

  return getActiveAiPromptTemplate(submissionType);
}

function normalizeStoredReportTemplate(
  raw: unknown,
  fallback: ReportEmailTemplateConfig
): ReportEmailTemplateStoredConfig {
  const obj = asRecord(raw);
  const str = (k: string, fb: string) =>
    typeof obj[k] === "string" ? obj[k] : fb;
  return {
    subject_template: str("subject_template", fallback.subjectTemplate),
    heading: str("heading", fallback.heading),
    intro_text: str("intro_text", fallback.introText),
    cta_label: str("cta_label", fallback.ctaLabel),
    detail_path: str("detail_path", fallback.detailPath),
    attach_excel:
      typeof obj.attach_excel === "boolean"
        ? obj.attach_excel
        : fallback.attachExcel,
    excel_file_name_prefix: str(
      "excel_file_name_prefix",
      fallback.excelFileNamePrefix
    ),
    footer_note: str("footer_note", fallback.footerNote),
  };
}

/**
 * Lấy cấu hình mẫu Email & Excel báo cáo tự động (có In-Memory Cache)
 */
export async function getReportEmailSettingConfig(): Promise<ReportEmailSettingConfig> {
  const rawConfig = asRecord(
    await getSystemSetting<Record<string, unknown>>(
      SYSTEM_SETTING_DB_KEYS.REPORT_EMAIL_SETTING
    )
  );
  const rawTemplates = asRecord(rawConfig.templates);

  return {
    brand_name:
      typeof rawConfig.brand_name === "string" && rawConfig.brand_name.trim()
        ? rawConfig.brand_name.trim()
        : DEFAULT_REPORT_EMAIL_SETTINGS.brandName,
    logo_url:
      typeof rawConfig.logo_url === "string"
        ? rawConfig.logo_url.trim()
        : DEFAULT_REPORT_EMAIL_SETTINGS.logoUrl,
    portal_base_url:
      typeof rawConfig.portal_base_url === "string" &&
      rawConfig.portal_base_url.trim()
        ? rawConfig.portal_base_url.trim()
        : DEFAULT_REPORT_EMAIL_SETTINGS.portalBaseUrl,
    templates: {
      submissions: normalizeStoredReportTemplate(
        rawTemplates.submissions,
        DEFAULT_REPORT_EMAIL_SETTINGS.templates.submissions
      ),
      rewards: normalizeStoredReportTemplate(
        rawTemplates.rewards,
        DEFAULT_REPORT_EMAIL_SETTINGS.templates.rewards
      ),
    },
  };
}

/**
 * Cấu hình mặc định cho phạm vi thông báo Telegram (Credentials luôn đọc từ .env)
 * - Mặc định bật sẵn `enabled: true` làm fallback an toàn nếu DB gặp sự cố lúc cold start
 */
export const DEFAULT_TELEGRAM_SETTING_CONFIG: TelegramSettingConfig = {
  enabled: true,
  notify_api_500: true,
  notify_cron_errors: true,
  notify_cron_success: false,
  notify_ai_grading_failed: true,
  notify_business_events: false,
  error_cooldown_seconds: 60,
  disable_notification: false,
  ignore_dev_api_errors: true,
};

/**
 * Lấy cấu hình phạm vi & chống spam thông báo Telegram (`telegram_setting`) có Server In-Memory Cache
 */
export async function getTelegramSettingConfig(): Promise<TelegramSettingConfig> {
  const rawConfig = await getSystemSetting<Partial<TelegramSettingConfig>>(
    "telegram_setting"
  );

  if (!rawConfig) {
    return { ...DEFAULT_TELEGRAM_SETTING_CONFIG };
  }

  const rawCooldown = rawConfig.error_cooldown_seconds;
  const parsedCooldown =
    typeof rawCooldown === "number" && Number.isFinite(rawCooldown)
      ? Math.min(3600, Math.max(10, Math.trunc(rawCooldown)))
      : DEFAULT_TELEGRAM_SETTING_CONFIG.error_cooldown_seconds;

  return {
    enabled:
      typeof rawConfig.enabled === "boolean"
        ? rawConfig.enabled
        : DEFAULT_TELEGRAM_SETTING_CONFIG.enabled,
    notify_api_500:
      typeof rawConfig.notify_api_500 === "boolean"
        ? rawConfig.notify_api_500
        : DEFAULT_TELEGRAM_SETTING_CONFIG.notify_api_500,
    notify_cron_errors:
      typeof rawConfig.notify_cron_errors === "boolean"
        ? rawConfig.notify_cron_errors
        : DEFAULT_TELEGRAM_SETTING_CONFIG.notify_cron_errors,
    notify_cron_success:
      typeof rawConfig.notify_cron_success === "boolean"
        ? rawConfig.notify_cron_success
        : DEFAULT_TELEGRAM_SETTING_CONFIG.notify_cron_success,
    notify_ai_grading_failed:
      typeof rawConfig.notify_ai_grading_failed === "boolean"
        ? rawConfig.notify_ai_grading_failed
        : DEFAULT_TELEGRAM_SETTING_CONFIG.notify_ai_grading_failed,
    notify_business_events:
      typeof rawConfig.notify_business_events === "boolean"
        ? rawConfig.notify_business_events
        : DEFAULT_TELEGRAM_SETTING_CONFIG.notify_business_events,
    error_cooldown_seconds: parsedCooldown,
    disable_notification:
      typeof rawConfig.disable_notification === "boolean"
        ? rawConfig.disable_notification
        : DEFAULT_TELEGRAM_SETTING_CONFIG.disable_notification,
    ignore_dev_api_errors:
      typeof rawConfig.ignore_dev_api_errors === "boolean"
        ? rawConfig.ignore_dev_api_errors
        : DEFAULT_TELEGRAM_SETTING_CONFIG.ignore_dev_api_errors,
  };
}

export interface NormalizedWheelSetting {
  spin_cost: number;
  allow_free_spin: boolean;
  is_maintenance: boolean;
}

/**
 * Lấy cấu hình Vòng quay may mắn từ `system_settings` (có RAM cache 5 phút)
 * - Dùng chung cho cả Teacher Wheel Config, Student Wheel & API Spin (tiết kiệm 1 query/lượt quay)
 */
export async function getWheelSettingConfig(options?: {
  bypassCache?: boolean;
}): Promise<NormalizedWheelSetting> {
  const raw = await getSystemSetting<Partial<NormalizedWheelSetting>>(
    "wheel_setting",
    options?.bypassCache ? 0 : undefined
  );

  const rawCost = raw?.spin_cost;
  const spin_cost =
    typeof rawCost === "number" && Number.isFinite(rawCost) && rawCost >= 0
      ? Math.trunc(rawCost)
      : 500;

  return {
    spin_cost,
    allow_free_spin:
      typeof raw?.allow_free_spin === "boolean" ? raw.allow_free_spin : true,
    is_maintenance:
      typeof raw?.is_maintenance === "boolean" ? raw.is_maintenance : false,
  };
}

/**
 * Xóa cache trong RAM khi Admin cập nhật cấu hình hệ thống
 * - Giúp cấu hình mới có hiệu lực ngay lập tức mà không cần chờ hết TTL
 *
 * @param key Tên key cần xóa cache (bỏ trống để xóa toàn bộ cache)
 */
export function invalidateSystemSettingCache(key?: string): void {
  if (key) {
    memoryCache.delete(key);
  } else {
    memoryCache.clear();
  }
}
