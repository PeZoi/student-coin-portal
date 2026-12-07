import { z } from "zod";
import {
  ALL_AI_GRADING_ERROR_TYPES,
  ALL_AI_GRADING_LOG_STATUSES,
  ALL_AI_GRADING_SEVERITIES,
  ALL_AI_GRADING_TRIGGER_SOURCES,
  ALL_MISSION_SUBMISSION_TYPES,
} from "@/constants/missions";
import { TABLE_PAGINATION_DEFAULTS } from "@/constants/system";
import {
  AI_LOGS_DEFAULT_RANGE,
  AI_LOGS_DEFAULT_TAB,
  AI_LOGS_MAX_SEARCH_LENGTH,
  AI_LOGS_RANGES,
  AI_LOGS_TABS,
} from "../constants";

export const aiLogsQuerySchema = z.object({
  tab: z.enum(AI_LOGS_TABS).default(AI_LOGS_DEFAULT_TAB),
  page: z.coerce.number().int().min(1).default(TABLE_PAGINATION_DEFAULTS.PAGE),
  pageSize: z.coerce
    .number()
    .int()
    .min(TABLE_PAGINATION_DEFAULTS.MIN_PAGE_SIZE)
    .max(TABLE_PAGINATION_DEFAULTS.MAX_PAGE_SIZE)
    .default(TABLE_PAGINATION_DEFAULTS.PAGE_SIZE),
  search: z.string().trim().max(AI_LOGS_MAX_SEARCH_LENGTH).default(""),
  status: z
    .enum(["all", ...ALL_AI_GRADING_LOG_STATUSES])
    .default("all"),
  submissionType: z
    .enum(["all", ...ALL_MISSION_SUBMISSION_TYPES])
    .default("all"),
  triggerSource: z
    .enum(["all", ...ALL_AI_GRADING_TRIGGER_SOURCES])
    .default("all"),
  range: z.enum(AI_LOGS_RANGES).default(AI_LOGS_DEFAULT_RANGE),
  errorType: z
    .enum(["all", ...ALL_AI_GRADING_ERROR_TYPES])
    .default("all"),
  severity: z
    .enum(["all", ...ALL_AI_GRADING_SEVERITIES])
    .default("all"),
});

export type AiLogsQueryInput = z.infer<typeof aiLogsQuerySchema>;

export const aiLogIdParamSchema = z
  .string()
  .trim()
  .min(1, "Mã nhật ký AI không hợp lệ.");
