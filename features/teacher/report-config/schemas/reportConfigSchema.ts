import { z } from "zod";
import { VIETNAM_TIME_ZONE } from "@/lib/date";

export const emailItemSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Địa chỉ email tối đa 254 ký tự.")
  .email("Địa chỉ email không đúng định dạng.");

export const reportConfigUpsertSchema = z
  .object({
    reportName: z
      .string()
      .trim()
      .min(2, "Tên báo cáo phải có ít nhất 2 ký tự.")
      .max(150, "Tên báo cáo tối đa 150 ký tự."),
    emails: z
      .array(emailItemSchema)
      .min(1, "Vui lòng thêm ít nhất 1 địa chỉ email nhận báo cáo.")
      .max(50, "Tối đa 50 địa chỉ email cho mỗi cấu hình."),
    classIds: z
      .array(z.string().trim().min(1).max(64))
      .min(1, "Vui lòng chọn ít nhất 1 lớp học để tổng hợp báo cáo.")
      .max(200, "Tối đa 200 lớp học cho mỗi cấu hình."),
    frequency: z.enum(["daily", "weekly", "monthly"]),
    daysOfWeek: z
      .array(z.number().int().min(0).max(6))
      .max(7)
      .default([1]),
    daysOfMonth: z
      .array(z.number().int().min(1).max(31))
      .max(31)
      .default([1]),
    includeLastDayOfMonth: z.boolean().default(false),
    sendHour: z.number().int().min(0).max(23),
    sendMinute: z.number().int().min(0).max(59).optional().default(0),
    timezone: z.string().trim().min(1).max(64).default(VIETNAM_TIME_ZONE),
    section: z.enum(["submissions", "rewards"]),
    enabled: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.frequency === "weekly" && data.daysOfWeek.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Vui lòng chọn ít nhất 1 ngày trong tuần.",
        path: ["daysOfWeek"],
      });
    }
    if (
      data.frequency === "monthly" &&
      data.daysOfMonth.length === 0 &&
      !data.includeLastDayOfMonth
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Vui lòng chọn ít nhất 1 ngày trong tháng.",
        path: ["daysOfMonth"],
      });
    }
  });

export const reportConfigToggleSchema = z.object({
  enabled: z.boolean(),
});

export const reportConfigTestSchema = z.object({
  draft: reportConfigUpsertSchema.optional(),
  overrideTestEmail: emailItemSchema.optional(),
});

export type ReportConfigUpsertInput = z.infer<typeof reportConfigUpsertSchema>;
