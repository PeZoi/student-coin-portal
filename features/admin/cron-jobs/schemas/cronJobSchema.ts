import { z } from "zod";

export const cronJobScheduleSchema = z.object({
  timezone: z.string().trim().min(1, "Vui lòng chọn múi giờ.").max(80),
  expiresAt: z.number().int().min(0),
  hours: z.array(z.number().int().min(-1).max(23)).min(1),
  mdays: z.array(z.number().int().min(-1).max(31)).min(1),
  minutes: z.array(z.number().int().min(-1).max(59)).min(1),
  months: z.array(z.number().int().min(-1).max(12)).min(1),
  wdays: z.array(z.number().int().min(-1).max(6)).min(1),
});

export const cronJobHeaderPairSchema = z.object({
  key: z.string().trim().max(200),
  value: z.string().max(4000),
});

export const cronJobUpsertSchema = z.object({
  title: z.string().trim().max(255).optional().default(""),
  url: z
    .string()
    .trim()
    .url("Vui lòng nhập đường dẫn URL hợp lệ (bắt đầu bằng http:// hoặc https://).")
    .refine(
      (val) => /^https?:\/\//i.test(val),
      "URL chỉ hỗ trợ giao thức http:// hoặc https://"
    ),
  enabled: z.boolean().default(true),
  saveResponses: z.boolean().default(true),
  requestMethod: z.number().int().min(0).max(8).default(0),
  requestTimeout: z.number().int().min(1).max(300).default(30),
  redirectSuccess: z.boolean().default(false),
  schedule: cronJobScheduleSchema,
  authEnable: z.boolean().default(false),
  authUser: z.string().max(255).optional().default(""),
  authPassword: z.string().max(255).optional().default(""),
  headers: z.array(cronJobHeaderPairSchema).optional().default([]),
  useSystemCronSecret: z.boolean().optional().default(false),
  body: z.string().max(50_000).optional().default(""),
  onFailure: z.boolean().default(true),
  onFailureCount: z.number().int().min(1).max(100).default(1),
  onSuccess: z.boolean().default(false),
  onDisable: z.boolean().default(true),
});

export const cronJobPatchSchema = z
  .object({
    enabled: z.boolean().optional(),
  })
  .merge(cronJobUpsertSchema.partial());

export const cronJobTestRunSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Đường dẫn URL chạy thử không hợp lệ.")
    .refine(
      (val) => /^https?:\/\//i.test(val),
      "URL chỉ hỗ trợ giao thức http:// hoặc https://"
    ),
  requestMethod: z.number().int().min(0).max(8).default(0),
  requestTimeout: z.number().int().min(1).max(30).default(30),
  redirectSuccess: z.boolean().default(false),
  authEnable: z.boolean().default(false),
  authUser: z.string().max(255).optional().default(""),
  authPassword: z.string().max(255).optional().default(""),
  headers: z.array(cronJobHeaderPairSchema).optional().default([]),
  useSystemCronSecret: z.boolean().optional().default(false),
  body: z.string().max(50_000).optional().default(""),
});

export type CronJobUpsertInput = z.infer<typeof cronJobUpsertSchema>;
export type CronJobPatchInput = z.infer<typeof cronJobPatchSchema>;
export type CronJobTestRunInput = z.infer<typeof cronJobTestRunSchema>;
