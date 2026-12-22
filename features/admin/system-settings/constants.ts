import { DEFAULT_AUTH_SECURITY_CONFIG } from "@/constants/system";
import { REWARD_CONFIG } from "@/constants/rewards";
import { ALL_MISSION_SUBMISSION_TYPES } from "@/constants/missions";
import { DEFAULT_AI_PROMPT_TEMPLATES } from "@/constants/aiPrompts";
import { AppRoutes } from "@/constants/routes";
import { TeacherSelectOption } from "@/components/ui/TeacherSelect";
import {
  AiPromptTemplatesMap,
  ReportEmailSettingsFormState,
  ReportTemplateKey,
  SystemSettingsFormState,
  SystemSettingsPayload,
} from "./types";

/**
 * Các khóa lưu trữ trong bảng `public.system_settings`
 */
export const SYSTEM_SETTING_DB_KEYS = {
  AUTH_SECURITY: "auth_security",
  EXCHANGE_SETTING: "exchange_setting",
  DATA_RETENTION_SETTING: "data_retention_setting",
  AI_SYSTEM_SETTING: "ai_system_setting",
  REPORT_EMAIL_SETTING: "report_email_setting",
  TELEGRAM_SETTING: "telegram_setting",
  MAINTENANCE_SETTING: "maintenance_setting",
} as const;

export const ALL_ADMIN_SETTING_DB_KEYS: readonly string[] = [
  SYSTEM_SETTING_DB_KEYS.AUTH_SECURITY,
  SYSTEM_SETTING_DB_KEYS.EXCHANGE_SETTING,
  SYSTEM_SETTING_DB_KEYS.DATA_RETENTION_SETTING,
  SYSTEM_SETTING_DB_KEYS.AI_SYSTEM_SETTING,
  SYSTEM_SETTING_DB_KEYS.REPORT_EMAIL_SETTING,
  SYSTEM_SETTING_DB_KEYS.TELEGRAM_SETTING,
  SYSTEM_SETTING_DB_KEYS.MAINTENANCE_SETTING,
];

export const DEFAULT_PORTAL_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001";

export const REPORT_TEMPLATE_META: Record<
  ReportTemplateKey,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultPath: string;
  }
> = {
  submissions: {
    label: "Tiến độ nộp & chấm bài tập",
    shortLabel: "Tiến độ nộp bài",
    description:
      "Tổng hợp tỷ lệ hoàn thành, số bài chờ duyệt và danh sách bài quá hạn theo từng lớp.",
    defaultPath: AppRoutes.TEACHER.SUBMISSIONS,
  },
  rewards: {
    label: "Yêu cầu đổi quà & trả thưởng",
    shortLabel: "Yêu cầu đổi quà",
    description:
      "Tổng hợp yêu cầu đổi quà mới phát sinh, tổng xu quy đổi và đơn chờ giáo viên xác nhận.",
    defaultPath: AppRoutes.TEACHER.REWARDS,
  },
};

export const DEFAULT_REPORT_EMAIL_SETTINGS: ReportEmailSettingsFormState = {
  brandName: "Spark The Present",
  logoUrl: "/logo.webp",
  portalBaseUrl: DEFAULT_PORTAL_BASE_URL,
  templates: {
    submissions: {
      subjectTemplate:
        "[{{brandName}}] {{reportName}} — Tiến độ nộp bài ngày {{date}}",
      heading: "Báo cáo Tiến độ nộp & chấm bài tập",
      introText:
        "Kính gửi Quý Thầy/Cô, hệ thống gửi bảng tổng hợp nhanh tình hình nộp bài và các bài tập đang chờ duyệt của {{classCount}} lớp học.",
      ctaLabel: "Mở trang Chấm bài tập",
      detailPath: AppRoutes.TEACHER.SUBMISSIONS,
      attachExcel: true,
      excelFileNamePrefix: "bao-cao-tien-do-nop-bai",
      footerNote:
        "Email được gửi tự động từ hệ thống Spark The Present. Vui lòng nhấn vào đường dẫn chi tiết hoặc mở tệp Excel đính kèm để xem đầy đủ từng học sinh.",
    },
    rewards: {
      subjectTemplate:
        "[{{brandName}}] {{reportName}} — Yêu cầu đổi quà ngày {{date}}",
      heading: "Báo cáo Yêu cầu đổi quà & trả thưởng",
      introText:
        "Kính gửi Quý Thầy/Cô, dưới đây là danh sách các yêu cầu đổi quà mới phát sinh và các đơn đang chờ xác nhận trao thưởng của {{classCount}} lớp học.",
      ctaLabel: "Mở trang Quản lý Đổi quà",
      detailPath: AppRoutes.TEACHER.REWARDS,
      attachExcel: true,
      excelFileNamePrefix: "bao-cao-yeu-cau-doi-qua",
      footerNote:
        "Email được gửi tự động từ hệ thống Spark The Present. Thầy/Cô có thể truy cập trực tiếp đường dẫn chi tiết để duyệt đơn hoặc tải tệp Excel đính kèm để đối soát.",
    },
  },
};

/**
 * Tạo bản đồ mẫu Prompt AI mặc định cho toàn bộ loại nhiệm vụ
 */
export function buildDefaultAiPromptTemplates(): AiPromptTemplatesMap {
  const result = {} as AiPromptTemplatesMap;
  for (const type of ALL_MISSION_SUBMISSION_TYPES) {
    const meta = DEFAULT_AI_PROMPT_TEMPLATES[type];
    result[type] = {
      id: null,
      promptCode: type,
      templateName: meta.templateName,
      description: meta.description,
      systemPrompt: meta.systemPrompt,
      maxTokens: meta.maxTokens,
      temperature: meta.temperature,
      isActive: meta.isActive,
      updatedAt: null,
    };
  }
  return result;
}

/**
 * Giá trị cấu hình mặc định chuẩn của hệ thống (Fallback an toàn & dùng cho nút Đặt lại mặc định)
 */
export const DEFAULT_SYSTEM_SETTINGS: SystemSettingsFormState = {
  security: {
    maxFailedAttempts: DEFAULT_AUTH_SECURITY_CONFIG.max_failed_attempts,
    lockoutMinutes: DEFAULT_AUTH_SECURITY_CONFIG.lockout_minutes,
    autoResetOnSuccess: DEFAULT_AUTH_SECURITY_CONFIG.auto_reset_on_success,
    studentSessionDuration: DEFAULT_AUTH_SECURITY_CONFIG.student_session_duration,
    studentSessionUnit: DEFAULT_AUTH_SECURITY_CONFIG.student_session_unit,
    staffSessionDuration: DEFAULT_AUTH_SECURITY_CONFIG.staff_session_duration,
    staffSessionUnit: DEFAULT_AUTH_SECURITY_CONFIG.staff_session_unit,
  },
  exchange: {
    stepCoins: REWARD_CONFIG.DEFAULT_COIN_STEP,
    vndPerStep: REWARD_CONFIG.DEFAULT_VND_PER_STEP,
    minExchangeCoins: REWARD_CONFIG.MIN_EXCHANGE_COINS,
    maxSpinGiftVnd: REWARD_CONFIG.MAX_SPIN_GIFT_VND,
    isExchangeWindowEnabled: true,
    exchangeOpenDay: 25,
    exchangeCloseDay: 31,
  },
  submissionArchive: {
    lateSubmissionGraceDays: 7,
    maxUploadFileSizeMb: 5,
    maxUploadImages: 5,
    autoPurgeOldMedia: true,
    mediaRetentionDays: 60,
    authLogsDays: 90,
    auditLogsDays: 365,
    readNotificationsDays: 60,
    aiLogsDays: 30,
  },
  aiGrading: {
    baseUrl: "https://api.xah.io/v1",
    apiKey: "",
    modelName: "gpt-4o",
    thinkingMode: "off",
    timeoutSeconds: 60,
    majorErrorPenalty: 1,
    minorErrorPenalty: 0.5,
    feedbackStyleGuide:
      "Nhận xét bằng giọng văn ấm áp, gần gũi, xưng cô - con. Luôn khen ngợi điểm làm tốt trước khi góp ý nhẹ nhàng những chỗ cần cẩn thận hơn.",
  },
  aiPromptTemplates: buildDefaultAiPromptTemplates(),
  reportEmail: DEFAULT_REPORT_EMAIL_SETTINGS,
  telegram: {
    enabled: true,
    notifyApi500: true,
    notifyCronErrors: true,
    notifyCronSuccess: false,
    notifyAiGradingFailed: true,
    notifyBusinessEvents: false,
    errorCooldownSeconds: 60,
    disableNotification: false,
    ignoreDevApiErrors: true,
  },
  maintenance: {
    isMaintenanceMode: false,
    maintenanceMessage:
      "Hệ thống đang tạm nghỉ để tổng kết xu cuối tháng và nâng cấp tính năng mới. Các con vui lòng quay lại sau nhé!",
  },
};

export const DEFAULT_SYSTEM_SETTINGS_PAYLOAD: SystemSettingsPayload = {
  settings: DEFAULT_SYSTEM_SETTINGS,
  hasStoredAiApiKey: false,
  telegramEnvStatus: {
    isConfigured: false,
    hasBotToken: false,
    hasChatId: false,
    hasThreadId: false,
  },
  updatedAt: null,
};

export const DAY_OF_MONTH_OPTIONS: TeacherSelectOption[] = Array.from(
  { length: 31 },
  (_, index) => {
    const day = index + 1;
    return {
      label: day === 31 ? "Ngày 31 (Cuối tháng)" : `Ngày ${day} hàng tháng`,
      triggerLabel: `Ngày ${day}`,
      value: String(day),
    };
  }
);

export const SESSION_DURATION_UNIT_OPTIONS: TeacherSelectOption[] = [
  { label: "Phút", value: "minutes" },
  { label: "Giờ", value: "hours" },
  { label: "Ngày", value: "days" },
];

export const THINKING_MODE_OPTIONS: TeacherSelectOption[] = [
  {
    label: "Nhanh (Phản hồi tức thì, phù hợp bài tập ngắn)",
    triggerLabel: "Nhanh",
    value: "off",
  },
  {
    label: "Cân bằng (Phân tích kỹ vừa phải, khuyên dùng)",
    triggerLabel: "Cân bằng",
    value: "low",
  },
  {
    label: "Chuyên sâu (Đọc kỹ bài văn, phiếu bài tập dài)",
    triggerLabel: "Chuyên sâu",
    value: "high",
  },
];
