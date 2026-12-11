import { z } from "zod";
import { TEACHER_NOTIFICATIONS_PAGE_LIMIT } from "../constants";

export const teacherNotificationsQuerySchema = z.object({
  tab: z.enum(["all", "unread"]).default("all"),
  category: z
    .enum(["all", "submission", "reward", "leaderboard", "system"])
    .default("all"),
  search: z.string().trim().max(100).default(""),
  cursor: z.string().trim().max(120).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(5)
    .max(50)
    .default(TEACHER_NOTIFICATIONS_PAGE_LIMIT),
});

export const teacherMarkReadSchema = z
  .object({
    notificationId: z.string().trim().min(1).optional(),
    notificationIds: z.array(z.string().trim().min(1)).max(100).optional(),
    markAll: z.boolean().optional(),
  })
  .refine(
    (val) =>
      Boolean(val.notificationId) ||
      Boolean(val.notificationIds && val.notificationIds.length > 0) ||
      Boolean(val.markAll),
    {
      message: "Vui lòng chọn thông báo cần đánh dấu đã đọc.",
    }
  );

export type ValidatedTeacherNotificationsQuery = z.infer<
  typeof teacherNotificationsQuerySchema
>;
export type ValidatedTeacherMarkReadBody = z.infer<
  typeof teacherMarkReadSchema
>;
