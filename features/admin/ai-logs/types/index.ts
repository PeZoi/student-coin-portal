import {
  AiGradingErrorType,
  AiGradingLogStatusType,
  AiGradingSeverity,
  AiGradingTriggerSourceType,
  MissionSubmissionTypeValue,
} from "@/constants";

export type AiLogsTab = "calls" | "dismissed_errors";
export type AiLogsRangeFilter = "24h" | "7d" | "30d" | "all";
export type AiLogStatusFilter = AiGradingLogStatusType | "all";
export type AiLogSubmissionTypeFilter = MissionSubmissionTypeValue | "all";
export type AiLogTriggerSourceFilter = AiGradingTriggerSourceType | "all";
export type AiLogErrorTypeFilter = AiGradingErrorType | "all";
export type AiLogSeverityFilter = AiGradingSeverity | "all";

export interface AiLogListItem {
  id: string;
  submissionId: string | null;
  missionId: string | null;
  studentId: string | null;
  studentName: string;
  missionTitle: string;
  triggerSource: AiGradingTriggerSourceType;
  submissionType: MissionSubmissionTypeValue;
  status: AiGradingLogStatusType;
  modelName: string;
  thinkingMode: string;
  templateName: string | null;
  imageCount: number;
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
  timestamp: string;
  relativeTime: string;
}

export interface AiLogDetailItem extends AiLogListItem {
  temperature: number | null;
  maxTokens: number | null;
  promptTemplateId: string | null;
  promptSent: string;
  proofImageUrls: string[];
  rawResponseText: string | null;
  parsedResponse: Record<string, unknown> | null;
  triggeredByName: string | null;
  isPayloadPurged: boolean;
}

export interface DismissedAiErrorItem {
  id: string;
  submissionId: string;
  missionId: string | null;
  studentId: string | null;
  studentName: string;
  missionTitle: string;
  dismissedByName: string;
  lineNumber: number | null;
  errorType: AiGradingErrorType;
  severity: AiGradingSeverity;
  studentText: string;
  correctionText: string;
  explanation: string | null;
  dismissedAtText: string;
  relativeTime: string;
}

export interface AiErrorTypeDismissStat {
  errorType: AiGradingErrorType;
  totalCount: number;
  dismissedCount: number;
  dismissRatePercent: number;
}

export interface AiLogsKpiSummary {
  totalCalls: number;
  completedCalls: number;
  unreadableCalls: number;
  failedCalls: number;
  successRatePercent: number;
  totalTokens: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  avgTokensPerCall: number;
  avgDurationMs: number;
  maxDurationMs: number;
  totalDetectedErrors: number;
  totalDismissedErrors: number;
  dismissRatePercent: number;
}

export interface AiLogsPagePayload {
  calls: AiLogListItem[];
  dismissedErrors: DismissedAiErrorItem[];
  dismissStatsByType: AiErrorTypeDismissStat[];
  kpiSummary: AiLogsKpiSummary;
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface AiLogsQueryParams {
  tab: AiLogsTab;
  page: number;
  pageSize: number;
  search: string;
  status: AiLogStatusFilter;
  submissionType: AiLogSubmissionTypeFilter;
  triggerSource: AiLogTriggerSourceFilter;
  range: AiLogsRangeFilter;
  errorType: AiLogErrorTypeFilter;
  severity: AiLogSeverityFilter;
}
