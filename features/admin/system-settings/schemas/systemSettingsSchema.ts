import { z } from "zod";
import { MissionSubmissionType } from "@/constants/missions";

const sessionDurationUnitSchema = z.enum(["minutes", "hours", "days"]);

export const securitySettingsSchema = z.object({
  maxFailedAttempts: z
    .number()
    .int()
    .min(1, "Số lần nhập sai tối đa phải từ 1 trở lên.")
    .max(20, "Số lần nhập sai tối đa không vượt quá 20."),
  lockoutMinutes: z
    .number()
    .int()
    .min(1, "Thời gian tạm khóa phải ít nhất 1 phút.")
    .max(1440, "Thời gian tạm khóa tối đa 1.440 phút (24 giờ)."),
  autoResetOnSuccess: z.boolean(),
  studentSessionDuration: z
    .number()
    .int("Thời gian phiên học sinh phải là số nguyên.")
    .min(1, "Thời gian phiên học sinh phải ít nhất 1.")
    .max(365, "Giá trị tối đa là 365."),
  studentSessionUnit: sessionDurationUnitSchema,
  staffSessionDuration: z
    .number()
    .int("Thời gian phiên giáo viên phải là số nguyên.")
    .min(1, "Thời gian phiên giáo viên phải ít nhất 1.")
    .max(365, "Giá trị tối đa là 365."),
  staffSessionUnit: sessionDurationUnitSchema,
});

export const exchangeSettingsSchema = z
  .object({
    stepCoins: z
      .number()
      .int()
      .min(1, "Mức nhảy quy đổi phải lớn hơn 0 xu.")
      .max(1000000),
    vndPerStep: z
      .number()
      .int()
      .min(1000, "Tiền tương ứng mỗi mốc phải từ 1.000 VNĐ trở lên.")
      .max(10000000),
    minExchangeCoins: z
      .number()
      .int()
      .min(0, "Số xu tối thiểu không được âm.")
      .max(10000000),
    maxSpinGiftVnd: z
      .number()
      .int()
      .min(1000, "Hạn mức Hộp quà Vòng quay phải từ 1.000 VNĐ trở lên.")
      .max(10000000),
    isExchangeWindowEnabled: z.boolean(),
    exchangeOpenDay: z.number().int().min(1).max(31),
    exchangeCloseDay: z.number().int().min(1).max(31),
  })
  .refine(
    (data) =>
      !data.isExchangeWindowEnabled ||
      data.exchangeOpenDay <= data.exchangeCloseDay,
    {
      message: "Ngày bắt đầu mở đổi quà không được lớn hơn ngày đóng cổng.",
      path: ["exchangeOpenDay"],
    }
  );

export const submissionArchiveSettingsSchema = z.object({
  lateSubmissionGraceDays: z
    .number()
    .int("Phải là số nguyên.")
    .min(0, "Thời gian nộp bù không được nhỏ hơn 0 ngày."),
  maxUploadFileSizeMb: z
    .number()
    .int("Phải là số nguyên.")
    .min(1, "Dung lượng ảnh tối đa phải từ 1 MB trở lên."),
  maxUploadImages: z
    .number()
    .int("Phải là số nguyên.")
    .min(1, "Số ảnh tối đa phải từ 1 trở lên."),
  autoPurgeOldMedia: z.boolean(),
  mediaRetentionDays: z
    .number()
    .int("Phải là số nguyên.")
    .min(1, "Số ngày lưu ảnh phải từ 1 ngày trở lên."),
  authLogsDays: z
    .number()
    .int("Phải là số nguyên.")
    .min(1, "Số ngày lưu nhật ký đăng nhập phải từ 1 ngày trở lên."),
  auditLogsDays: z
    .number()
    .int("Phải là số nguyên.")
    .min(1, "Số ngày lưu nhật ký hệ thống phải từ 1 ngày trở lên."),
  readNotificationsDays: z
    .number()
    .int("Phải là số nguyên.")
    .min(1, "Số ngày lưu thông báo phải từ 1 ngày trở lên."),
  aiLogsDays: z
    .number()
    .int("Phải là số nguyên.")
    .min(1, "Số ngày lưu nhật ký AI phải từ 1 ngày trở lên."),
});

export const aiGradingSettingsSchema = z.object({
  baseUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) => val === "" || /^https?:\/\/.+/i.test(val),
      "Đường dẫn máy chủ AI phải bắt đầu bằng http:// hoặc https://"
    ),
  apiKey: z.string().trim().max(500),
  modelName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên mô hình AI.")
    .max(120),
  thinkingMode: z.enum(["off", "low", "high"]),
  timeoutSeconds: z.number().int().min(15).max(180),
  majorErrorPenalty: z.number().min(0).max(5),
  minorErrorPenalty: z.number().min(0).max(5),
  feedbackStyleGuide: z.string().trim().max(1000),
});

export const aiPromptTemplateSchema = z.object({
  id: z.string().trim().min(1).nullable(),
  promptCode: z.enum([
    MissionSubmissionType.PLATFORM_PROOF,
    MissionSubmissionType.SUBJECTIVE_WRITING,
  ]),
  templateName: z
    .string()
    .trim()
    .min(2, "Tên mẫu Prompt phải có ít nhất 2 ký tự.")
    .max(100, "Tên mẫu Prompt tối đa 100 ký tự."),
  description: z
    .string()
    .trim()
    .max(500, "Mô tả mẫu Prompt tối đa 500 ký tự."),
  systemPrompt: z
    .string()
    .trim()
    .min(20, "Nội dung System Prompt quá ngắn (tối thiểu 20 ký tự).")
    .max(15000, "Nội dung System Prompt tối đa 15.000 ký tự."),
  maxTokens: z
    .number()
    .int()
    .min(100, "Giới hạn token tối thiểu là 100.")
    .max(8192, "Giới hạn token tối đa là 8.192."),
  temperature: z
    .number()
    .min(0, "Temperature không nhỏ hơn 0.")
    .max(2, "Temperature tối đa là 2.0."),
  isActive: z.boolean(),
  updatedAt: z.string().nullable(),
});

export const aiPromptTemplatesSchema = z.object({
  [MissionSubmissionType.PLATFORM_PROOF]: aiPromptTemplateSchema,
  [MissionSubmissionType.SUBJECTIVE_WRITING]: aiPromptTemplateSchema,
});

export const reportEmailTemplateSchema = z.object({
  subjectTemplate: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập tiêu đề email mẫu.")
    .max(200, "Tiêu đề email mẫu tối đa 200 ký tự."),
  heading: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập tiêu đề nội dung báo cáo.")
    .max(160, "Tiêu đề nội dung tối đa 160 ký tự."),
  introText: z
    .string()
    .trim()
    .max(600, "Lời mở đầu tối đa 600 ký tự."),
  ctaLabel: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập nhãn nút xem chi tiết.")
    .max(80, "Nhãn nút tối đa 80 ký tự."),
  detailPath: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đường dẫn chi tiết.")
    .max(200)
    .refine(
      (val) => val.startsWith("/") || /^https?:\/\/.+/i.test(val),
      "Đường dẫn chi tiết phải bắt đầu bằng / hoặc http(s)://"
    ),
  attachExcel: z.boolean(),
  excelFileNamePrefix: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập tiền tố tên tệp Excel.")
    .max(80, "Tiền tố tên tệp Excel tối đa 80 ký tự."),
  footerNote: z.string().trim().max(400, "Ghi chú chân trang tối đa 400 ký tự."),
});

export const reportEmailSettingsSchema = z.object({
  brandName: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập tên đơn vị / hệ thống.")
    .max(100),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) => val === "" || val.startsWith("/") || /^https?:\/\/.+/i.test(val),
      "Đường dẫn logo phải bắt đầu bằng / hoặc http(s)://"
    ),
  portalBaseUrl: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đường dẫn gốc hệ thống.")
    .max(300)
    .refine(
      (val) => /^https?:\/\/.+/i.test(val),
      "Đường dẫn gốc hệ thống phải bắt đầu bằng http:// hoặc https://"
    ),
  templates: z.object({
    submissions: reportEmailTemplateSchema,
    rewards: reportEmailTemplateSchema,
  }),
});

export const telegramSettingsSchema = z.object({
  enabled: z.boolean(),
  notifyApi500: z.boolean(),
  notifyCronErrors: z.boolean(),
  notifyCronSuccess: z.boolean(),
  notifyAiGradingFailed: z.boolean(),
  notifyBusinessEvents: z.boolean(),
  errorCooldownSeconds: z
    .number()
    .int("Thời gian chống lặp phải là số nguyên.")
    .min(10, "Thời gian chống lặp tối thiểu là 10 giây.")
    .max(3600, "Thời gian chống lặp tối đa là 3.600 giây (1 giờ)."),
  disableNotification: z.boolean(),
  ignoreDevApiErrors: z.boolean(),
});

export const maintenanceSettingsSchema = z.object({
  isMaintenanceMode: z.boolean(),
  maintenanceMessage: z.string().trim().max(500),
});

export const systemSettingsUpdateSchema = z.object({
  security: securitySettingsSchema,
  exchange: exchangeSettingsSchema,
  submissionArchive: submissionArchiveSettingsSchema,
  aiGrading: aiGradingSettingsSchema,
  aiPromptTemplates: aiPromptTemplatesSchema,
  reportEmail: reportEmailSettingsSchema,
  telegram: telegramSettingsSchema,
  maintenance: maintenanceSettingsSchema,
});

export const testTelegramConnectionSchema = z.object({
  disableNotification: z.boolean().optional(),
});

export const testAiConnectionSchema = z.object({
  baseUrl: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đường dẫn máy chủ AI.")
    .refine(
      (val) => /^https?:\/\/.+/i.test(val),
      "Đường dẫn máy chủ AI phải bắt đầu bằng http:// hoặc https://"
    ),
  apiKey: z.string().trim().max(500).default(""),
  modelName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên mô hình AI.")
    .max(120),
  timeoutSeconds: z.number().int().min(5).max(60).optional(),
});
