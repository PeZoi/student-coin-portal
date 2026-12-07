import {
  AiGradingLogStatus,
  AiGradingLogStatusType,
  AiGradingTriggerSource,
  AiGradingTriggerSourceType,
} from "@/constants/missions";
import { AiLogsPagePayload, AiLogsRangeFilter, AiLogsTab } from "../types";

export const AI_LOGS_DEFAULT_PAGE = 1;
export const AI_LOGS_DEFAULT_PAGE_SIZE = 20;
export const AI_LOGS_MIN_PAGE_SIZE = 5;
export const AI_LOGS_MAX_PAGE_SIZE = 50;
export const AI_LOGS_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export const AI_LOGS_TABS = ["calls", "dismissed_errors"] as const;
export const AI_LOGS_DEFAULT_TAB: AiLogsTab = "calls";

export const AI_LOGS_RANGES = ["24h", "7d", "30d", "all"] as const;
export const AI_LOGS_DEFAULT_RANGE: AiLogsRangeFilter = "7d";

export const AI_LOGS_MAX_SEARCH_LENGTH = 120;
export const AI_LOGS_SEARCH_DEBOUNCE_MS = 300;
export const AI_LOGS_SWR_DEDUPE_MS = 5000;
export const AI_LOGS_DETAIL_SWR_DEDUPE_MS = 30000;

export const AI_LOG_STATUS_META: Record<
  AiGradingLogStatusType,
  { label: string; badgeClass: string; dotClass: string }
> = {
  [AiGradingLogStatus.COMPLETED]: {
    label: "Thành công",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  [AiGradingLogStatus.UNREADABLE]: {
    label: "Ảnh mờ / Thiếu số",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
  },
  [AiGradingLogStatus.FAILED]: {
    label: "Thất bại",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
    dotClass: "bg-rose-500",
  },
};

export const AI_LOG_TRIGGER_SOURCE_META: Record<
  AiGradingTriggerSourceType,
  { label: string; badgeClass: string }
> = {
  [AiGradingTriggerSource.STUDENT_SUBMIT_AFTER]: {
    label: "Học sinh nộp bài",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  [AiGradingTriggerSource.TEACHER_MANUAL]: {
    label: "GV chấm lại",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  [AiGradingTriggerSource.TEACHER_BATCH]: {
    label: "Chấm hàng loạt",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
  [AiGradingTriggerSource.CRON_RETRY]: {
    label: "Cron thử lại",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export const AI_LOGS_RANGE_OPTIONS: readonly {
  value: AiLogsRangeFilter;
  label: string;
}[] = [
  { value: "24h", label: "24 giờ qua" },
  { value: "7d", label: "7 ngày qua" },
  { value: "30d", label: "30 ngày qua" },
  { value: "all", label: "Toàn bộ thời gian" },
];

export const EMPTY_AI_LOGS_PAYLOAD: AiLogsPagePayload = {
  calls: [],
  dismissedErrors: [],
  dismissStatsByType: [],
  kpiSummary: {
    totalCalls: 0,
    completedCalls: 0,
    unreadableCalls: 0,
    failedCalls: 0,
    successRatePercent: 0,
    totalTokens: 0,
    totalPromptTokens: 0,
    totalCompletionTokens: 0,
    avgTokensPerCall: 0,
    avgDurationMs: 0,
    maxDurationMs: 0,
    totalDetectedErrors: 0,
    totalDismissedErrors: 0,
    dismissRatePercent: 0,
  },
  pagination: {
    page: AI_LOGS_DEFAULT_PAGE,
    pageSize: AI_LOGS_DEFAULT_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  },
};
