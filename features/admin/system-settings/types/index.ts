import { MissionSubmissionTypeValue } from "@/constants/missions";

/**
 * ==============================================================================
 * TYPES: ADMIN SYSTEM SETTINGS
 * ==============================================================================
 */

export type SystemSettingsTabId =
  | "exchange"
  | "ai"
  | "security"
  | "archive"
  | "reportTemplates"
  | "maintenance";

export type ReportTemplateKey = "submissions" | "rewards";

export interface ReportEmailTemplateConfig {
  subjectTemplate: string;
  heading: string;
  introText: string;
  ctaLabel: string;
  detailPath: string;
  attachExcel: boolean;
  excelFileNamePrefix: string;
  footerNote: string;
}

export interface ReportEmailSettingsFormState {
  brandName: string;
  logoUrl: string;
  portalBaseUrl: string;
  templates: Record<ReportTemplateKey, ReportEmailTemplateConfig>;
}

export type AiThinkingMode = "off" | "low" | "high";

export interface SecuritySettingsFormState {
  maxFailedAttempts: number;
  lockoutMinutes: number;
  autoResetOnSuccess: boolean;
}

export interface ExchangeSettingsFormState {
  stepCoins: number;
  vndPerStep: number;
  minExchangeCoins: number;
  maxSpinGiftVnd: number;
  isExchangeWindowEnabled: boolean;
  exchangeOpenDay: number;
  exchangeCloseDay: number;
}

export interface SubmissionArchiveSettingsFormState {
  lateSubmissionGraceDays: number;
  maxUploadFileSizeMb: number;
  maxUploadImages: number;
  autoPurgeOldMedia: boolean;
  mediaRetentionDays: number;
  authLogsDays: number;
  auditLogsDays: number;
  readNotificationsDays: number;
  aiLogsDays: number;
}

export interface AiGradingSettingsFormState {
  baseUrl: string;
  apiKey: string;
  modelName: string;
  thinkingMode: AiThinkingMode;
  timeoutSeconds: number;
  majorErrorPenalty: number;
  minorErrorPenalty: number;
  feedbackStyleGuide: string;
}

export interface AiPromptTemplateFormState {
  id: string | null;
  promptCode: MissionSubmissionTypeValue;
  templateName: string;
  description: string;
  systemPrompt: string;
  maxTokens: number;
  temperature: number;
  isActive: boolean;
  updatedAt: string | null;
}

export type AiPromptTemplatesMap = Record<
  MissionSubmissionTypeValue,
  AiPromptTemplateFormState
>;

export interface MaintenanceSettingsFormState {
  isMaintenanceMode: boolean;
  maintenanceMessage: string;
}

export interface SystemSettingsFormState {
  security: SecuritySettingsFormState;
  exchange: ExchangeSettingsFormState;
  submissionArchive: SubmissionArchiveSettingsFormState;
  aiGrading: AiGradingSettingsFormState;
  aiPromptTemplates: AiPromptTemplatesMap;
  reportEmail: ReportEmailSettingsFormState;
  maintenance: MaintenanceSettingsFormState;
}

export interface SystemSettingsPayload {
  settings: SystemSettingsFormState;
  hasStoredAiApiKey: boolean;
  updatedAt: string | null;
}

export interface TestAiConnectionPayload {
  baseUrl: string;
  apiKey: string;
  modelName: string;
  timeoutSeconds?: number;
}

export interface TestAiConnectionResult {
  connected: boolean;
  latencyMs: number;
  model: string;
  message: string;
}
